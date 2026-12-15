/* Biblioteca de apoyo: adjuntar archivos o carpetas completas (botones o arrastrar y soltar),
   ver cuáles están activos para las investigaciones y borrarlos. Se inicializa con Library.init(ctx). */
(function (root) {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const size = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB');
  const ICON = { pdf: 'PDF', docx: 'DOC', doc: 'DOC', rtf: 'DOC', odt: 'DOC', txt: 'TXT', md: 'TXT', csv: 'CSV', xlsx: 'XLS', pptx: 'PPT', html: 'WEB', htm: 'WEB', json: 'JSON', png: 'IMG', jpg: 'IMG', jpeg: 'IMG', gif: 'IMG', webp: 'IMG' };
  const SKIP = /^(\.DS_Store|Thumbs\.db|desktop\.ini)$|^~\$|^\./;

  function init(ctx) {
    const { $, api, switchTab } = ctx;
    let state = { items: [], stats: { total: 0, usable: 0, active: 0, words: 0 } }, busy = false;

    const summary = () => {
      const s = state.stats, el = $('#libsummary');
      if (!el) return;
      el.innerHTML = s.active ? `Material de apoyo: <b>${s.active} documento${s.active === 1 ? '' : 's'}</b> activo${s.active === 1 ? '' : 's'} · ${s.words.toLocaleString()} palabras · <button type="button" id="libopen">gestionar</button>` : 'Material de apoyo: ninguno activo · <button type="button" id="libopen">añadir archivos</button>';
      $('#libopen').addEventListener('click', () => switchTab('library'));
    };

    function render() {
      const s = state.stats;
      $('#libstats').innerHTML = s.total ? `<b>${s.total}</b> documento${s.total === 1 ? '' : 's'} · <b>${s.active}</b> activo${s.active === 1 ? '' : 's'} · ${s.words.toLocaleString()} palabras en uso` : 'Todavía no hay documentos.';
      const sorted = [...state.items].sort((a, b) => (a.folder || '').localeCompare(b.folder || '') || a.name.localeCompare(b.name));
      let lastFolder = null, html = '';
      for (const it of sorted) {
        if ((it.folder || '') !== lastFolder) { lastFolder = it.folder || ''; if (lastFolder) html += `<div class="libfolder">📁 ${esc(lastFolder)}</div>`; }
        const ok = it.status === 'ok';
        html += `<div class="libitem ${ok ? '' : 'off'}" data-id="${it.id}">
          <input type="checkbox" ${it.enabled ? 'checked' : ''} ${ok ? '' : 'disabled'} data-act="tog" aria-label="Usar en las investigaciones">
          <span class="libext">${ICON[it.ext] || (it.ext || 'ARCH').slice(0, 4).toUpperCase()}</span>
          <div class="libinfo"><b title="${esc(it.name)}">${esc(it.name)}</b><small>${size(it.size)} · ${ok ? it.words.toLocaleString() + ' palabras · <span class="tag-doc">DOC:' + it.id + '</span>' : '<span class="warnline">' + esc(it.note || 'Sin texto') + '</span>'}</small></div>
          ${ok ? '<button class="mini" data-act="view">Ver</button>' : '<span></span>'}<button class="mini" data-act="del" aria-label="Quitar">✕</button>
        </div>`;
      }
      $('#liblist').innerHTML = html || '<p class="hint">Arrastra aquí tus PDF, Word, Excel, PowerPoint, textos o una carpeta entera.</p>';
      summary();
    }

    async function refresh() { const j = await api('/api/library'); state = { items: j.items, stats: j.stats }; render(); }

    async function upload(entries) {
      if (busy) return;
      entries = entries.filter((e) => !SKIP.test(e.file.name)).slice(0, 300);
      if (!entries.length) return;
      busy = true; switchTab('library');
      const bar = $('#libprogress'); let ok = 0; const errs = [];
      for (let i = 0; i < entries.length; i++) {
        const { file, path } = entries[i];
        bar.hidden = false; bar.textContent = `Subiendo ${i + 1} de ${entries.length}: ${file.name}…`;
        try {
          const r = await fetch(`/api/library/upload?name=${encodeURIComponent(file.name)}&path=${encodeURIComponent(path || file.name)}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
          ok++;
        } catch (e) { errs.push(`${file.name}: ${e.message}`); }
      }
      busy = false;
      bar.textContent = `Listo: ${ok} de ${entries.length} archivo${entries.length === 1 ? '' : 's'} añadido${ok === 1 ? '' : 's'}.${errs.length ? ' Con error: ' + errs.slice(0, 3).join(' · ') : ''}`;
      await refresh();
      setTimeout(() => { if (!busy) bar.hidden = true; }, 7000);
    }

    // Lee archivos y carpetas soltados (recorre las carpetas para conservar su estructura).
    async function fromDrop(dt) {
      const out = [];
      const entries = [...dt.items].map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean); // hay que leerlas antes de cualquier await
      const walk = async (entry, prefix) => {
        if (entry.isFile) { const file = await new Promise((ok, no) => entry.file(ok, no)); out.push({ file, path: prefix + entry.name }); }
        else if (entry.isDirectory) {
          const reader = entry.createReader(); let batch;
          do { batch = await new Promise((ok, no) => reader.readEntries(ok, no)); for (const e of batch) await walk(e, prefix + entry.name + '/'); } while (batch.length);
        }
      };
      if (entries.length) for (const e of entries) await walk(e, '');
      else for (const f of dt.files) out.push({ file: f, path: f.name });
      return out;
    }

    // ── eventos ──
    const pick = (inp) => inp.addEventListener('change', () => { upload([...inp.files].map((f) => ({ file: f, path: f.webkitRelativePath || f.name }))); inp.value = ''; });
    pick($('#lib-files')); pick($('#lib-folder'));
    $('#lib-btn-files').addEventListener('click', () => $('#lib-files').click());
    $('#lib-btn-folder').addEventListener('click', () => $('#lib-folder').click());
    const zone = $('#libdrop'), hasFiles = (e) => [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
    let depth = 0;
    window.addEventListener('dragenter', (e) => { if (hasFiles(e)) { depth++; document.body.classList.add('dragging'); } });
    window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) document.body.classList.remove('dragging'); });
    window.addEventListener('dragover', (e) => {
      if (e.target && e.target.closest && e.target.closest('#tab-chat')) return;
      if (hasFiles(e)) { e.preventDefault(); zone.classList.add('over'); }
    });
    window.addEventListener('drop', async (e) => {
      if (e.target && e.target.closest && e.target.closest('#tab-chat')) {
        depth = 0; document.body.classList.remove('dragging'); zone.classList.remove('over');
        return;
      }
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; document.body.classList.remove('dragging'); zone.classList.remove('over');
      upload(await fromDrop(e.dataTransfer));
    });
    window.addEventListener('dragend', () => { depth = 0; document.body.classList.remove('dragging'); zone.classList.remove('over'); });

    $('#liblist').addEventListener('click', async (e) => {
      const row = e.target.closest('.libitem'); if (!row) return;
      const id = Number(row.dataset.id), act = e.target.dataset.act, it = state.items.find((x) => x.id === id);
      if (act === 'del') {
        if (!confirm(`¿Quitar «${it.name}» de la biblioteca? Se borra el archivo guardado.`)) return;
        state = await api(`/api/library/${id}`, { method: 'DELETE' }); render();
      } else if (act === 'view') {
        const j = await api(`/api/library/${id}/text`);
        $('#m-title').textContent = it.name; $('#m-sub').textContent = `DOC:${id} · ${it.words.toLocaleString()} palabras${it.folder ? ' · ' + it.folder : ''}`;
        $('#m-btns').innerHTML = ''; $('#m-tabs').innerHTML = '';
        const body = $('#m-body'); body.className = 'mbody doc';
        body.innerHTML = `<p class="hint">Texto extraído (primeros 12 000 caracteres). Esto es lo que pueden leer los agentes.</p><pre style="white-space:pre-wrap">${esc(j.text)}</pre>`;
        $('#modal').hidden = false; body.scrollTop = 0;
      }
    });
    $('#liblist').addEventListener('change', async (e) => {
      if (e.target.dataset.act !== 'tog') return;
      const id = Number(e.target.closest('.libitem').dataset.id);
      state = await api(`/api/library/${id}`, { method: 'PATCH', body: { enabled: e.target.checked } }); render();
    });
    $('#lib-all-on').addEventListener('click', async () => { state = await api('/api/library', { method: 'PATCH', body: { enabled: true } }); render(); });
    $('#lib-all-off').addEventListener('click', async () => { state = await api('/api/library', { method: 'PATCH', body: { enabled: false } }); render(); });

    refresh().catch(() => {});
    return { refresh, isEnabled: () => state.stats.active > 0 };
  }

  root.Library = { init };
})(window);
