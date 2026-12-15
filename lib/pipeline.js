'use strict';
// Orquestador del flujo de trabajo de la oficina.
// Jefa → Coordinador → Investigador (PubMed real) ⇄ Revisora → Sintetizador → Redactora → (Maquetador ‖ Presentadora) → Jefa

const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const { BY_ID } = require('./agents');
const llm = require('./llm');
const pubmed = require('./pubmed');
const ex = require('./exporters');
const library = require('./library');

const { DATA_DIR, RUNS_DIR } = require('./paths');
const DATA = DATA_DIR;
const RUNS = RUNS_DIR;

const bus = new EventEmitter();
bus.setMaxListeners(200);
const runs = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_REVISIONS = 2;
const LANG = { en: 'inglés (English)', es: 'español' };

const STAGES = [
  { id: 'encargo', agent: 'director', label: 'Encargo' },
  { id: 'asignacion', agent: 'coordinador', label: 'Asignación' },
  { id: 'investigacion', agent: 'investigador', label: 'Investigación' },
  { id: 'verificacion', agent: 'revisor', label: 'Verificación' },
  { id: 'sintesis', agent: 'sintetizador', label: 'Síntesis' },
  { id: 'redaccion', agent: 'redactor', label: 'Redacción' },
  { id: 'maquetacion', agent: 'maquetador', label: 'Maquetación' },
  { id: 'presentacion', agent: 'presentador', label: 'Presentación' },
  { id: 'cierre', agent: 'director', label: 'Cierre' },
  { id: 'traduccion', agent: 'redactor', label: 'Traducción' },
];
const STEPS = ['encargo', 'asignacion', 'investigacion', 'sintesis', 'redaccion', 'postproduccion', 'cierre', 'traduccion'];
// Cada entrega se produce en un idioma "principal" y se traduce al otro: siempre hay versión ES y EN.
const TRANSLATABLE = ['encargo', 'asignacion', 'investigacion', 'verificacion', 'sintesis', 'redaccion', 'maquetacion', 'presentacion', 'cierre'];
const langOf = (run, stageId) => (['redaccion', 'maquetacion', 'presentacion'].includes(stageId) ? run.language : 'es');
const otherLang = (l) => (l === 'es' ? 'en' : 'es');

// ───────────────────────── persistencia ─────────────────────────
function save(run) {
  try { fs.writeFileSync(path.join(RUNS, `${run.id}.json`), JSON.stringify(run, replacer, 1)); } catch (e) { console.error('save', e.message); }
}
const replacer = (k, v) => (k === 'ac' ? undefined : v);

function loadAll() {
  for (const f of fs.readdirSync(RUNS)) {
    if (!f.endsWith('.json')) continue;
    try {
      const r = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'));
      if (r.status === 'running') {
        r.status = 'interrupted';
        for (const s of Object.values(r.stages)) if (s.status === 'working') s.status = 'error';
      }
      runs.set(r.id, r);
    } catch { /* archivo dañado: se ignora */ }
  }
}
loadAll();

function writeFile(run, name, content) {
  const dir = path.join(RUNS, run.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), content);
  if (!run.files.includes(name)) run.files.push(name);
}

// ───────────────────────── eventos ─────────────────────────
const emit = (run, ev) => bus.emit('event', { runId: run.id, ...ev });

function setStage(run, id, status, extra = {}) {
  const s = run.stages[id];
  if (status === 'working' && s.status !== 'working') s.startedAt = Date.now();
  if (status === 'done' || status === 'error') s.endedAt = Date.now();
  Object.assign(s, { status }, extra);
  save(run);
  emit(run, { type: 'stage', stage: id, status, agent: s.agent, ...extra });
}
function log(run, text, level = 'info') {
  run.log.push({ t: Date.now(), text, level });
  if (run.log.length > 300) run.log.shift();
  emit(run, { type: 'log', text, level });
}
async function handoff(run, from, to, what) {
  emit(run, { type: 'handoff', from, to, what });
  log(run, `${labelOf(from)} → ${labelOf(to)}: ${what}`);
  await sleep(1300); // deja respirar la animación de la oficina
}
const labelOf = (id) => (id === 'entrada' ? 'Recepción' : BY_ID[id]?.role || id);

function publicRun(run, full = false) {
  const { outputs, outputsAlt, versions, records, supportText, ...rest } = run;
  return full ? { ...rest, outputs, outputsAlt: outputsAlt || {}, records } : { ...rest, recordCount: (records || []).length };
}

// ───────────────────────── utilidades ─────────────────────────
function extractJson(text) {
  const fenced = [...String(text || '').matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((m) => m[1].trim());
  for (const raw of fenced) {
    try { return JSON.parse(raw); } catch { /* intentar siguiente bloque */ }
  }
  const raw = (String(text || '').match(/\{[\s\S]*\}/) || [])[0];
  try { return JSON.parse(raw); } catch { return null; }
}
function parseVerdict(text) {
  const all = [...text.matchAll(/VEREDICTO:\s*\**\s*(APROBADO|REVISAR)/gi)];
  return all.length ? all[all.length - 1][1].toUpperCase() : 'REVISAR';
}
function auditCitations(text, records, docIds = []) {
  const known = new Set(records.map((r) => r.pmid));
  const cited = [...new Set([...text.matchAll(/PMID[:\s]*([0-9]{6,9})/gi)].map((m) => m[1]))];
  const docs = new Set((docIds || []).map(String));
  const citedDocs = [...new Set([...text.matchAll(/DOC:\s*(\d+)/gi)].map((m) => m[1]))];
  return { cited: cited.length, unknown: cited.filter((p) => !known.has(p)), docsCited: citedDocs.length, docsUnknown: citedDocs.filter((d) => !docs.has(d)) };
}
const trunc = (s, n) => (s && s.length > n ? s.slice(0, n) + '\n[… recortado …]' : s || '');
const today = () => new Date().toISOString().slice(0, 10);

async function runStage(run, stageId, content, tag = '') {
  const st = STAGES.find((s) => s.id === stageId);
  const agent = BY_ID[st.agent];
  setStage(run, stageId, 'working', { note: tag });
  log(run, `${agent.name} (${agent.role}) trabaja en: ${st.label}${tag ? ' · ' + tag : ''}`);
  let text;
  try {
    text = await llm.complete({
      system: agent.system,
      messages: [{ role: 'user', content }],
      signal: run.ac?.signal,
      onDelta: (d) => emit(run, { type: 'delta', stage: stageId, text: d }),
    });
  } catch (e) {
    const msg = run.ac?.signal?.aborted ? 'Cancelado por el usuario' : e.message;
    setStage(run, stageId, 'error', { error: msg });
    throw new Error(msg);
  }
  text = (text || '').trim();
  run.outputs[stageId] = text;
  (run.versions[stageId] ||= []).push(text);
  const n = String(STAGES.findIndex((s) => s.id === stageId) + 1).padStart(2, '0');
  const v = run.versions[stageId].length;
  writeFile(run, `${n}-${stageId}${v > 1 ? '-v' + v : ''}.${langOf(run, stageId)}.md`, text);
  setStage(run, stageId, 'done', { note: tag });
  return text;
}

// ───────────────────────── prompts ─────────────────────────
const P = {
  encargo: (r) => `NUEVO CASO — ${today()}
Tema propuesto: ${r.topic}
Revista objetivo: ${r.journal || '(por decidir)'}
Idioma del manuscrito: ${LANG[r.language]}

Redacta el ENCARGO OFICIAL para el equipo, con estos apartados:
1. Pregunta clínica/científica (una frase)
2. Por qué importa ahora
3. Tipo de artículo recomendado (revisión narrativa, sistemática o actualización) y justificación
4. Público lector
5. Riesgos de sesgo y trampas a vigilar
6. Criterios de éxito
Máximo 250 palabras. Sin relleno.`,

  asignacion: (r) => `ENCARGO DE LA JEFA:\n${r.outputs.encargo}\n\nTema original: ${r.topic}\nRevista objetivo: ${r.journal || '(por decidir)'}\nVentana temporal: últimos ${r.years} años. Máximo de artículos a recuperar: ${r.maxRecords}.

Devuelve PRIMERO un bloque \`\`\`json con exactamente estas claves:
{"pico":{"P":"","I":"","C":"","O":""},
 "pubmed_query":"cadena lista para PubMed con términos MeSH [MeSH Terms] y texto libre [tiab], operadores AND/OR y paréntesis",
 "fallback_query":"versión más amplia por si la primera da pocos resultados",
 "inclusion":[""],"exclusion":[""],"study_types":[""]}
y DESPUÉS, en prosa breve, la hoja de asignación para el Investigador (alcance, entregables y criterio de cierre).`,

  investigacion: (r, recordsTxt, search) => `ENCARGO:\n${r.outputs.encargo}\n\nASIGNACIÓN DEL COORDINADOR:\n${r.outputs.asignacion}\n\nESTRATEGIA EJECUTADA EN PUBMED: ${search.used}\nResultados totales en PubMed: ${search.total}. Registros recuperados y entregados: ${r.records.length}.\n\nREGISTROS (única fuente permitida; cita con [PMID:xxxxxxxx]):\n${recordsTxt}\n\nConstruye el DOSSIER DE EVIDENCIA con estos apartados:
1. Pregunta y alcance
2. Estrategia ejecutada (consulta, nº de resultados, nº de registros usados)
3. Hallazgos por tema, cada afirmación con su cita [PMID:…], diseño del estudio y tamaño de la muestra si aparece en el resumen
4. Calidad de la evidencia y riesgo de sesgo
5. Contradicciones y brechas
6. Registros descartados o poco útiles, y por qué${r.supportText ? '\n7. Material de apoyo del usuario: qué aporta y cómo se relaciona con la evidencia de PubMed (cítalo como [DOC:n], nunca con PMID)' : ''}
No uses ningún PMID que no esté en la lista. Si los registros no responden la pregunta, dilo.${r.supportText ? '\n\n' + r.supportText : ''}`,

  verificacion: (r, recordsTxt, dossier, audit, round) => `Eres el control de calidad. ${round ? `Esta es la RONDA ${round + 1} de verificación (el investigador ya corrigió).` : ''}
AUDITORÍA AUTOMÁTICA DE CITAS: el dossier cita ${audit.cited} PMID distintos. PMIDs citados que NO existen en los registros recuperados: ${audit.unknown.length ? audit.unknown.join(', ') : 'ninguno'}.${audit.docsUnknown && audit.docsUnknown.length ? ` Citas [DOC:n] que NO existen en el material aportado: ${audit.docsUnknown.join(', ')}.` : ''}

REGISTROS ORIGINALES DE PUBMED (la verdad de referencia):\n${recordsTxt}${r.supportText ? '\n\n' + r.supportText + '\n\n(Verifica también cada afirmación del dossier que se apoye en [DOC:n] contra el texto del documento; el material aportado NO es evidencia indexada.)' : ''}\n\nDOSSIER A VERIFICAR:\n${dossier}\n\nEntrega:
## Tabla de verificación
| # | Afirmación del dossier | PMID | Veredicto (Respaldada / Parcial / Sin respaldo / Contradicha) | Observación |
(una fila por afirmación relevante, sin saltarte ninguna cifra)
## Problemas críticos
## Correcciones exigidas
Termina con una última línea exacta: VEREDICTO: APROBADO  o  VEREDICTO: REVISAR`,

  correccion: (r, dossier, review) => `La Revisora devolvió tu dossier. Corrígelo.\n\nTU DOSSIER ANTERIOR:\n${dossier}\n\nINFORME DE LA REVISORA:\n${review}\n\nEntrega el DOSSIER COMPLETO CORREGIDO (no un parche). Empieza con una sección "Cambios realizados" que enumere cada corrección. Elimina o rebaja toda afirmación que la Revisora marcó como sin respaldo o contradicha. Solo PMIDs de los registros originales.`,

  sintesis: (r) => `ENCARGO:\n${r.outputs.encargo}\n\nDOSSIER VERIFICADO:\n${r.outputs.investigacion}\n\nINFORME FINAL DE LA REVISORA (${r.verdict}):\n${trunc(r.outputs.verificacion, 9000)}${r.verdict !== 'APROBADO' ? '\n\n⚠ ATENCIÓN: el dossier NO fue aprobado del todo; excluye toda afirmación marcada como Parcial, Sin respaldo o Contradicha y advierte de ello al principio.' : ''}

Produce la SÍNTESIS:
## Mensajes clave (máx. 5)
## Resumen ejecutivo (≤ 200 palabras)
## Tabla de evidencia (estudio con PMID | diseño | n | hallazgo principal | limitaciones)
## Certeza de la evidencia (narrativa; no declares GRADE formal si no se evaluó)
## Brechas de conocimiento
## Implicaciones prácticas prudentes
Solo contenido verificado. Cita con [PMID:…].`,

  redaccion: (r) => `ENCARGO:\n${r.outputs.encargo}\n\nSÍNTESIS VERIFICADA:\n${r.outputs.sintesis}\n\nESTRATEGIA DE BÚSQUEDA (para Métodos):\n${r.search?.used || ''} — ${r.search?.total ?? '?'} resultados en PubMed; ${r.records.length} registros analizados.\n\nREFERENCIAS DISPONIBLES (única fuente permitida):\n${pubmed.formatReferenceList(r.records)}\n\nRedacta el MANUSCRITO completo en ${LANG[r.language]}, con: título, resumen estructurado, palabras clave, introducción, métodos (búsqueda y selección), resultados/síntesis de la evidencia, discusión, limitaciones, conclusiones y referencias en estilo Vancouver numeradas por orden de aparición e incluyendo "PMID xxxxxxxx" en cada una. Cita en el texto con números [1]. Usa solo las referencias disponibles que realmente cites. Deja entre [CORCHETES] lo que deba completar el autor humano (autores, afiliaciones, financiación, conflictos de interés, aprobación ética). Tipo de artículo según el encargo. Entrega SOLO el manuscrito, íntegramente en ${LANG[r.language]}, sin notas previas ni comentarios en otro idioma; si tienes observaciones para la Jefa, ponlas en una sección final "${r.language === 'en' ? 'Notes for the director' : 'Notas para la directora'}" en el mismo idioma del manuscrito.${r.support && r.support.used.some((u) => u.included) ? `\n\nMATERIAL DE APOYO APORTADO POR LOS AUTORES (cítalo como [DOC:n] en el texto y lístalo al final, aparte de las referencias Vancouver, bajo "${r.language === 'en' ? 'Supporting material provided by the authors' : 'Material de apoyo aportado por los autores'}", sin PMID):\n${r.support.used.filter((u) => u.included).map((u) => `[DOC:${u.id}] ${u.folder ? u.folder + '/' : ''}${u.name}`).join('\n')}` : ''}`,

  maquetacion: (r) => `Revista objetivo: ${r.journal || '(sin revista indicada: usa un formato genérico de revista de oftalmología con referencias Vancouver)'}\nIdioma: ${LANG[r.language]}\n\nMANUSCRITO:\n${r.outputs.redaccion}\n\nEntrega EXACTAMENTE esta estructura:
1) Un bloque \`\`\`json con: {"journal":"nombre normalizado","columns":1,"fontFamily":"serif","abstractFormat":"structured","abstractWordLimit":null,"mainWordLimit":null,"refStyle":"Vancouver","reportingGuideline":"PRISMA"} (ajusta los valores a la revista; columns es 1 o 2; fontFamily es serif o sans)
2) Una línea "## MANUSCRITO MAQUETADO" y debajo el manuscrito completo adaptado a la revista (orden y nombres de sección, formato de resumen, estilo de referencias, declaraciones obligatorias con [PLACEHOLDERS]). No cambies hallazgos, cifras ni citas.
3) "## LISTA DE VERIFICACIÓN" como tabla: Requisito | Estado (Cumple/Parcial/Pendiente) | Acción
4) "## AVISOS" que incluya: las instrucciones para autores vigentes deben contrastarse en la web de la revista antes de enviar; recuento aproximado de palabras frente al límite; cualquier problema de fondo que debas devolver a la Redactora.\n\nIMPORTANTE: escribe TODO el documento (manuscrito, lista de verificación y avisos) en ${LANG[r.language]}.${r.language === 'en' ? ' En inglés usa los encabezados "## FORMATTED MANUSCRIPT", "## COMPLIANCE CHECKLIST" y "## NOTICES" en lugar de los indicados.' : ''}`,

  presentacion: (r) => `MANUSCRITO:\n${r.outputs.redaccion}\n\nRevista objetivo: ${r.journal || 'n/d'}.\nCrea la PRESENTACIÓN (journal club / reunión clínica) con diapositivas y notas del orador íntegramente en ${LANG[r.language]}. 12 a 16 diapositivas separadas por una línea que contenga solo "---". Cada diapositiva: "# Título afirmativo", 2–5 viñetas cortas (o una tabla) y una línea "> ${r.language === 'en' ? 'Speaker notes' : 'Notas'}: …". Orden: portada (tema, revista objetivo, "Borrador"), pregunta clínica, métodos de búsqueda, hallazgos clave (varias), calidad de la evidencia, limitaciones, mensajes para llevar, referencias clave (con PMID). Describe entre [corchetes] las figuras o tablas sugeridas. Ningún número que no esté en el manuscrito.`,

  cierre: (r) => `Cierre del caso "${r.topic}".\nVeredicto de verificación: ${r.verdict} tras ${r.rounds} ronda(s) de corrección.\nAuditoría automática de PMIDs — dossier: ${JSON.stringify(r.audit.dossier)}; manuscrito: ${JSON.stringify(r.audit.manuscript)}; maquetado: ${JSON.stringify(r.audit.layout || {})}.\nAvisos del proceso: ${r.warnings.join(' | ') || 'ninguno'}.\nEntregables: dossier, informe de verificación, síntesis, manuscrito, versión maquetada y presentación.\n\nRedacta tu NOTA DE CIERRE (≤ 220 palabras): (1) veredicto de salida (listo para revisión humana / requiere más trabajo) y por qué, (2) cinco tareas concretas que debe hacer el autor humano antes de enviar, (3) riesgos residuales.`,
};

// ───────────────────────── ejecución ─────────────────────────
function newId(topic) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const slug = topic.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 28).replace(/^-|-$/g, '');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${slug || 'caso'}`;
}

function createRun({ topic, journal = '', language = 'en', years = 5, maxRecords = 12, origin = 'manual', useLibrary = true }) {
  topic = String(topic || '').trim();
  if (!topic) throw new Error('Falta el tema de investigación');
  const run = {
    id: newId(topic), topic, journal: String(journal).trim(), language: language === 'es' ? 'es' : 'en',
    years: Math.min(Math.max(Number(years) || 5, 1), 20), maxRecords: Math.min(Math.max(Number(maxRecords) || 12, 4), 25),
    origin, useLibrary: useLibrary !== false, support: { used: [] }, status: 'running', createdAt: Date.now(), engine: llm.engineInfo(),
    stages: Object.fromEntries(STAGES.map((s) => [s.id, { agent: s.agent, label: s.label, status: 'idle' }])),
    outputs: {}, outputsAlt: {}, versions: {}, records: [], search: null, audit: {}, files: [], log: [], warnings: [], verdict: null, rounds: 0, error: null,
  };
  run.ac = new AbortController();
  runs.set(run.id, run);
  save(run);
  emit(run, { type: 'run', run: publicRun(run) });
  execute(run, 'encargo').catch(() => {});
  return run;
}

async function execute(run, from) {
  run.status = 'running';
  run.error = null;
  run.ac = new AbortController();
  emit(run, { type: 'run', run: publicRun(run) });
  try {
    for (const step of STEPS.slice(STEPS.indexOf(from))) {
      if (step === 'encargo') {
        await handoff(run, 'entrada', 'director', 'Nuevo caso en la mesa');
        await runStage(run, 'encargo', P.encargo(run));
      }
      if (step === 'asignacion') {
        await handoff(run, 'director', 'coordinador', 'Encargo oficial');
        await runStage(run, 'asignacion', P.asignacion(run));
        run.plan = extractJson(run.outputs.asignacion);
        if (!run.plan || (!run.plan.pubmed_query && !run.plan.fallback_query)) {
          log(run, 'Aviso: la asignación no devolvió JSON con pubmed_query; se intentará consulta de respaldo.', 'warn');
        }
      }
      if (step === 'investigacion') {
        if (!(await stepInvestigacion(run))) return; // pausa para decisión humana
      }
      if (step === 'sintesis') {
        await handoff(run, 'revisor', 'sintetizador', run.verdict === 'APROBADO' ? 'Dossier verificado' : 'Dossier con reservas');
        await runStage(run, 'sintesis', P.sintesis(run));
      }
      if (step === 'redaccion') {
        await handoff(run, 'sintetizador', 'redactor', 'Síntesis verificada');
        const t = await runStage(run, 'redaccion', P.redaccion(run));
        run.audit.manuscript = auditCitations(t, run.records, run.supportIds);
        if (run.audit.manuscript.unknown.length) {
          const w = `El manuscrito cita PMIDs que no están en los registros: ${run.audit.manuscript.unknown.join(', ')}`;
          run.warnings.push(w);
          log(run, w, 'warn');
        }
      }
      if (step === 'postproduccion') await stepPostproduccion(run);
      if (step === 'cierre') {
        await Promise.all([handoff(run, 'maquetador', 'director', 'Versión maquetada'), handoff(run, 'presentador', 'director', 'Presentación')]);
        await runStage(run, 'cierre', P.cierre(run));
      }
      if (step === 'traduccion') {
        await handoff(run, 'director', 'redactor', 'Entregables para traducir (ES/EN)');
        await stepTraduccion(run);
      }
    }
    run.status = 'done';
    log(run, 'Caso cerrado. Paquete listo para revisión humana.');
  } catch (e) {
    run.status = run.ac.signal.aborted ? 'cancelled' : 'error';
    run.error = e.message;
    log(run, `Error: ${e.message}`, 'error');
  }
  save(run);
  emit(run, { type: 'run', run: publicRun(run) });
}

async function stepInvestigacion(run) {
  await handoff(run, 'coordinador', 'investigador', 'Hoja de asignación');
  setStage(run, 'investigacion', 'working', { note: 'Consultando PubMed' });
  const plan = run.plan || {};
  const queries = [plan.pubmed_query, plan.fallback_query, `${run.topic} AND (eye OR ophthalmology)`].filter(Boolean);
  let res = null;
  for (const q of queries) {
    log(run, `PubMed ← ${q.slice(0, 160)}`);
    try {
      res = await pubmed.search({ query: q, years: run.years, max: run.maxRecords });
    } catch (e) {
      setStage(run, 'investigacion', 'error', { error: e.message });
      throw e;
    }
    res.used = q;
    log(run, `PubMed → ${res.total} resultados, ${res.records.length} recuperados`);
    if (res.records.length >= 3) break;
  }
  if (!res || res.records.length === 0) {
    const msg = 'PubMed no devolvió artículos para la estrategia propuesta. Reformula el tema (más amplio o en términos MeSH) y vuelve a intentarlo.';
    setStage(run, 'investigacion', 'error', { error: msg });
    throw new Error(msg);
  }
  run.records = res.records;
  run.search = { used: res.used, total: res.total };
  // Material de apoyo del usuario (Biblioteca): fragmentos más relevantes para este tema
  const sel = run.useLibrary === false ? { used: [], prompt: '' } : library.select([run.topic, plan.pubmed_query, JSON.stringify(plan.pico || {})].join(' '));
  run.support = { used: sel.used };
  run.supportText = sel.prompt;
  run.supportIds = sel.used.filter((u) => u.included).map((u) => String(u.id));
  if (sel.used.length) log(run, `Material de apoyo: ${run.supportIds.length} documento(s) entregados al equipo`);
  writeFile(run, '02b-registros-pubmed.md', `# Registros de PubMed\n\nConsulta: \`${res.used}\`\n\n` + pubmed.formatRecords(res.records, 4000));
  const recordsTxt = pubmed.formatRecords(res.records);

  let dossier = await runStage(run, 'investigacion', P.investigacion(run, recordsTxt, { ...run.search }));
  run.audit.dossier = auditCitations(dossier, res.records, run.supportIds);
  let review, rounds = 0;
  for (;;) {
    await handoff(run, 'investigador', 'revisor', rounds ? 'Dossier corregido' : 'Dossier de evidencia');
    review = await runStage(run, 'verificacion', P.verificacion(run, recordsTxt, dossier, run.audit.dossier, rounds), rounds ? `ronda ${rounds + 1}` : '');
    run.verdict = parseVerdict(review);
    if (run.verdict === 'APROBADO') break;
    setStage(run, 'verificacion', 'revise', { verdict: run.verdict });
    if (rounds >= MAX_REVISIONS) break;
    rounds++;
    run.rounds = rounds;
    await handoff(run, 'revisor', 'investigador', 'Correcciones exigidas');
    dossier = await runStage(run, 'investigacion', P.correccion(run, dossier, review), `revisión ${rounds}`);
    run.audit.dossier = auditCitations(dossier, res.records, run.supportIds);
  }
  if (run.verdict !== 'APROBADO') {
    run.status = 'needs_human';
    const w = `La Revisora no aprobó el dossier tras ${rounds} corrección(es). Se requiere decisión humana.`;
    run.warnings.push(w);
    log(run, w, 'warn');
    save(run);
    emit(run, { type: 'run', run: publicRun(run) });
    return false;
  }
  setStage(run, 'verificacion', 'done', { verdict: 'APROBADO' });
  return true;
}

async function stepPostproduccion(run) {
  await Promise.all([handoff(run, 'redactor', 'maquetador', 'Manuscrito'), handoff(run, 'redactor', 'presentador', 'Manuscrito')]);
  const [lay, deck] = await Promise.allSettled([
    runStage(run, 'maquetacion', P.maquetacion(run)),
    runStage(run, 'presentacion', P.presentacion(run)),
  ]);
  if (lay.status === 'fulfilled') {
    const text = lay.value;
    const spec = extractJson(text) || {};
    const m = text.match(/##\s*(?:MANUSCRITO MAQUETADO|FORMATTED MANUSCRIPT)\s*\n([\s\S]*?)(?=\n##\s*(?:LISTA DE VERIFICACI[ÓO]N|COMPLIANCE CHECKLIST|CHECKLIST)|$)/i);
    const manuscript = m ? m[1].trim() : text;
    run.layoutSpec = spec;
    run.audit.layout = auditCitations(manuscript, run.records, run.supportIds);
    buildHtmlExports(run);
  } else {
    run.warnings.push(`Maquetación falló: ${lay.reason.message}`);
  }
  if (deck.status === 'fulfilled') {
    buildHtmlExports(run);
  } else {
    run.warnings.push(`Presentación falló: ${deck.reason.message}`);
  }
  if (lay.status === 'rejected' && deck.status === 'rejected') throw new Error('Fallaron la maquetación y la presentación');
}

// ───────────────────────── traducción ES ⇄ EN ─────────────────────────
const TRANSLATOR_SYSTEM = `Eres un traductor científico-médico profesional (español ⇄ inglés) especializado en oftalmología. Traduces con fidelidad total: no resumes, no añades, no omites y no corriges el contenido. Reglas: conserva intactos los números, unidades, valores p, intervalos de confianza, siglas, nombres propios, nombres de revistas, DOI y todos los identificadores PMID (por ejemplo [PMID:12345678]); conserva exactamente la estructura Markdown (títulos, tablas, listas, negritas, separadores "---"); no traduzcas el contenido de bloques de código ni de bloques json; usa la terminología médica estándar del idioma de destino; los marcadores entre [CORCHETES] se traducen manteniendo los corchetes. Devuelve SOLO la traducción, sin comentarios, explicaciones ni etiquetas añadidas.`;
const TRANSLATE_EXTRA = {
  verificacion: 'La última línea "VEREDICTO: APROBADO|REVISAR" se escribe en inglés como "VERDICT: APPROVED|REVISE" (y al revés al traducir al español). Los veredictos de la tabla (Respaldada, Parcial, Sin respaldo, Contradicha) se traducen como Supported, Partial, Unsupported, Contradicted.',
  maquetacion: 'Conserva LITERALMENTE el bloque ```json inicial. Los tres encabezados de sección se traducen exactamente así: "## MANUSCRITO MAQUETADO" ⇄ "## FORMATTED MANUSCRIPT", "## LISTA DE VERIFICACIÓN" ⇄ "## COMPLIANCE CHECKLIST", "## AVISOS" ⇄ "## NOTICES" (el sistema los usa para procesar el documento). Traduce todo lo demás, incluida la lista de verificación y los avisos.',
  presentacion: 'Conserva los separadores "---" entre diapositivas. La línea de notas del orador empieza por "> Notas:" en español y por "> Speaker notes:" en inglés. Traduce títulos, viñetas, tablas y notas.',
};
async function translate(run, stageId, text, from, to) {
  const names = { es: 'español', en: 'inglés (English)' };
  const st = STAGES.find((s) => s.id === stageId);
  const extra = TRANSLATE_EXTRA[stageId] ? `\n${TRANSLATE_EXTRA[stageId]}` : '';
  const content = `Traduce del ${names[from]} al ${names[to]} el siguiente documento (${st.label}).${extra}\n\n<documento>\n${text}\n</documento>`;
  const out = await llm.complete({ system: TRANSLATOR_SYSTEM, messages: [{ role: 'user', content }], signal: run.ac?.signal, maxTokens: 16000 });
  return (out || '').trim().replace(/^<documento>\s*/i, '').replace(/\s*<\/documento>$/i, '').trim();
}
const pmidSet = (t) => new Set([...String(t).matchAll(/PMID[:\s]*([0-9]{6,9})/gi)].map((m) => m[1]));
async function stepTraduccion(run) {
  const ids = TRANSLATABLE.filter((id) => run.outputs[id]);
  run.outputsAlt ||= {};
  setStage(run, 'traduccion', 'working', { note: `0/${ids.length}` });
  log(run, `Traducción ES/EN de ${ids.length} entregas`);
  const queue = [...ids];
  let done = 0;
  const worker = async () => {
    while (queue.length) {
      const id = queue.shift(), from = langOf(run, id), to = otherLang(from);
      try {
        const t = await translate(run, id, run.outputs[id], from, to);
        run.outputsAlt[id] = t;
        const n = String(STAGES.findIndex((s) => s.id === id) + 1).padStart(2, '0');
        writeFile(run, `${n}-${id}.${to}.md`, t);
        const a = pmidSet(run.outputs[id]), b = pmidSet(t);
        const lost = [...a].filter((p) => !b.has(p));
        if (lost.length) { const w = `La traducción de «${id}» perdió citas PMID: ${lost.join(', ')}`; run.warnings.push(w); log(run, w, 'warn'); }
      } catch (e) {
        if (run.ac?.signal?.aborted) throw e;
        const w = `No se pudo traducir «${id}»: ${e.message}`; run.warnings.push(w); log(run, w, 'warn');
      }
      done++;
      setStage(run, 'traduccion', 'working', { note: `${done}/${ids.length}` });
    }
  };
  await Promise.all([worker(), worker()]);
  buildHtmlExports(run);
  setStage(run, 'traduccion', 'done', { note: `${Object.keys(run.outputsAlt).length}/${ids.length}` });
}
function layoutManuscript(text) {
  const m = text.match(/##\s*(?:MANUSCRITO MAQUETADO|FORMATTED MANUSCRIPT)\s*\n([\s\S]*?)(?=\n##\s*(?:LISTA DE VERIFICACI[ÓO]N|COMPLIANCE CHECKLIST|CHECKLIST)|$)/i);
  return m ? m[1].trim() : text;
}
// Escribe el manuscrito maquetado y la presentación en HTML, en cada idioma que ya exista.
function buildHtmlExports(run) {
  const spec = run.layoutSpec || {};
  for (const lang of ['es', 'en']) {
    const lay = lang === langOf(run, 'maquetacion') ? run.outputs.maquetacion : run.outputsAlt?.maquetacion;
    if (lay) writeFile(run, `manuscrito-maquetado.${lang}.html`, ex.manuscriptHtml(layoutManuscript(lay), spec, { journal: run.journal, title: run.topic, lang }));
    const deck = lang === langOf(run, 'presentacion') ? run.outputs.presentacion : run.outputsAlt?.presentacion;
    if (deck) writeFile(run, `presentacion.${lang}.html`, ex.deckHtml(deck, { title: run.topic, lang }));
  }
}

function continueRun(id) {
  const run = runs.get(id);
  if (!run || run.status !== 'needs_human') throw new Error('El caso no está esperando decisión');
  run.warnings.push('Continuado por decisión humana con dossier NO aprobado por la Revisora.');
  run.forced = true;
  execute(run, 'sintesis').catch(() => {});
  return run;
}
function cancelRun(id) {
  const run = runs.get(id);
  if (!run) throw new Error('Caso no encontrado');
  if (run.status === 'needs_human') { run.status = 'cancelled'; save(run); emit(run, { type: 'run', run: publicRun(run) }); return run; }
  run.ac?.abort();
  return run;
}
function deleteRun(id) {
  const run = runs.get(id);
  if (!run) return false;
  if (run.status === 'running') throw new Error('Cancela el caso antes de borrarlo');
  runs.delete(id);
  fs.rmSync(path.join(RUNS, `${id}.json`), { force: true });
  fs.rmSync(path.join(RUNS, id), { recursive: true, force: true });
  bus.emit('event', { type: 'run_deleted', runId: id });
  return true;
}

// ───────────────────────── contexto para el chat ─────────────────────────
function contextFor(agentId, run) {
  if (!run) return 'No hay ningún caso abierto en este momento. Si te preguntan por el trabajo de la oficina, indica que no hay caso activo y ofrece ayudar a plantear uno.';
  const o = run.outputs;
  const pick = {
    director: ['encargo', 'cierre'],
    coordinador: ['encargo', 'asignacion'],
    investigador: ['asignacion', 'investigacion'],
    revisor: ['investigacion', 'verificacion'],
    sintetizador: ['verificacion', 'sintesis'],
    redactor: ['sintesis', 'redaccion'],
    maquetador: ['redaccion', 'maquetacion'],
    presentador: ['redaccion', 'presentacion'],
  }[agentId] || [];
  const parts = pick.filter((k) => o[k]).map((k) => `### ${k.toUpperCase()}\n${trunc(o[k], 9000)}`);
  if (['investigador', 'revisor'].includes(agentId) && run.records.length) {
    parts.push(`### REGISTROS DE PUBMED (${run.records.length})\n${trunc(pubmed.formatRecords(run.records, 1200), 14000)}`);
  }
  if (['investigador', 'revisor', 'redactor'].includes(agentId) && run.supportText) parts.push(`### MATERIAL DE APOYO (documentos aportados por el usuario)\n${trunc(run.supportText, 12000)}`);
  const stageLine = Object.entries(run.stages).map(([k, s]) => `${k}:${s.status}`).join(', ');
  return `CASO: "${run.topic}" · revista objetivo: ${run.journal || 'n/d'} · estado: ${run.status} · veredicto de verificación: ${run.verdict || 'pendiente'}\nEtapas: ${stageLine}\nAvisos: ${run.warnings.join(' | ') || 'ninguno'}\n\n${parts.join('\n\n') || '(todavía no hay entregables de tus etapas)'}`;
}

module.exports = { bus, runs, STAGES, createRun, continueRun, cancelRun, deleteRun, publicRun, contextFor, RUNS };
