'use strict';
// Rutas centralizadas de datos mutables para soportar tanto ejecución local
// como aplicación nativa instalada en /Applications (~/Library/Application Support/OficinaInvestigacion).

const fs = require('fs');
const os = require('os');
const path = require('path');

const APP_ROOT = path.join(__dirname, '..');
const DEFAULT_DATA = path.join(APP_ROOT, 'data');
const DATA_DIR = process.env.OFICINA_DATA_DIR
  ? path.resolve(process.env.OFICINA_DATA_DIR)
  : DEFAULT_DATA;

const CHATS_DIR = path.join(DATA_DIR, 'chats');
const RUNS_DIR = path.join(DATA_DIR, 'runs');
const LIBRARY_DIR = path.join(DATA_DIR, 'library');
const CHAT_UPLOADS_DIR = path.join(DATA_DIR, 'chat_uploads');
const TMP_VOICE_DIR = path.join(os.tmpdir(), 'oficina-voice');

for (const d of [DATA_DIR, CHATS_DIR, RUNS_DIR, LIBRARY_DIR, CHAT_UPLOADS_DIR, TMP_VOICE_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

// Si la app nativa arranca por primera vez con un directorio de usuario nuevo,
// copia los casos de ejemplo incluidos en el paquete (sin sobrescribir nada existente).
function seedInitialDataIfNeeded() {
  if (DATA_DIR === DEFAULT_DATA) return;
  try {
    const srcRuns = path.join(DEFAULT_DATA, 'runs');
    if (fs.existsSync(srcRuns) && fs.readdirSync(RUNS_DIR).length === 0) {
      fs.cpSync(srcRuns, RUNS_DIR, { recursive: true, errorOnExist: false });
    }
  } catch { /* semilla opcional */ }
}
seedInitialDataIfNeeded();

module.exports = {
  APP_ROOT,
  DATA_DIR,
  CHATS_DIR,
  RUNS_DIR,
  LIBRARY_DIR,
  CHAT_UPLOADS_DIR,
  TMP_VOICE_DIR,
};
