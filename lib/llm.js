'use strict';
// Motor unificado de IA, Visión Multimodal y Voz (STT + TTS por especialista):
//  1) Google Gemini (OAuth 2.0 Cuenta de Google o Google AI Studio en Llavero de macOS, o GEMINI_API_KEY)
//  2) API de Anthropic (si hay ANTHROPIC_API_KEY)
//  3) CLI de Claude Code (`claude -p`)
//  4) Modo demo

const { spawn, spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const googleAuth = require('./google-auth');
const { TMP_VOICE_DIR } = require('./paths');

const DEFAULT_GEMINI_FALLBACKS = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];
const MODEL_API = process.env.OFICINA_MODEL || 'claude-sonnet-4-5';
const MODEL_CLI = process.env.OFICINA_MODEL || '';
const CLI_CWD = path.join(os.tmpdir(), 'oficina-cli');
fs.mkdirSync(CLI_CWD, { recursive: true });

const geminiCooldown = new Map();
let activeGeminiModel = 'gemini-2.5-flash';

// Voces diferenciadas (femeninas y masculinas) para cada uno de los 8 especialistas de la Oficina
const AGENT_VOICES = {
  director:     { gemini: 'Aoede',  mac: 'Paulina',                  gender: 'f' }, // Elena Varga
  coordinador:  { gemini: 'Orus',   mac: 'Reed (Español (México))',  gender: 'm' }, // Marcos Ibarra
  investigador: { gemini: 'Charon', mac: 'Eddy (Español (México))',  gender: 'm' }, // Dr. Íñigo Salas
  revisor:      { gemini: 'Kore',   mac: 'Mónica',                   gender: 'f' }, // Dra. Renata Cruz
  sintetizador: { gemini: 'Fenrir', mac: 'Reed (Español (México))',  gender: 'm' }, // Tomás Weil
  redactor:     { gemini: 'Leda',   mac: 'Paulina',                  gender: 'f' }, // Lucía Ferrer
  maquetador:   { gemini: 'Puck',   mac: 'Eddy (Español (México))',  gender: 'm' }, // Dante Rojas
  presentador:  { gemini: 'Zephyr', mac: 'Shelley (Español (México))', gender: 'f' }, // Camila Duarte
};

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Cancelado por el usuario'));
    const t = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => { clearTimeout(t); reject(new Error('Cancelado por el usuario')); };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

let cliOk = null;
function cliAvailable() {
  if (cliOk !== null) return cliOk;
  try {
    const r = spawnSync('claude', ['--version'], { encoding: 'utf8', timeout: 6000 });
    cliOk = r.status === 0;
  } catch {
    cliOk = false;
  }
  return cliOk;
}

function engine() {
  if (process.env.OFICINA_ENGINE) return process.env.OFICINA_ENGINE;
  if (googleAuth.hasSyncConnection()) return 'gemini';
  if (process.env.OFICINA_IGNORE_BUNDLED_ENV !== '1' && process.env.ANTHROPIC_API_KEY) return 'api';
  if (process.env.OFICINA_DESKTOP_APP !== '1' && cliAvailable()) return 'cli';
  return 'demo';
}

function engineInfo() {
  const e = engine();
  const g = googleAuth.publicStatus();
  if (e === 'gemini') {
    return {
      engine: 'gemini',
      model: g.activeModel || activeGeminiModel,
      google: g,
    };
  }
  if (e === 'api') return { engine: 'api', model: MODEL_API, google: g };
  if (e === 'cli') return { engine: 'cli', model: MODEL_CLI || 'Claude Code CLI', google: g };
  return { engine: 'demo', model: 'demo', google: g };
}

function buildModelCandidates(auth) {
  const list = [
    auth.preferredModel,
    ...(auth.availableModels || []),
    ...DEFAULT_GEMINI_FALLBACKS,
  ].filter(Boolean);
  const unique = [...new Set(list)];
  const now = Date.now();
  const ready = unique.filter((m) => (geminiCooldown.get(m) || 0) <= now);
  return ready.length ? ready : unique;
}

function extractGeminiError(raw, status) {
  try {
    const j = JSON.parse(raw);
    if (j?.error?.message) return `Gemini (${status}): ${j.error.message}`;
  } catch {}
  return `Gemini (${status}): ${String(raw || '').slice(0, 360)}`;
}

// Streaming multimodal estándar en generativelanguage.googleapis.com/v1beta
async function viaGemini({ system, messages, inlineParts = [], onDelta, signal, maxTokens = 8192 }) {
  const auth = await googleAuth.getGeminiAuth();
  if (!auth.ok) {
    throw new Error('Conecta tu cuenta de Google en el botón superior «Conectar Google» para usar los modelos Gemini.');
  }

  const contents = messages.map((m, idx) => {
    const isLastUser = idx === messages.length - 1 && m.role !== 'assistant';
    const parts = [];
    if (isLastUser && Array.isArray(inlineParts) && inlineParts.length) {
      for (const p of inlineParts) {
        if (p && p.mimeType && p.data) {
          parts.push({ inlineData: { mimeType: p.mimeType, data: p.data } });
        }
      }
    }
    parts.push({ text: String(m.content || 'Analiza los archivos adjuntos.') });
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  const models = buildModelCandidates(auth);
  let lastErr = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
        res = await fetch(url, {
          method: 'POST',
          signal,
          headers: {
            'content-type': 'application/json',
            ...auth.headers,
          },
          body: JSON.stringify({
            systemInstruction: system ? { parts: [{ text: system }] } : undefined,
            contents,
            generationConfig: {
              maxOutputTokens: maxTokens,
              temperature: 0.4,
            },
          }),
        });
      } catch (e) {
        if (signal?.aborted) throw new Error('Cancelado por el usuario');
        lastErr = e;
        if (attempt < 1) { await sleep(1200, signal); continue; }
        break;
      }

      if (!res.ok) {
        const raw = await res.text().catch(() => '');
        const msg = extractGeminiError(raw, res.status);
        lastErr = new Error(msg);

        // Modelo no disponible o sin cuota en el tier de esta cuenta → pasar al siguiente modelo
        if (res.status === 404 || (res.status === 429 && /limit:\s*0\b/i.test(raw)) || res.status === 400 && /not found|not supported/i.test(raw)) {
          geminiCooldown.set(model, Date.now() + 30 * 60 * 1000);
          break;
        }
        if (res.status === 503 || res.status === 429) {
          geminiCooldown.set(model, Date.now() + 60 * 1000);
          if (attempt < 1) { await sleep(2000, signal); continue; }
          break;
        }
        throw lastErr;
      }

      activeGeminiModel = model;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', full = '';

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).replace(/\r$/, '').trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const ev = JSON.parse(payload);
            const parts = ev?.candidates?.[0]?.content?.parts || [];
            for (const part of parts) {
              if (typeof part.text === 'string' && part.text) {
                full += part.text;
                onDelta && onDelta(part.text);
              }
            }
          } catch {}
        }
      }

      if (full) return full;
      lastErr = new Error(`El modelo ${model} devolvió una respuesta vacía.`);
    }
  }

  throw lastErr || new Error('No se pudo obtener respuesta de Google Gemini. Revisa tu conexión de cuenta Google.');
}

// ── Transcripción de Voz Multimodal (Micrófono → Texto médico preciso) ──
async function transcribeAudio({ buffer, mimeType = 'audio/webm' }) {
  if (!buffer || buffer.length < 200) {
    throw new Error('El audio grabado es demasiado corto. Habla un momento más cerca del micrófono.');
  }
  const auth = await googleAuth.getGeminiAuth();
  if (!auth.ok) {
    throw new Error('Conecta primero tu cuenta de Google para usar transcripción de voz con IA.');
  }

  const cleanMime = String(mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const b64 = buffer.toString('base64');
  const sttModels = buildModelCandidates(auth);
  let lastErr = null;

  for (const model of sttModels.slice(0, 4)) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...auth.headers },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [
              { inlineData: { mimeType: cleanMime, data: b64 } },
              {
                text: 'Transcribe exactamente lo que dice la persona en este audio (español o términos médicos/oftalmológicos en inglés como glaucoma, catarata, trabeculoplastia SLT, facoemulsificación, MIGS, GATT, OCT, OCTA, anti-VEGF, PubMed, PMID). Devuelve ÚNICAMENTE las palabras habladas, con puntuación natural, sin comillas ni explicaciones. Si solo hay silencio o ruido, devuelve cadena vacía.',
              },
            ],
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
        }),
      });
      if (!res.ok) {
        lastErr = new Error(extractGeminiError(await res.text().catch(() => ''), res.status));
        continue;
      }
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('No fue posible transcribir el audio.');
}

// Convierte PCM 16-bit mono (audio/L16;rate=24000) devuelto por Gemini TTS en WAV estándar reproducible
function pcm16ToWav(pcmBuffer, sampleRate = 24000) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function cleanTextForSpeech(raw) {
  return String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[PMID:\s*\d+\]/gi, '')
    .replace(/\[DOC:\s*\d+\]/gi, '')
    .replace(/[*_`#>|]/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 750);
}

// ── Síntesis de Voz por Especialista (Gemini Neural TTS + Fallback nativo macOS /usr/bin/say) ──
async function synthesizeSpeech({ text, agentId = 'director' }) {
  const clean = cleanTextForSpeech(text);
  if (!clean) throw new Error('Texto vacío para voz');
  const voiceSpec = AGENT_VOICES[agentId] || AGENT_VOICES.director;

  // 1) Intentar Gemini Neural TTS si la cuenta Google está conectada
  try {
    const auth = await googleAuth.getGeminiAuth();
    if (auth.ok) {
      const ttsModels = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
      for (const ttsModel of ttsModels) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${ttsModel}:generateContent`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...auth.headers },
            signal: AbortSignal.timeout(12000),
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: clean }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voiceSpec.gemini },
                  },
                },
              },
            }),
          }
        );
        if (!res.ok) continue;
        const data = await res.json();
        const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inline?.data) {
          const rawBuf = Buffer.from(inline.data, 'base64');
          const mime = String(inline.mimeType || 'audio/L16;rate=24000');
          if (/L16|pcm/i.test(mime)) {
            const rateMatch = mime.match(/rate=(\d+)/i);
            const rate = rateMatch ? Number(rateMatch[1]) : 24000;
            return { mimeType: 'audio/wav', buffer: pcm16ToWav(rawBuf, rate) };
          }
          return { mimeType: mime, buffer: rawBuf };
        }
      }
    }
  } catch {}

  // 2) Fallback nativo instantáneo de macOS (/usr/bin/say en formato M4A AAC)
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/say')) {
    const outFile = path.join(TMP_VOICE_DIR, `tts_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.m4a`);
    try {
      let r = spawnSync('/usr/bin/say', ['-v', voiceSpec.mac, '-r', '188', '-o', outFile, '--data-format=aac', clean], { timeout: 12000 });
      if (r.status !== 0) {
        r = spawnSync('/usr/bin/say', ['-o', outFile, '--data-format=aac', clean], { timeout: 12000 });
      }
      if (r.status === 0 && fs.existsSync(outFile)) {
        const buf = fs.readFileSync(outFile);
        fs.rmSync(outFile, { force: true });
        return { mimeType: 'audio/mp4', buffer: buf };
      }
    } catch {
      try { fs.rmSync(outFile, { force: true }); } catch {}
    }
  }

  return null;
}

function flatten(messages) {
  if (messages.length === 1) return messages[0].content;
  const prev = messages.slice(0, -1).map((m) => `${m.role === 'user' ? 'Usuario' : 'Tú'}: ${m.content}`).join('\n\n');
  const last = messages[messages.length - 1].content;
  return `<conversacion_previa>\n${prev}\n</conversacion_previa>\n\nMensaje actual del usuario (responde a este):\n${last}`;
}

function viaCli({ system, messages, onDelta, signal }) {
  return new Promise((resolve, reject) => {
    const args = [
      '-p', '--tools', '',
      '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
      '--disable-slash-commands', '--setting-sources', '',
      '--no-session-persistence',
      '--system-prompt', system,
      '--output-format', 'stream-json', '--include-partial-messages', '--verbose',
    ];
    if (MODEL_CLI) args.push('--model', MODEL_CLI);
    const child = spawn('claude', args, { cwd: CLI_CWD, env: process.env });
    let buf = '', full = '', errBuf = '', finalResult = null;
    const onAbort = () => child.kill('SIGTERM');
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    child.stdout.on('data', (d) => {
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line) continue;
        try {
          const ev = JSON.parse(line);
          if (ev.type === 'stream_event' && ev.event?.type === 'content_block_delta' && ev.event.delta?.type === 'text_delta') {
            full += ev.event.delta.text;
            onDelta && onDelta(ev.event.delta.text);
          } else if (ev.type === 'result') {
            finalResult = ev;
          }
        } catch {}
      }
    });
    child.stderr.on('data', (d) => (errBuf += d.toString('utf8')));
    child.on('error', reject);
    child.on('close', (code) => {
      if (signal) signal.removeEventListener('abort', onAbort);
      if (finalResult?.is_error) return reject(new Error(finalResult.result || errBuf.slice(0, 400) || 'Error CLI Claude'));
      if (!full && finalResult && typeof finalResult.result === 'string') {
        full = finalResult.result;
        onDelta && onDelta(full);
      }
      if (code !== 0 && !full) return reject(new Error(`CLI Claude terminó con código ${code}. ${errBuf.slice(0, 400)}`));
      if (!full) return reject(new Error('CLI Claude devolvió respuesta vacía'));
      resolve(full);
    });
    child.stdin.write(flatten(messages));
    child.stdin.end();
  });
}

async function viaApi({ system, messages, onDelta, signal, maxTokens = 8000 }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL_API, max_tokens: maxTokens, stream: true, system, messages }),
  });
  if (!res.ok) throw new Error(`API Anthropic ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '', full = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      try {
        const ev = JSON.parse(line.slice(5));
        if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
          full += ev.delta.text;
          onDelta && onDelta(ev.delta.text);
        }
      } catch {}
    }
  }
  return full;
}

async function viaDemo({ messages, onDelta }) {
  const last = messages[messages.length - 1].content.slice(0, 160).replace(/\s+/g, ' ');
  const text =
    `**[SIN CUENTA CONECTADA]** Haz clic en **«Conectar con Google»** arriba a la derecha para activar los modelos Gemini con tu cuenta de Google.\n\n` +
    `Recibí tu mensaje: "${last}…"`;
  for (const w of text.split(/(\s+)/)) {
    onDelta && onDelta(w);
    await new Promise((r) => setTimeout(r, 12));
  }
  return text;
}

async function complete(opts) {
  const e = engine();
  if (e === 'gemini') return viaGemini(opts);
  if (e === 'api') return viaApi(opts);
  if (e === 'cli') return viaCli(opts);
  return viaDemo(opts);
}

module.exports = {
  complete,
  engine,
  engineInfo,
  transcribeAudio,
  synthesizeSpeech,
};
