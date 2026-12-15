/* ==========================================================================
   Módulo de Cuenta de Google (OAuth 2.0 + Google AI Studio + Keychain),
   Archivos Adjuntos Multimodales en el Chat y Comunicación Bidireccional por Voz
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtSize = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB');

  // ───────────────────────── 1. CONEXIÓN CON CUENTA DE GOOGLE ─────────────────────────
  const gModal = $('#google-modal');
  const gBtn = $('#google-btn');
  const gBtnLabel = $('#google-btn-label');
  let promptShownOnce = false;

  function openGoogleModal() {
    refreshGoogleStatus().catch(() => {});
    gModal.hidden = false;
  }
  function closeGoogleModal() {
    gModal.hidden = true;
  }

  function showGmMsg(el, kind, text) {
    if (!el) return;
    el.hidden = false;
    el.className = 'gm-msg ' + kind;
    el.textContent = text;
  }

  function syncAuthBadge(engineInfo) {
    const g = engineInfo?.google;
    if (!gBtn || !gBtnLabel) return;
    if (g && g.connected) {
      gBtn.classList.add('connected');
      gBtn.classList.remove('needs-connect');
      gBtnLabel.textContent = g.email ? g.email : (g.method === 'google_oauth' ? 'Google OAuth activo' : 'Google Gemini activo');
    } else {
      gBtn.classList.remove('connected');
      gBtn.classList.add('needs-connect');
      gBtnLabel.textContent = 'Conectar Google';
    }
  }

  async function refreshGoogleStatus() {
    const r = await fetch('/api/auth/google/status');
    if (!r.ok) return;
    const { google, engine } = await r.json();
    if (window.OficinaCore) window.OficinaCore.updateEngineUI(engine);
    else syncAuthBadge(engine);

    const connBox = $('#gm-connected-box');
    if (google.connected) {
      connBox.hidden = false;
      const methodLabel = google.method === 'google_oauth'
        ? 'OAuth 2.0 Directo · Llavero de macOS'
        : google.method === 'google_ai_studio'
          ? 'Google AI Studio · Llavero de macOS'
          : 'Configuración local activa';
      $('#gm-conn-name').textContent = google.email
        ? `Conectado como ${google.email}`
        : `Cuenta de Google conectada (${google.name || 'Gemini'})`;
      $('#gm-conn-sub').textContent = `${methodLabel} · ${google.availableModels?.length || 1} modelos habilitados`;

      const sel = $('#gm-model-select');
      sel.innerHTML = (google.availableModels || ['gemini-2.5-flash']).map((m) =>
        `<option value="${esc(m)}" ${m === google.activeModel ? 'selected' : ''}>${esc(m)}</option>`
      ).join('');
    } else {
      connBox.hidden = true;
    }

    if (google.oauthClientId && !$('#gm-client-id').value) {
      $('#gm-client-id').value = google.oauthClientId;
    }
    if (google.gcpProjectId && !$('#gm-project-id').value) {
      $('#gm-project-id').value = google.gcpProjectId;
    }
  }

  gBtn?.addEventListener('click', openGoogleModal);
  $('#gm-close')?.addEventListener('click', closeGoogleModal);
  $('#gm-skip')?.addEventListener('click', closeGoogleModal);
  gModal?.addEventListener('click', (e) => { if (e.target === gModal) closeGoogleModal(); });

  $$('.gm-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.gm-tab').forEach((b) => b.classList.toggle('on', b === btn));
      $$('.gm-pane').forEach((p) => p.classList.toggle('on', p.id === 'gtab-' + btn.dataset.gtab));
    });
  });

  $('#gm-toggle-vis')?.addEventListener('click', () => {
    const inp = $('#gm-apikey');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('#gm-toggle-vis').textContent = show ? 'Ocultar' : 'Mostrar';
  });

  $('#gm-key-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('#gm-submit-key');
    const msg = $('#gm-msg');
    const apiKey = $('#gm-apikey').value.trim();
    const email = $('#gm-email').value.trim();
    if (!apiKey) return $('#gm-apikey').focus();

    btn.disabled = true;
    btn.textContent = 'Verificando con Google…';
    msg.hidden = true;
    try {
      const r = await fetch('/api/auth/google/key', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ apiKey, email }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      $('#gm-apikey').value = '';
      showGmMsg(msg, 'ok', `✓ Cuenta conectada. Modelo activo: ${j.google.activeModel}`);
      await refreshGoogleStatus();
      setTimeout(closeGoogleModal, 900);
    } catch (err) {
      showGmMsg(msg, 'err', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Verificar y conectar cuenta';
    }
  });

  $('#gm-oauth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#gm-oauth-msg');
    const btn = $('#gm-start-oauth');
    btn.disabled = true;
    msg.hidden = true;
    try {
      const r = await fetch('/api/auth/google/oauth/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          clientId: $('#gm-client-id').value.trim(),
          clientSecret: $('#gm-client-secret').value.trim(),
          projectId: $('#gm-project-id').value.trim(),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      showGmMsg(msg, 'ok', 'Se abrió el inicio de sesión de Google en tu navegador. Completa la autorización allí…');
      window.open(j.url, '_blank', 'noopener');
    } catch (err) {
      showGmMsg(msg, 'err', err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('#gm-model-select')?.addEventListener('change', async (e) => {
    const r = await fetch('/api/auth/google/model', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: e.target.value }),
    });
    if (r.ok) {
      const j = await r.json();
      if (window.OficinaCore) window.OficinaCore.updateEngineUI(j.engine);
    }
  });

  $('#gm-disconnect')?.addEventListener('click', async () => {
    if (!confirm('¿Desconectar tu cuenta de Google de esta Mac? Se eliminará la credencial guardada en el Llavero.')) return;
    await fetch('/api/auth/google', { method: 'DELETE' });
    await refreshGoogleStatus();
  });

  // ───────────────────────── 2. ARCHIVOS ADJUNTOS EN EL CHAT ─────────────────────────
  const pendingAttachments = [];
  const attBar = $('#chat-att-bar');
  const attList = $('#chat-att-list');
  const attInput = $('#chat-files-input');
  const attToLib = $('#chat-att-to-lib');
  const chatPane = $('#tab-chat');
  let uploadingCount = 0;

  function setVoiceStatus(state, text) {
    const dot = $('#vt-dot');
    const lbl = $('#vt-status');
    if (dot) dot.className = 'vt-dot' + (state ? ' ' + state : '');
    if (lbl) lbl.textContent = text;
  }

  function renderAttachmentsTray() {
    if (!attBar || !attList) return;
    if (!pendingAttachments.length && !uploadingCount) {
      attBar.hidden = true;
      attList.innerHTML = '';
      return;
    }
    attBar.hidden = false;
    let html = pendingAttachments.map((a) => {
      const thumb = a.kind === 'image'
        ? `<img src="${a.url}" alt="${esc(a.name)}">`
        : `<span class="att-ext">${esc((a.ext || 'DOC').slice(0, 4).toUpperCase())}</span>`;
      return `<div class="att-pill" data-id="${esc(a.id)}" title="${esc(a.name)} (${fmtSize(a.size)})">
        ${thumb}
        <span class="att-name">${esc(a.name)}</span>
        <button type="button" class="att-rm" data-rm="${esc(a.id)}" aria-label="Quitar adjunto">✕</button>
      </div>`;
    }).join('');
    if (uploadingCount > 0) {
      html += `<div class="att-pill"><span class="att-ext">…</span><span class="att-name">Subiendo (${uploadingCount})…</span></div>`;
    }
    attList.innerHTML = html;
  }

  async function uploadChatFiles(fileList) {
    const files = [...(fileList || [])].filter((f) => f && f.size > 0).slice(0, 8);
    if (!files.length) return;
    uploadingCount += files.length;
    renderAttachmentsTray();
    setVoiceStatus('busy', `Adjuntando ${files.length} archivo${files.length === 1 ? '' : 's'}…`);

    let addedToLib = false;
    for (const file of files) {
      try {
        const libFlag = attToLib && attToLib.checked ? '1' : '0';
        const q = new URLSearchParams({
          name: file.name || 'adjunto',
          mime: file.type || 'application/octet-stream',
          library: libFlag,
        });
        const r = await fetch(`/api/chat/upload?${q.toString()}`, {
          method: 'POST',
          headers: { 'content-type': file.type || 'application/octet-stream' },
          body: file,
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
        pendingAttachments.push(j.attachment);
        if (libFlag === '1') addedToLib = true;
      } catch (err) {
        alert(`No se pudo adjuntar «${file.name}»: ${err.message}`);
      } finally {
        uploadingCount = Math.max(0, uploadingCount - 1);
        renderAttachmentsTray();
      }
    }
    if (addedToLib && window.OficinaCore?.refreshLibrary) {
      window.OficinaCore.refreshLibrary();
    }
    setVoiceStatus('', `${pendingAttachments.length} adjunto${pendingAttachments.length === 1 ? '' : 's'} listo${pendingAttachments.length === 1 ? '' : 's'} para enviar`);
    $('#input')?.focus();
  }

  $('#btn-attach')?.addEventListener('click', () => attInput?.click());
  attInput?.addEventListener('change', () => {
    uploadChatFiles(attInput.files);
    attInput.value = '';
  });

  attList?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rm]');
    if (!btn) return;
    const idx = pendingAttachments.findIndex((x) => x.id === btn.dataset.rm);
    if (idx >= 0) pendingAttachments.splice(idx, 1);
    renderAttachmentsTray();
  });

  $('#chat-att-clear')?.addEventListener('click', () => {
    pendingAttachments.length = 0;
    renderAttachmentsTray();
    setVoiceStatus('', 'Voz y adjuntos listos');
  });

  // Drag & drop directo sobre el panel de Chat
  if (chatPane) {
    const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
    chatPane.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      chatPane.classList.add('chat-drop-over');
    });
    chatPane.addEventListener('dragleave', (e) => {
      if (!chatPane.contains(e.relatedTarget)) chatPane.classList.remove('chat-drop-over');
    });
    chatPane.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      chatPane.classList.remove('chat-drop-over');
      uploadChatFiles(e.dataTransfer.files);
    });
  }

  // Pegar imágenes o archivos desde el portapapeles (Cmd+V) en la caja del chat
  $('#input')?.addEventListener('paste', (e) => {
    const items = [...(e.clipboardData?.items || [])];
    const files = items
      .filter((it) => it.kind === 'file')
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (files.length) {
      e.preventDefault();
      uploadChatFiles(files);
    }
  });

  // ───────────────────────── 3. COMUNICACIÓN BIDIRECCIONAL POR VOZ ─────────────────────────
  const btnMic = $('#btn-mic');
  const recBar = $('#voice-rec-bar');
  const recTime = $('#voice-rec-time');
  const recInterim = $('#voice-interim');
  const meterBars = $$('#voice-meter span');
  const btnTts = $('#vt-tts-toggle');
  const btnCont = $('#vt-cont-toggle');
  const btnStop = $('#vt-stop-btn');

  let ttsEnabled = localStorage.getItem('oficina_tts') === '1';
  let continuousMode = false;
  let isRecording = false;
  let isSpeaking = false;
  let mediaRecorder = null;
  let micStream = null;
  let audioChunks = [];
  let audioCtx = null;
  let analyser = null;
  let meterRaf = 0;
  let recTimer = 0;
  let recStartTs = 0;
  let browserRec = null;
  let browserTranscript = '';
  let cancelRequested = false;
  let currentAudio = null;
  let currentAudioUrl = null;
  let ttsAbort = null;

  function syncVoiceButtons() {
    if (btnTts) {
      btnTts.classList.toggle('on', ttsEnabled);
      btnTts.setAttribute('aria-pressed', String(ttsEnabled));
      const lbl = $('#vt-tts-label');
      if (lbl) lbl.textContent = ttsEnabled ? 'Voz ON' : 'Voz OFF';
      else btnTts.textContent = ttsEnabled ? 'Voz ON' : 'Voz OFF';
    }
    if (btnCont) {
      btnCont.classList.toggle('on', continuousMode);
      btnCont.setAttribute('aria-pressed', String(continuousMode));
    }
  }
  syncVoiceButtons();

  // Auto-ajuste de altura del campo de texto del chat
  const chatInputEl = $('#input');
  function resizeChatInput() {
    if (!chatInputEl) return;
    chatInputEl.style.height = 'auto';
    chatInputEl.style.height = Math.min(chatInputEl.scrollHeight, 108) + 'px';
  }
  chatInputEl?.addEventListener('input', resizeChatInput);

  btnTts?.addEventListener('click', () => {
    ttsEnabled = !ttsEnabled;
    localStorage.setItem('oficina_tts', ttsEnabled ? '1' : '0');
    if (!ttsEnabled) stopSpeaking();
    syncVoiceButtons();
  });

  btnCont?.addEventListener('click', () => {
    continuousMode = !continuousMode;
    if (continuousMode && !ttsEnabled) {
      ttsEnabled = true;
      localStorage.setItem('oficina_tts', '1');
    }
    syncVoiceButtons();
  });

  btnStop?.addEventListener('click', stopSpeaking);

  function pickRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c)) return c;
    }
    return '';
  }

  function startWaveform(stream) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!isRecording || !analyser) return;
        analyser.getByteFrequencyData(data);
        meterBars.forEach((bar, i) => {
          const v = data[i + 1] || 0;
          bar.style.height = `${Math.max(4, Math.min(20, Math.round((v / 255) * 20)))}px`;
        });
        meterRaf = requestAnimationFrame(loop);
      };
      loop();
    } catch {}
  }

  function cleanupMicResources() {
    isRecording = false;
    btnMic?.classList.remove('recording');
    const micLbl = $('#btn-mic-label');
    if (micLbl) micLbl.textContent = 'Dictar';
    if (recBar) recBar.hidden = true;
    if (recTimer) { clearInterval(recTimer); recTimer = 0; }
    if (meterRaf) { cancelAnimationFrame(meterRaf); meterRaf = 0; }
    meterBars.forEach((b) => { b.style.height = '4px'; });
    if (browserRec) {
      try { browserRec.onend = null; browserRec.stop(); } catch {}
      browserRec = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      analyser = null;
    }
  }

  async function startRecording() {
    if (isRecording) {
      finishRecording();
      return;
    }
    stopSpeaking();
    cancelRequested = false;
    browserTranscript = '';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('El acceso a micrófono no está disponible en este contexto.');
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setVoiceStatus('', 'Permiso de micrófono denegado');
      alert('Permite el acceso al micrófono en macOS para hablar con los especialistas de la Oficina.');
      return;
    }

    isRecording = true;
    audioChunks = [];
    btnMic?.classList.add('recording');
    const micLbl = $('#btn-mic-label');
    if (micLbl) micLbl.textContent = 'Detener';
    if (recBar) recBar.hidden = false;
    if (recInterim) recInterim.textContent = 'Escuchando… habla con naturalidad';
    if (recTime) recTime.textContent = '00:00';
    setVoiceStatus('listening', 'Grabando tu voz…');
    startWaveform(micStream);

    recStartTs = Date.now();
    recTimer = setInterval(() => {
      const sec = Math.floor((Date.now() - recStartTs) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      if (recTime) recTime.textContent = `${mm}:${ss}`;
    }, 500);

    // Vista previa opcional en navegadores con Web Speech API (Chrome/Safari)
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        browserRec = new SpeechRec();
        browserRec.lang = 'es-VE';
        browserRec.interimResults = true;
        browserRec.continuous = true;
        browserRec.onresult = (ev) => {
          let txt = '';
          for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + ' ';
          browserTranscript = txt.trim();
          if (browserTranscript && recInterim) recInterim.textContent = browserTranscript.slice(-90);
        };
        browserRec.start();
      } catch { browserRec = null; }
    }

    const mime = pickRecorderMime();
    mediaRecorder = mime ? new MediaRecorder(micStream, { mimeType: mime }) : new MediaRecorder(micStream);
    mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) audioChunks.push(ev.data); };
    mediaRecorder.onstop = async () => {
      const recordedMime = mediaRecorder?.mimeType || mime || 'audio/webm';
      const fallbackHeard = browserTranscript;
      cleanupMicResources();
      if (cancelRequested) {
        setVoiceStatus('', 'Dictado cancelado');
        return;
      }

      const blob = new Blob(audioChunks, { type: recordedMime });
      if (blob.size < 250 && !fallbackHeard) {
        setVoiceStatus('', 'No se detectó voz');
        return;
      }

      setVoiceStatus('busy', 'Transcribiendo audio médico con IA…');
      let finalText = '';
      try {
        const r = await fetch(`/api/voice/transcribe?mime=${encodeURIComponent(recordedMime)}`, {
          method: 'POST',
          headers: { 'content-type': recordedMime },
          body: blob,
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.text) finalText = j.text.trim();
        else if (fallbackHeard) finalText = fallbackHeard;
        else throw new Error(j.error || 'No se pudo transcribir el audio');
      } catch (err) {
        if (fallbackHeard) finalText = fallbackHeard;
        else {
          setVoiceStatus('', 'Error de transcripción');
          alert(err.message);
          return;
        }
      }

      if (!finalText) {
        setVoiceStatus('', 'No se detectaron palabras');
        return;
      }

      // Al hablar por micrófono, activamos automáticamente la respuesta hablada si estaba apagada
      if (!ttsEnabled) {
        ttsEnabled = true;
        localStorage.setItem('oficina_tts', '1');
        syncVoiceButtons();
      }

      const inp = $('#input');
      const existing = inp ? inp.value.trim() : '';
      if (existing) {
        inp.value = existing + ' ' + finalText;
        inp.focus();
        setVoiceStatus('', 'Texto dictado añadido al mensaje');
      } else if (window.OficinaCore?.sendChat) {
        setVoiceStatus('busy', 'Enviando mensaje por voz…');
        window.OficinaCore.sendChat(finalText);
      }
    };

    mediaRecorder.start(250);
  }

  function finishRecording() {
    if (!isRecording || !mediaRecorder) return;
    cancelRequested = false;
    try { mediaRecorder.stop(); } catch { cleanupMicResources(); }
  }

  function cancelRecording() {
    if (!isRecording) return;
    cancelRequested = true;
    try { if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop(); else cleanupMicResources(); }
    catch { cleanupMicResources(); }
  }

  btnMic?.addEventListener('click', startRecording);
  $('#voice-finish-btn')?.addEventListener('click', finishRecording);
  $('#voice-cancel-btn')?.addEventListener('click', cancelRecording);

  // ── Síntesis de Voz (TTS Neural por Especialista + Fallback nativo) ──
  function stopSpeaking() {
    if (ttsAbort) { try { ttsAbort.abort(); } catch {} ttsAbort = null; }
    if (currentAudio) { try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {} currentAudio = null; }
    if (currentAudioUrl) { URL.revokeObjectURL(currentAudioUrl); currentAudioUrl = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    isSpeaking = false;
    if (btnStop) btnStop.hidden = true;
    setVoiceStatus('', 'Voz y adjuntos listos');
  }

  function resumeContinuousIfNeeded() {
    if (continuousMode && !isRecording && !isSpeaking) {
      setTimeout(() => {
        if (continuousMode && !isRecording && !isSpeaking && !window.OficinaCore?.S?.streaming) {
          startRecording();
        }
      }, 900);
    }
  }

  function speakBrowserFallback(text) {
    if (!window.speechSynthesis) {
      stopSpeaking();
      resumeContinuousIfNeeded();
      return;
    }
    window.speechSynthesis.cancel();
    const clean = String(text || '').replace(/[*_`#]|\[PMID:\d+\]|\[DOC:\d+\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 700);
    const utt = new SpeechSynthesisUtterance(clean);
    utt.lang = 'es-MX';
    utt.rate = 1.02;
    utt.onstart = () => {
      isSpeaking = true;
      if (btnStop) btnStop.hidden = false;
      setVoiceStatus('speaking', 'Especialista hablando…');
    };
    const done = () => {
      stopSpeaking();
      resumeContinuousIfNeeded();
    };
    utt.onend = done;
    utt.onerror = done;
    window.speechSynthesis.speak(utt);
  }

  async function speakText(text, agentId) {
    stopSpeaking();
    const clean = String(text || '').trim();
    if (!clean) return;

    isSpeaking = true;
    if (btnStop) btnStop.hidden = false;
    const agentName = window.OficinaCore?.byId(agentId)?.name || 'Especialista';
    setVoiceStatus('speaking', `Preparando voz de ${agentName}…`);

    const ac = new AbortController();
    ttsAbort = ac;
    try {
      const r = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: clean, agent: agentId || window.OficinaCore?.S?.agent || 'director' }),
        signal: ac.signal,
      });
      if (!r.ok) throw new Error('tts_' + r.status);
      const blob = await r.blob();
      if (ac.signal.aborted) return;

      currentAudioUrl = URL.createObjectURL(blob);
      const audio = new Audio(currentAudioUrl);
      currentAudio = audio;
      audio.onplay = () => setVoiceStatus('speaking', `${agentName} hablando…`);
      audio.onended = () => {
        stopSpeaking();
        resumeContinuousIfNeeded();
      };
      audio.onerror = () => speakBrowserFallback(clean);
      await audio.play();
    } catch {
      if (ac.signal.aborted) return;
      speakBrowserFallback(clean);
    }
  }

  function onAssistantReply(fullText, agentId) {
    if (ttsEnabled) {
      speakText(fullText, agentId);
    } else {
      setVoiceStatus('', 'Voz y adjuntos listos');
    }
  }

  function onReady(engineInfo) {
    syncAuthBadge(engineInfo);
    if (!promptShownOnce && engineInfo?.google?.needsGooglePrompt) {
      promptShownOnce = true;
      openGoogleModal();
    }
  }

  window.OficinaFeatures = {
    onReady,
    syncAuthBadge,
    openGoogleModal,
    getPendingAttachments: () => [...pendingAttachments],
    consumePendingAttachments: () => {
      const out = pendingAttachments.splice(0, pendingAttachments.length);
      renderAttachmentsTray();
      return out;
    },
    speakText,
    stopSpeaking,
    onAssistantReply,
  };
})();
