(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const api = async (url, opts) => {
    const r = await fetch(url, opts && opts.body ? { ...opts, headers: { 'content-type': 'application/json' }, body: JSON.stringify(opts.body) } : opts);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j;
  };

  const S = { agents: [], stages: [], runs: [], run: null, agent: 'director', live: '', liveStage: null, streaming: false, office: null, alias: {}, sched: [] };
  const byId = (id) => S.agents.find((a) => a.id === id);
  const VERB = { encargo: 'ENCARGO', asignacion: 'ASIGNANDO', investigacion: 'INVESTIGANDO', verificacion: 'VERIFICANDO', sintesis: 'SINTETIZANDO', redaccion: 'REDACTANDO', maquetacion: 'MAQUETANDO', presentacion: 'PRESENTANDO', cierre: 'CERRANDO', traduccion: 'TRADUCIENDO' };
  const NARR = {
    entrada: 'Un día soleado en la oficina. Cuando llegue un caso, el dossier saldrá de recepción por el sendero.',
    director: 'Elena Varga lee el tema, decide el ángulo y deja el encargo oficial sobre la mesa.',
    coordinador: 'Marcos convierte la idea en un plan: pregunta PICO, términos de búsqueda y alcance.',
    investigador: 'Íñigo busca en PubMed y solo usa los artículos reales que tiene delante.',
    revisor: 'Renata contrasta cada afirmación con su fuente. Si algo no cuadra, el dossier vuelve a Íñigo.',
    sintetizador: 'Tomás se queda solo con lo verificado y lo resume sin perder matices.',
    redactor: 'Lucía escribe el manuscrito con estructura de paper, citando solo fuentes verificadas.',
    maquetador: 'Dante adapta el manuscrito a las normas de la revista elegida.',
    presentador: 'Camila convierte el paper en una presentación clara, con notas del orador.',
    cierre: 'Caso cerrado. Elena deja el paquete listo para que lo revise un humano.',
  };
  const QUICK = {
    director: ['¿Qué línea editorial recomiendas para el próximo trimestre?', '¿Qué temas de oftalmología tienen más recorrido para una revisión?', '¿En qué estado está el caso actual?'],
    coordinador: ['Propón 5 temas para investigar esta semana', 'Redáctame una estrategia PICO para glaucoma de ángulo abierto', '¿Cómo organizarías una agenda diaria?'],
    investigador: ['¿Qué evidencia hay en el caso actual y cuál es la más sólida?', 'Explícame la estrategia de búsqueda que usaste', '¿Qué brechas de evidencia ves?'],
    revisor: ['¿Qué problemas encontraste en el último dossier?', 'Revisa con lupa las cifras del caso actual', '¿Qué estudios del caso son los más débiles?'],
    sintetizador: ['Dame el resumen en 5 líneas del caso actual', '¿Qué certeza tiene la evidencia?', 'Hazme una tabla comparativa de los estudios'],
    redactor: ['Propón 3 títulos para el manuscrito', 'Reescribe la discusión con un tono más prudente', '¿Qué faltaría para enviar el manuscrito?'],
    maquetador: ['¿Qué exige la revista objetivo para el resumen?', '¿Qué lista de verificación (PRISMA/STROBE…) aplica?', '¿Cuántas palabras tiene el manuscrito frente al límite?'],
    presentador: ['Prepárame un guion de 5 minutos', '¿Qué figuras convendría preparar?', 'Reduce la presentación a 8 diapositivas'],
  };

  // ───────── arranque ─────────
  async function init() {
    const info = await api('/api/agents');
    S.agents = info.agents; S.stages = info.stages;
    for (const a of S.agents) {
      S.alias[a.id] = a.id; S.alias[norm(a.name.split(' ')[0])] = a.id; S.alias[norm(a.short)] = a.id; S.alias[norm(a.role.split(' ')[0])] = a.id;
    }
    Object.assign(S.alias, { jefa: 'director', jefe: 'director', direccion: 'director', revisora: 'revisor', verificacion: 'revisor', investigacion: 'investigador', redaccion: 'redactor', redactora: 'redactor', presentadora: 'presentador', presentacion: 'presentador', sintesis: 'sintetizador', maquetacion: 'maquetador', coordinacion: 'coordinador' });
    const e = info.engine;
    updateEngineUI(e);
    loadLogo();
    S.office = await Office.build($('#office'), S.agents, selectAgent);
    buildDeptTabs();
    S.PF = Profiles.init({ $, $$, S, byId, agentState, selectAgent, openDoc, closeDoc, api });
    addEventListener('office-profile', (e) => S.PF.open(e.detail));
    $('#who').addEventListener('click', (e) => { if (e.target.id === 'prof') S.PF.open(S.agent); });
    S.LIB = Library.init({ $, api, switchTab });
    buildChips(); buildFlow(); S.PF.renderTeam();
    await loadRuns();
    await selectAgent('director');
    connectEvents();
    loadSchedule();
    setNarr('entrada');
    if (window.OficinaFeatures) window.OficinaFeatures.onReady(info.engine);
  }

  function updateEngineUI(e) {
    if (!e) return;
    const ENGINE_NAMES = { gemini: 'Google Gemini', api: 'API Anthropic', cli: 'Claude Code' };
    $('#engine').className = 'engine' + (e.engine === 'demo' ? ' demo' : '');
    $('#engine').innerHTML = e.engine === 'demo' ? 'Motor: <b>Sin conectar</b>' : `Motor: <b>${ENGINE_NAMES[e.engine] || e.engine}</b> · ${e.model}`;
    if (window.OficinaFeatures) window.OficinaFeatures.syncAuthBadge(e);
  }

  // Logo del Dr. Salvatierra: si existe public/brand/logo.(svg|png|webp|jpg) se muestra en la cabecera.
  function loadLogo() {
    const img = $('#brandlogo'); const names = ['logo.webp', 'logo.svg', 'logo.png', 'logo.jpg']; let i = 0;
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { if (++i < names.length) img.src = 'brand/' + names[i]; };
    img.src = 'brand/' + names[0];
  }
  function buildDeptTabs() {
    const box = $('#deptTabs');
    box.innerHTML = [{ key: '', name: 'Toda la oficina' }, ...Office.DEPTS].map((d) => `<button class="dtab${d.key ? '' : ' on'}" data-k="${d.key}" role="tab">${d.name}</button>`).join('');
    $$('.dtab', box).forEach((b) => b.addEventListener('click', () => S.office.focus(b.dataset.k || null)));
    addEventListener('office-focus', (e) => $$('.dtab', box).forEach((b) => b.classList.toggle('on', b.dataset.k === (e.detail || ''))));
  }
  function setNarr(key) { $('#narr').textContent = NARR[key] || ''; }

  // ───────── eventos en vivo ─────────
  function connectEvents() {
    const es = new EventSource('/api/events');
    es.onmessage = (m) => {
      const ev = JSON.parse(m.data);
      if (ev.type === 'auth') {
        updateEngineUI(ev.engine);
        return;
      }
      if (ev.type === 'run') {
        upsertRun(ev.run);
        if (!S.run || S.run.id === ev.run.id || ev.run.status === 'running') { if (!S.run || S.run.id !== ev.run.id) S.live = ''; S.run = ev.run; }
        renderAll();
      } else if (ev.type === 'run_deleted') {
        S.runs = S.runs.filter((r) => r.id !== ev.runId);
        if (S.run?.id === ev.runId) { S.run = S.runs[0] || null; S.live = ''; }
        renderAll();
      } else if (S.run && ev.runId === S.run.id) {
        if (ev.type === 'stage') {
          S.run.stages[ev.stage] = { ...S.run.stages[ev.stage], status: ev.status, note: ev.note, verdict: ev.verdict, error: ev.error };
          if (ev.status === 'working') { S.live = ''; S.liveStage = ev.stage; setNarr(ev.stage === 'cierre' ? 'cierre' : ev.agent); }
          renderAll();
        } else if (ev.type === 'delta') {
          S.live += ev.text; S.liveStage = ev.stage;
          const box = $('#livebox'); if (box) { box.textContent = S.live.slice(-900); box.scrollTop = box.scrollHeight; }
        } else if (ev.type === 'handoff') {
          S.office.handoff(ev.from, ev.to);
        } else if (ev.type === 'log') {
          (S.run.log ||= []).push({ t: Date.now(), text: ev.text, level: ev.level });
          renderRunBox();
        }
      }
    };
  }
  function upsertRun(r) { const i = S.runs.findIndex((x) => x.id === r.id); if (i >= 0) S.runs[i] = r; else S.runs.unshift(r); }
  async function loadRuns() {
    S.runs = (await api('/api/runs')).runs;
    S.run = S.runs.find((r) => r.status === 'running' || r.status === 'needs_human') || S.runs[0] || null;
    renderAll();
  }

  // ───────── render general ─────────
  function agentState(id) {
    if (!S.run) return ['idle', ''];
    const sts = Object.entries(S.run.stages).filter(([, s]) => s.agent === id);
    const w = sts.find(([, s]) => s.status === 'working');
    if (w) return ['working', VERB[w[0]] + (w[1].note ? ' · ' + w[1].note.toUpperCase() : '')];
    if (sts.some(([, s]) => s.status === 'error')) return ['error', 'ERROR'];
    if (sts.some(([, s]) => s.status === 'revise')) return ['revise', 'A REVISAR'];
    if (sts.some(([, s]) => s.status === 'done')) return ['done', ''];
    return ['idle', ''];
  }
  function renderAll() {
    for (const a of S.agents) { const [st, tx] = agentState(a.id); S.office.setState(a.id, st, tx); }
    $$('.chip8').forEach((c) => { const st = agentState(c.dataset.id)[0]; $('.st', c).className = 'st ' + st; });
    const nw = S.agents.filter((a) => agentState(a.id)[0] === 'working').length, cw = $('#nwork'); cw.textContent = `${nw} trabajando`; cw.classList.toggle('on', nw > 0);
    renderFlow(); renderRunBox(); renderHistory(); if (S.PF) S.PF.renderTeam();
    $('#caseline').textContent = S.run ? `Caso: ${S.run.topic.slice(0, 90)}${S.run.journal ? ' · ' + S.run.journal : ''}` : 'Sin caso abierto · la oficina está lista';
    const dot = $('#casedot'); dot.className = 'dot' + (S.run?.status === 'running' ? ' working' : S.run?.status === 'needs_human' ? ' needs' : '');
  }

  // ───────── flujo ─────────
  function buildFlow() {
    $('#flow').innerHTML = S.stages.map((s, i) => `${i ? '<span class="farrow">›</span>' : ''}<button class="fstep" data-stage="${s.id}" disabled><i class="fd">${i + 1}</i>${s.label}</button>`).join('');
    $$('.fstep').forEach((b) => b.addEventListener('click', () => openDoc(b.dataset.stage)));
  }
  function renderFlow() {
    $$('.fstep').forEach((b) => {
      const st = S.run?.stages[b.dataset.stage];
      b.className = 'fstep ' + (st && st.status !== 'idle' ? st.status : '');
      b.disabled = !st || !['done', 'revise'].includes(st.status);
    });
  }

  // ───────── chat ─────────
  function buildChips() {
    $('#chips').innerHTML = S.agents.map((a) => `<button class="chip8" data-id="${a.id}" style="--c:${a.color}" title="${a.name} · ${a.role}"><span class="st"></span><i></i>${a.short.toUpperCase()}</button>`).join('');
    $$('.chip8').forEach((c) => c.addEventListener('click', () => selectAgent(c.dataset.id)));
  }
  async function selectAgent(id) {
    S.agent = id; const a = byId(id);
    $$('.chip8').forEach((c) => c.classList.toggle('on', c.dataset.id === id));
    S.office.select(id);
    $('#who').style.setProperty('--c', a.color);
    $('#who').innerHTML = `<div class="who-main"><div class="who-title"><b>${a.name}</b> <span class="who-role">· ${a.role}</span></div><span class="who-tag">${a.tagline}</span></div><div class="who-acts"><button type="button" id="prof" title="Ver el perfil de ${a.name}">Ver perfil</button><button type="button" id="clear" class="who-clear" title="Borrar la conversación con ${a.name}">Borrar</button></div>`;
    $('#clear').onclick = async () => { if (confirm(`¿Borrar la conversación con ${a.name}?`)) { await api(`/api/chat/${id}`, { method: 'DELETE' }); selectAgent(id); } };
    $('#quick').innerHTML = (QUICK[id] || []).map((q) => `<button type="button">${q}</button>`).join('');
    $$('#quick button').forEach((b) => b.addEventListener('click', () => { $('#input').value = b.textContent; $('#input').focus(); }));
    const { history } = await api(`/api/chat/${id}`);
    $('#msgs').innerHTML = '';
    if (!history.length) addMsg('bot', `Soy ${a.name}, ${a.role.toLowerCase()}. ${a.tagline} ¿En qué te ayudo?`, a);
    history.forEach((m) => addMsg(m.role === 'user' ? 'user' : 'bot', m.content, a, '', m.attachments || []));
    scrollMsgs();
    switchTab('chat');
  }
  function renderMsgAttachments(list) {
    if (!Array.isArray(list) || !list.length) return '';
    return `<div class="msg-atts">${list.map((att) => {
      const url = att.url || `/api/chat/file/${att.id}`;
      if (att.kind === 'image') {
        return `<a class="msg-att-img" href="${url}" target="_blank" rel="noopener" title="${escapeHtml(att.name)}"><img src="${url}" alt="${escapeHtml(att.name)}"><span>${escapeHtml(att.name)}</span></a>`;
      }
      const badge = (att.ext || 'ARCH').slice(0, 4).toUpperCase();
      return `<a class="msg-att-chip" href="${url}?dl=1" target="_blank" rel="noopener" title="Descargar ${escapeHtml(att.name)}"><b>${escapeHtml(badge)}</b><span>${escapeHtml(att.name)}</span></a>`;
    }).join('')}</div>`;
  }
  function addMsg(kind, text, a, cls = '', attachments = []) {
    const d = document.createElement('div');
    d.className = `msg ${kind} ${cls}`; if (a) d.style.setProperty('--c', a.color);
    if (kind === 'bot') {
      d.innerHTML = `<div class="msg-head"><span class="nm">${a.name.toUpperCase()}</span><button type="button" class="msg-speak-btn" title="Escuchar respuesta de ${escapeHtml(a.name)}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span>Escuchar</span></button></div><div class="doc">${MD.render(text)}</div>`;
      const sb = $('.msg-speak-btn', d);
      if (sb) sb.addEventListener('click', () => {
        const currentTxt = d.dataset.rawText || text;
        if (window.OficinaFeatures) window.OficinaFeatures.speakText(currentTxt, a.id);
      });
      d.dataset.rawText = text;
    } else {
      d.innerHTML = `${renderMsgAttachments(attachments)}<div class="user-txt">${escapeHtml(text)}</div>`;
    }
    $('#msgs').appendChild(d);
    return d;
  }
  const scrollMsgs = () => { const m = $('#msgs'); m.scrollTop = m.scrollHeight; };

  async function sendChat(raw) {
    const pendingAtts = (window.OficinaFeatures && window.OficinaFeatures.getPendingAttachments) ? window.OficinaFeatures.getPendingAttachments() : [];
    let text = String(raw || '').trim();
    if ((!text && !pendingAtts.length) || S.streaming) return;
    let m;
    if (!pendingAtts.length && (m = text.match(/^\/investigar\s+([\s\S]+)/i))) { $('#f-topic').value = m[1]; switchTab('case'); $('#caseform').requestSubmit(); $('#input').value = ''; return; }
    if ((m = text.match(/^@(\S+)\s+([\s\S]*)/))) {
      const t = S.alias[norm(m[1])];
      if (t && (m[2].trim() || pendingAtts.length)) { if (t !== S.agent) await selectAgent(t); text = m[2].trim(); }
    }
    const atts = (window.OficinaFeatures && window.OficinaFeatures.consumePendingAttachments) ? window.OficinaFeatures.consumePendingAttachments() : [];
    const a = byId(S.agent);
    const shownText = text || `Analiza ${atts.length === 1 ? 'este archivo adjunto' : 'estos archivos adjuntos'}.`;
    $('#input').value = ''; $('#input').style.height = '';
    addMsg('user', shownText, a, '', atts); scrollMsgs();
    const bubble = addMsg('bot', '', a); const body = $('.doc', bubble); body.classList.add('typing');
    S.streaming = true; $('#send').disabled = true; S.office.setState(a.id, agentState(a.id)[0] === 'idle' ? 'talk' : agentState(a.id)[0], agentState(a.id)[0] === 'idle' ? 'RESPONDIENDO' : agentState(a.id)[1]);
    let full = '', raf = 0;
    const paint = () => { raf = 0; body.innerHTML = MD.render(full); bubble.dataset.rawText = full; scrollMsgs(); };
    try {
      const resp = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ agent: a.id, message: text, runId: S.run?.id, attachments: atts.map((x) => x.id) }) });
      if (!resp.ok) throw new Error((await resp.json()).error || 'Error del servidor');
      const reader = resp.body.getReader(); const dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
          if (!line.startsWith('data:')) continue;
          const ev = JSON.parse(line.slice(5));
          if (ev.delta) { full += ev.delta; if (!raf) raf = requestAnimationFrame(paint); }
          if (ev.error) throw new Error(ev.error);
        }
      }
      paint();
      if (full && window.OficinaFeatures) window.OficinaFeatures.onAssistantReply(full, a.id);
    } catch (e) {
      bubble.classList.add('err'); body.innerHTML = MD.render((full ? full + '\n\n' : '') + '**Error:** ' + e.message);
    } finally {
      body.classList.remove('typing'); S.streaming = false; $('#send').disabled = false; renderAll();
    }
  }

  // ───────── pestañas ─────────
  function switchTab(t) {
    $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'tab-' + t));
    if (t === 'chat') scrollMsgs();
  }

  // ───────── caso ─────────
  function renderRunBox() {
    const r = S.run, box = $('#runbox');
    if (!r) { box.innerHTML = '<div class="card"><h3>Caso actual</h3><p class="hint">Todavía no hay ningún caso. Abre uno arriba o programa una investigación recurrente en la Agenda.</p></div>'; return; }
    const STN = { running: 'EN CURSO', done: 'CERRADO', needs_human: 'ESPERA DECISIÓN', error: 'ERROR', cancelled: 'CANCELADO', interrupted: 'INTERRUMPIDO' };
    const rows = S.stages.map((s) => {
      const st = r.stages[s.id] || { status: 'idle' };
      const ag = byId(s.agent);
      const can = ['done', 'revise'].includes(st.status);
      return `<div class="strow ${st.status}"><i class="sd">${S.stages.indexOf(s) + 1}</i><div>${s.label} <small>${ag.name}${st.note ? ' · ' + st.note : ''}${st.error ? ' · ' + st.error : ''}</small></div><button class="mini" data-open="${s.id}" ${can ? '' : 'disabled'}>Ver</button></div>`;
    }).join('');
    const unk = [r.audit?.dossier, r.audit?.manuscript, r.audit?.layout].filter(Boolean).flatMap((a) => a.unknown || []);
    const auditTxt = r.audit?.dossier ? (unk.length ? `<p class="warn">⚠ Auditoría de citas: PMIDs no encontrados en PubMed recuperado → ${[...new Set(unk)].join(', ')}</p>` : `<p class="hint">✓ Auditoría automática: todas las citas (${r.audit.dossier.cited} en el dossier) corresponden a artículos recuperados de PubMed.</p>`) : '';
    const files = (r.files || []).map((f) => `<a href="/api/runs/${r.id}/file/${f}" target="_blank" rel="noopener">${f}</a>`).join('');
    const banner = r.status === 'needs_human' ? `<div class="banner"><b>La Revisora no aprobó el dossier</b> tras ${r.rounds} corrección(es). Revisa su informe (etapa Verificación) y decide.<div class="acts"><button class="mini" id="b-cont">Continuar de todos modos</button><button class="mini" id="b-stop">Descartar caso</button></div></div>` : '';
    const live = r.status === 'running' ? `<div id="livebox" class="live">${escapeHtml(S.live.slice(-900))}</div>` : '';
    box.innerHTML = `<div class="card"><h3>Caso actual</h3>
      <div><span class="badge ${r.status}">${STN[r.status] || r.status}</span> <b>${escapeHtml(r.topic)}</b></div>
      <div class="hint">${r.journal ? 'Revista: ' + escapeHtml(r.journal) + ' · ' : ''}${r.language === 'es' ? 'Español' : 'Inglés'} · ${r.recordCount || 0} artículos de PubMed${r.verdict ? ' · verificación: ' + r.verdict : ''}</div>
      ${banner}${r.error ? `<p class="warn">Error: ${escapeHtml(r.error)}</p>` : ''}${(r.warnings || []).map((w) => `<p class="warn">⚠ ${escapeHtml(w)}</p>`).join('')}${auditTxt}${r.support && r.support.used && r.support.used.length ? `<p class="hint">Material de apoyo usado: ${r.support.used.filter((u) => u.included).map((u) => `<b>DOC:${u.id}</b> ${escapeHtml(u.name)}`).join(' · ') || 'ninguno'}</p>` : ''}
      <div class="stlist">${rows}</div>${live}
      ${r.status === 'running' ? '<button class="mini" id="b-cancel" style="align-self:flex-start">Cancelar caso</button>' : ''}
      ${files ? `<div><div class="hint" style="margin-bottom:4px">Archivos del caso</div><div class="files">${files}</div></div>` : ''}</div>`;
    $$('[data-open]', box).forEach((b) => b.addEventListener('click', () => openDoc(b.dataset.open)));
    const bc = $('#b-cont'); if (bc) bc.onclick = () => api(`/api/runs/${r.id}/continue`, { method: 'POST' }).catch(alert);
    const bs = $('#b-stop'); if (bs) bs.onclick = () => api(`/api/runs/${r.id}/cancel`, { method: 'POST' }).catch(alert);
    const bx = $('#b-cancel'); if (bx) bx.onclick = () => api(`/api/runs/${r.id}/cancel`, { method: 'POST' }).catch(alert);
  }
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function askConfirm(title, text, okLabel) {
    return new Promise((resolve) => {
      const ov = document.createElement('div'); ov.className = 'confirm-ov';
      ov.innerHTML = `<div class="confirm-box" role="alertdialog" aria-modal="true"><h4></h4><p></p><div class="confirm-btns"><button type="button" class="cancel">Cancelar</button><button type="button" class="ok"></button></div></div>`;
      $('h4', ov).textContent = title; $('p', ov).textContent = text; $('.ok', ov).textContent = okLabel || 'Borrar';
      const done = (v) => { document.removeEventListener('keydown', onKey); ov.remove(); resolve(v); };
      const onKey = (ev) => { if (ev.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      ov.addEventListener('click', (ev) => { if (ev.target === ov) done(false); });
      $('.cancel', ov).onclick = () => done(false); $('.ok', ov).onclick = () => done(true);
      document.body.appendChild(ov); $('.cancel', ov).focus();
    });
  }
  function renderHistory() {
    $('#history').innerHTML = S.runs.length ? S.runs.map((r) => `<div class="h ${S.run?.id === r.id ? 'on' : ''}"><span class="t" data-run="${r.id}" title="${escapeHtml(r.topic)}">${escapeHtml(r.topic)}</span><span class="hint">${new Date(r.createdAt).toLocaleDateString()} · ${r.status}</span><button class="mini" data-del="${r.id}" ${r.status === 'running' ? 'disabled' : ''}>✕</button></div>`).join('') : '<p class="hint">Sin casos todavía.</p>';
    $$('[data-run]').forEach((e) => e.addEventListener('click', () => { S.run = S.runs.find((r) => r.id === e.dataset.run); S.live = ''; renderAll(); }));
    const clr = $('#hist-clear'); clr.disabled = !S.runs.some((r) => r.status !== 'running');
    clr.onclick = async () => {
      const n = S.runs.filter((r) => r.status !== 'running').length;
      if (!(await askConfirm('Borrar todo el historial', `Se borrarán ${n} caso${n === 1 ? '' : 's'} con todos sus archivos (dossier, manuscrito, presentación). Los casos en curso no se tocan. Esta acción no se puede deshacer.`, 'Borrar todo'))) return;
      try { await api('/api/runs', { method: 'DELETE' }); S.runs = S.runs.filter((r) => r.status === 'running'); S.run = S.runs[0] || null; renderAll(); } catch (er) { alert(er.message); }
    };
    $$('[data-del]').forEach((e) => e.addEventListener('click', async () => {
      const r0 = S.runs.find((r) => r.id === e.dataset.del);
      if (!(await askConfirm('Borrar este caso', `«${r0 ? r0.topic : 'Caso'}» y todos sus archivos se borrarán. Esta acción no se puede deshacer.`, 'Borrar caso'))) return;
      try { await api(`/api/runs/${e.dataset.del}`, { method: 'DELETE' }); S.runs = S.runs.filter((r) => r.id !== e.dataset.del); if (S.run?.id === e.dataset.del) S.run = S.runs[0] || null; renderAll(); } catch (er) { alert(er.message); }
    }));
  }

  // ───────── visor de documentos ─────────
  const splitSlides = (md) => md.replace(/\r/g, '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const notes = []; const body = s.split('\n').filter((l) => { const m = l.match(/^>\s*(?:\*\*)?(?:Notas?(?: del orador)?|Speaker notes?)(?:\*\*)?:?\s*(.*)$/i); if (m) { notes.push(m[1]); return false; } return true; }).join('\n');
    return { body, notes: notes.join(' ') };
  });
  async function openDoc(stageId, lang) {
    if (!S.run) return;
    const { run } = await api(`/api/runs/${S.run.id}`);
    const st = S.stages.find((s) => s.id === stageId), ag = byId(st.agent);
    // Cada entrega existe en español e inglés: idioma principal (el que escribió el agente) + su traducción.
    const primary = ['redaccion', 'maquetacion', 'presentacion'].includes(stageId) ? run.language : 'es', other = primary === 'es' ? 'en' : 'es';
    const have = { [primary]: run.outputs[stageId] || '', [other]: (run.outputsAlt && run.outputsAlt[stageId]) || '' };
    lang = have[lang] ? lang : primary;
    const text = have[lang] || '';
    $('#m-title').textContent = `${st.label} — ${ag.name}`;
    $('#m-sub').textContent = `${ag.role} · ${run.topic}`;
    const btns = $('#m-btns'); btns.innerHTML = '';
    const mk = (label, fn) => { const b = document.createElement('button'); b.className = 'mini'; b.textContent = label; b.onclick = fn; btns.appendChild(b); };
    if (stageId !== 'traduccion') for (const l of ['es', 'en']) { const b = document.createElement('button'); b.className = 'mini lang' + (l === lang ? ' on' : ''); b.textContent = l === 'es' ? 'Español' : 'English'; b.disabled = !have[l]; b.title = have[l] ? '' : 'Traducción no disponible'; b.onclick = () => openDoc(stageId, l); btns.appendChild(b); }
    mk(`Preguntar a ${ag.name.split(' ')[0]}`, () => { closeDoc(); selectAgent(ag.id); $('#input').focus(); });
    mk('Copiar', () => navigator.clipboard.writeText(text));
    mk('Descargar .md', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' })); a.download = `${stageId}.${lang}.md`; a.click(); });
    const tabs = $('#m-tabs'), body = $('#m-body'); tabs.innerHTML = '';
    const show = (fn, active) => { $$('button', tabs).forEach((b) => b.classList.toggle('on', b.dataset.k === active)); fn(); };
    const addTab = (k, label, fn) => { const b = document.createElement('button'); b.dataset.k = k; b.textContent = label; b.onclick = () => show(fn, k); tabs.appendChild(b); return fn; };
    const asMd = () => { body.className = 'mbody doc'; body.innerHTML = MD.render(text); };
    const lf = run.files.includes(`manuscrito-maquetado.${lang}.html`) ? `manuscrito-maquetado.${lang}.html` : run.files.includes('manuscrito-maquetado.html') ? 'manuscrito-maquetado.html' : null;
    const pf = run.files.includes(`presentacion.${lang}.html`) ? `presentacion.${lang}.html` : run.files.includes('presentacion.html') ? 'presentacion.html' : null;
    if (stageId === 'maquetacion' && lf) {
      const url = `/api/runs/${run.id}/file/${lf}`;
      const f1 = addTab('html', 'Manuscrito maquetado', () => { body.className = 'mbody'; body.innerHTML = `<iframe src="${url}" title="Manuscrito maquetado"></iframe>`; });
      addTab('md', 'Informe del maquetador', asMd);
      mk('Abrir / imprimir PDF', () => window.open(url, '_blank')); mk('Descargar HTML', () => (location.href = url + '?dl=1'));
      show(f1, 'html');
    } else if (stageId === 'presentacion') {
      const slides = splitSlides(text); let i = 0;
      const deck = () => {
        body.className = 'mbody';
        const draw = () => { const s = slides[i]; body.innerHTML = `<div class="deck"><div class="slide doc">${MD.render(s.body)}</div>${s.notes ? `<div class="notes"><b>${lang === 'en' ? 'Notes' : 'Notas'}:</b> ${escapeHtml(s.notes)}</div>` : ''}<div class="slidenav"><button class="mini" id="sp">◀</button><span>${i + 1} / ${slides.length}</span><button class="mini" id="sn">▶</button></div></div>`; $('#sp').onclick = () => { i = Math.max(0, i - 1); draw(); }; $('#sn').onclick = () => { i = Math.min(slides.length - 1, i + 1); draw(); }; };
        draw();
      };
      const f1 = addTab('deck', 'Diapositivas', deck); addTab('md', 'Texto', asMd);
      if (pf) { const u = `/api/runs/${run.id}/file/${pf}`; mk('Abrir presentación', () => window.open(u, '_blank')); mk('Descargar HTML', () => (location.href = u + '?dl=1')); }
      show(f1, 'deck');
    } else if (stageId === 'traduccion') {
      const rows = ['encargo', 'asignacion', 'investigacion', 'verificacion', 'sintesis', 'redaccion', 'maquetacion', 'presentacion', 'cierre'].map((id) => {
        const s = S.stages.find((x) => x.id === id), pl = ['redaccion', 'maquetacion', 'presentacion'].includes(id) ? run.language : 'es', ok = !!(run.outputsAlt && run.outputsAlt[id]);
        return `| ${s.label} | ${run.outputs[id] ? '✓' : '—'} | ${ok ? '✓' : '—'} | ${pl === 'es' ? 'Español' : 'English'} |`;
      });
      body.className = 'mbody doc';
      body.innerHTML = MD.render('## Entregas en español e inglés\n\nCada entrega se produce en un idioma y se traduce al otro. Ábrelas desde su etapa y cambia entre **Español** y **English**.\n\n| Entrega | Original | Traducción | Idioma original |\n|---|---|---|---|\n' + rows.join('\n') + '\n\nLos archivos de cada idioma (`.es` y `.en`) están en la lista de archivos del caso.');
    } else { asMd(); }
    $('#modal').hidden = false; body.scrollTop = 0;
  }
  const closeDoc = () => { $('#modal').hidden = true; $('#m-body').innerHTML = ''; };

  // ───────── agenda ─────────
  async function loadSchedule() { S.sched = (await api('/api/schedule')).schedule; renderSchedule(); }
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function renderSchedule() {
    $('#schedlist').innerHTML = S.sched.length ? S.sched.map((s) => `<div class="sched"><div><b>${escapeHtml(s.topic)}</b><small style="display:block">${s.cadence === 'daily' ? 'Cada día' : 'Cada ' + DAYS[s.day]} a las ${s.time}${s.journal ? ' · ' + escapeHtml(s.journal) : ''} · ${s.language === 'es' ? 'ES' : 'EN'}${s.lastRunDate ? ' · último: ' + s.lastRunDate : ''}</small></div><div class="row" style="flex-wrap:nowrap"><button class="mini" data-run-now="${s.id}">Ejecutar ya</button><button class="mini" data-tog="${s.id}">${s.enabled ? 'Pausar' : 'Activar'}</button><button class="mini" data-sdel="${s.id}">✕</button></div></div>`).join('') : '<p class="hint">No hay investigaciones programadas.</p>';
    $$('[data-run-now]').forEach((b) => b.addEventListener('click', async () => { const s = S.sched.find((x) => x.id === b.dataset.runNow); await startRun({ topic: s.topic, journal: s.journal, language: s.language }); }));
    $$('[data-tog]').forEach((b) => b.addEventListener('click', async () => { const s = S.sched.find((x) => x.id === b.dataset.tog); S.sched = (await api(`/api/schedule/${s.id}`, { method: 'PATCH', body: { enabled: !s.enabled } })).schedule; renderSchedule(); }));
    $$('[data-sdel]').forEach((b) => b.addEventListener('click', async () => { S.sched = (await api(`/api/schedule/${b.dataset.sdel}`, { method: 'DELETE' })).schedule; renderSchedule(); }));
  }

  async function startRun(body) {
    try {
      const { run } = await api('/api/runs', { method: 'POST', body });
      S.live = ''; S.run = run; upsertRun(run); renderAll(); switchTab('case');
    } catch (e) { alert(e.message); }
  }

  // ───────── eventos de UI ─────────
  $$('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('#chatform').addEventListener('submit', (e) => { e.preventDefault(); sendChat($('#input').value); });
  $('#input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat($('#input').value); } });
  $('#caseform').addEventListener('submit', (e) => {
    e.preventDefault();
    const topic = $('#f-topic').value.trim(); if (!topic) return $('#f-topic').focus();
    startRun({ topic, journal: $('#f-journal').value, language: $('#f-lang').value, years: $('#f-years').value, maxRecords: $('#f-max').value, useLibrary: $('#f-lib').checked });
  });
  $('#schedform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const topic = $('#s-topic').value.trim(); if (!topic) return $('#s-topic').focus();
    try { S.sched = (await api('/api/schedule', { method: 'POST', body: { topic, journal: $('#s-journal').value, language: $('#s-lang').value, cadence: $('#s-cad').value, time: $('#s-time').value, day: $('#s-day').value } })).schedule; $('#s-topic').value = ''; renderSchedule(); } catch (er) { alert(er.message); }
  });
  $('#s-cad').addEventListener('change', (e) => ($('#s-daywrap').hidden = e.target.value !== 'weekly'));
  $('#m-close').addEventListener('click', closeDoc);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeDoc(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDoc(); });

  window.OficinaCore = { S, byId, selectAgent, sendChat, updateEngineUI, refreshLibrary: () => S.LIB && S.LIB.refresh && S.LIB.refresh() };

  init().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<pre style="color:#ff8a85;padding:20px">No se pudo iniciar: ${e.message}</pre>`); });
})();
