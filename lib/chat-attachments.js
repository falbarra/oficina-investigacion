'use strict';
// Gestión de archivos adjuntos directos en el Chat de la Oficina:
//  - Imágenes clínicas / OCT / tablas / capturas (PNG, JPG, WEBP, GIF) → Visión multimodal nativa en Gemini
//  - PDFs científicos (digitales o escaneados) → Extracción de texto + PDF multimodal nativo en Gemini
//  - Documentos Word, Excel, PowerPoint, CSV, Markdown, BibTeX, RIS, JSON, TXT → Extracción limpia de texto
//  - Opción de indexar también en la Biblioteca general como [DOC:n]

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { CHAT_UPLOADS_DIR } = require('./paths');
const library = require('./library');

const MAX_ATTACHMENT_BYTES = 30 * 1024 * 1024; // 30 MB por archivo adjunto
const MAX_INLINE_PDF_BYTES = 18 * 1024 * 1024; // Límite cómodo para inlineData base64 en Gemini

const TEXT_EXT = new Set(['txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'xml', 'log', 'bib', 'ris', 'tex', 'yaml', 'yml', 'nbib']);
const TEXTUTIL_EXT = new Set(['docx', 'doc', 'rtf', 'odt', 'html', 'htm']);
const IMAGE_MIME_BY_EXT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

const hasTool = (name) => spawnSync('which', [name]).status === 0;
const decodeXml = (s) => s
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'")
  .replace(/&amp;/g, '&');

function runCmd(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 120 * 1024 * 1024, timeout: 60000 });
  return r.status === 0 ? r.stdout : null;
}

function extractZipXml(file, entry, tagRe) {
  const out = runCmd('unzip', ['-p', file, entry]);
  return out == null ? null : [...out.matchAll(tagRe)].map((m) => decodeXml(m[1])).join('\n');
}

function looksPlainText(buf) {
  const n = Math.min(buf.length, 4096);
  if (!n) return false;
  for (let i = 0; i < n; i++) if (buf[i] === 0) return false;
  return true;
}

function extractTextFromFile(filePath, ext, buf) {
  try {
    if (TEXT_EXT.has(ext)) return buf.toString('utf8');
    if (ext === 'pdf') {
      if (hasTool('pdftotext')) return runCmd('pdftotext', ['-layout', '-enc', 'UTF-8', filePath, '-']) || '';
      return '';
    }
    if (TEXTUTIL_EXT.has(ext)) return runCmd('textutil', ['-convert', 'txt', '-stdout', filePath]) || '';
    if (ext === 'xlsx') return extractZipXml(filePath, 'xl/sharedStrings.xml', /<t[^>]*>([\s\S]*?)<\/t>/g) || '';
    if (ext === 'pptx') return extractZipXml(filePath, 'ppt/slides/slide*.xml', /<a:t>([\s\S]*?)<\/a:t>/g) || '';
    if (IMAGE_MIME_BY_EXT[ext]) return '';
    if (looksPlainText(buf)) return buf.toString('utf8');
  } catch {}
  return '';
}

const metaPath = (id) => path.join(CHAT_UPLOADS_DIR, `${path.basename(id)}.meta.json`);

function saveAttachment({ name, mime = '', buffer, addToLibrary = false }) {
  if (!buffer || !buffer.length) throw new Error(`El archivo «${name}» está vacío.`);
  if (buffer.length > MAX_ATTACHMENT_BYTES) throw new Error(`«${name}» supera el máximo de 30 MB.`);

  const cleanName = path.basename(String(name || 'adjunto')).replace(/[\\/:*?"<>|\u0000]/g, '_').slice(0, 140) || 'adjunto';
  const ext = path.extname(cleanName).slice(1).toLowerCase();
  const id = `${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
  const storedFile = `${id}-${cleanName}`;
  const fullPath = path.join(CHAT_UPLOADS_DIR, storedFile);
  fs.writeFileSync(fullPath, buffer);

  const imgMime = IMAGE_MIME_BY_EXT[ext] || (/^image\/(png|jpeg|webp|gif)$/i.test(mime) ? mime.toLowerCase() : null);
  const isPdf = ext === 'pdf' || mime === 'application/pdf';
  const rawText = extractTextFromFile(fullPath, ext, buffer)
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  let multimodalMime = null;
  if (imgMime) multimodalMime = imgMime;
  else if (isPdf && buffer.length <= MAX_INLINE_PDF_BYTES) multimodalMime = 'application/pdf';

  let libraryDocId = null;
  if (addToLibrary) {
    try {
      const libItem = library.add({ name: cleanName, buffer });
      libraryDocId = libItem.id;
    } catch {}
  }

  const meta = {
    id,
    name: cleanName,
    ext: ext || (imgMime ? imgMime.split('/')[1] : 'bin'),
    mime: imgMime || (isPdf ? 'application/pdf' : (mime || 'application/octet-stream')),
    kind: imgMime ? 'image' : (isPdf ? 'pdf' : 'document'),
    size: buffer.length,
    storedFile,
    multimodalMime,
    hasExtractedText: rawText.length > 0,
    extractedChars: rawText.length,
    extractedText: rawText.slice(0, 80000),
    libraryDocId,
    createdAt: Date.now(),
    url: `/api/chat/file/${id}`,
  };

  fs.writeFileSync(metaPath(id), JSON.stringify(meta, null, 2));
  return toPublicMeta(meta);
}

function getMeta(id) {
  try {
    return JSON.parse(fs.readFileSync(metaPath(id), 'utf8'));
  } catch {
    return null;
  }
}

function getFileStreamInfo(id) {
  const m = getMeta(id);
  if (!m) return null;
  const fullPath = path.join(CHAT_UPLOADS_DIR, path.basename(m.storedFile));
  if (!fs.existsSync(fullPath)) return null;
  return { fullPath, mime: m.mime || 'application/octet-stream', name: m.name };
}

function toPublicMeta(m) {
  return {
    id: m.id,
    name: m.name,
    ext: m.ext,
    kind: m.kind,
    mime: m.mime,
    size: m.size,
    url: m.url || `/api/chat/file/${m.id}`,
    multimodal: !!m.multimodalMime,
    hasExtractedText: !!m.hasExtractedText,
    extractedChars: m.extractedChars || 0,
    libraryDocId: m.libraryDocId || null,
  };
}

// Prepara los bloques de contexto textual y partes multimodales (inlineData base64) para el modelo
function prepareForChat(attachmentIds = []) {
  const publicAttachments = [];
  const textBlocks = [];
  const inlineParts = [];

  for (const rawId of (attachmentIds || []).slice(0, 8)) {
    const m = getMeta(String(rawId || ''));
    if (!m) continue;
    publicAttachments.push(toPublicMeta(m));

    const fullPath = path.join(CHAT_UPLOADS_DIR, path.basename(m.storedFile));
    if (m.multimodalMime && fs.existsSync(fullPath)) {
      try {
        const b64 = fs.readFileSync(fullPath).toString('base64');
        inlineParts.push({
          mimeType: m.multimodalMime,
          data: b64,
          name: m.name,
        });
      } catch {}
    }

    if (m.extractedText) {
      const snippet = m.extractedText.slice(0, 35000);
      textBlocks.push(
        `[ADJUNTO EN CHAT: ${m.name}${m.libraryDocId ? ` · indexado también como DOC:${m.libraryDocId}` : ''}]\n<<<\n${snippet}\n>>>`
      );
    } else if (m.multimodalMime) {
      textBlocks.push(
        `[ADJUNTO MULTIMODAL EN CHAT: ${m.name} (${m.multimodalMime}) — adjuntado visualmente en este turno para tu inspección directa]`
      );
    } else {
      textBlocks.push(
        `[ADJUNTO EN CHAT: ${m.name} (${m.size} bytes) — formato binario sin texto directo extraíble]`
      );
    }
  }

  return {
    publicAttachments,
    inlineParts,
    textBlock: textBlocks.length
      ? `\n\n--- ARCHIVOS ADJUNTADOS POR EL USUARIO EN ESTE MENSAJE ---\n${textBlocks.join('\n\n')}\n--- FIN DE ARCHIVOS ADJUNTADOS ---`
      : '',
  };
}

module.exports = {
  MAX_ATTACHMENT_BYTES,
  saveAttachment,
  getMeta,
  getFileStreamInfo,
  prepareForChat,
};
