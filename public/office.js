/* Oficina 3D por departamentos (Three.js) — estilo maqueta limpia: plataformas blancas con zócalo naranja,
   muros negros con letreros, pasillos de madera, mobiliario y personas de bajo poli.
   6 departamentos: Dirección, Investigación, Redacción, Publicación (los 8 especialistas),
   más Recepción y café y la Sala de juntas. */
(function (root) {
  'use strict';
  // ── Marca: paleta del Dr. Jesús Salvatierra. Cambia aquí para re-teñir todo. ──
  const BRAND = { orange: '#FF7A1A', orangeSoft: '#FF8A1F', graphite: '#1E2A33', ink: '#1b1c1f', white: '#F2F0EC', wood: '#D9B88F', blue: '#2D6CDF', navy: '#16213A', blueSoft: '#CFDCF5', name: 'Dr. Jesús Salvatierra' };
  const W = 11, D = 8.5, G = 2.6, MARGIN = 2.4;
  const ROWZ = (D + G) / 2;
  const DEPTS = [
    { key: 'direccion', name: 'Dirección', cx: -(W + G), cz: -ROWZ, top: true, agents: ['director', 'coordinador'] },
    { key: 'investigacion', name: 'Investigación', cx: 0, cz: -ROWZ, top: true, agents: ['investigador', 'revisor'] },
    { key: 'redaccion', name: 'Redacción', cx: W + G, cz: -ROWZ, top: true, agents: ['sintetizador', 'redactor'] },
    { key: 'recepcion', name: 'Recepción y café', cx: -(W + G), cz: ROWZ, top: false, agents: [] },
    { key: 'juntas', name: 'Sala de juntas', cx: 0, cz: ROWZ, top: false, agents: [] },
    { key: 'publicacion', name: 'Publicación', cx: W + G, cz: ROWZ, top: false, agents: ['maquetador', 'presentador'] },
  ];
  const DEPT_OF = {}; DEPTS.forEach((d) => d.agents.forEach((a) => (DEPT_OF[a] = d)));
  const ORDER = ['director', 'coordinador', 'investigador', 'revisor', 'sintetizador', 'redactor', 'maquetador', 'presentador'];
  // posición local (respecto al centro del departamento), orientación y si está sentada
  const SEAT = {
    director: [-2.7, -1.75, 0, true], coordinador: [2.8, -1.65, 0, true],
    investigador: [-3.0, -1.65, 0, true], revisor: [3.0, -1.65, 0, true],
    sintetizador: [-2.9, -0.9, Math.PI / 2, true], redactor: [3.0, -1.65, 0, true],
    maquetador: [-2.3, -0.95, 0, false], presentador: [3.3, -2.7, 0, false],
  };
  const LOOK = {
    director: { hair: 'slick', hc: '#3b2418', skin: '#f0c9a4', coat: '#2b2f36' },
    coordinador: { hair: 'short', hc: '#6b4a2b', skin: '#e0ac82', glasses: true, coat: '#e9e6e1' },
    investigador: { hair: 'messy', hc: '#1d1d1d', skin: '#f4d3b6', glasses: true, coat: '#5a7592' },
    revisor: { hair: 'bun', hc: '#8b3a1e', skin: '#c68642', glasses: true, coat: '#ffffff' },
    sintetizador: { hair: 'bald', hc: '#8a8a8a', skin: '#e8b98f', beard: true, coat: '#FF7A1A' },
    redactor: { hair: 'long', hc: '#d9a84a', skin: '#f4d3b6', coat: '#e9e6e1' },
    maquetador: { hair: 'cap', hc: '#2c2c2c', skin: '#8d5524', beard: true, coat: '#5a7592' },
    presentador: { hair: 'curly', hc: '#2a1a12', skin: '#d9a273', glasses: true, coat: '#2b2f36' },
  };
  const CORR_X_ENTRY = -(W + G) - W / 2 - MARGIN + 0.4; // entrada (extremo izquierdo del pasillo)
  const gateOf = (d) => ({ x: d.cx, z: d.top ? d.cz + D / 2 : d.cz - D / 2 });
  const seatWorld = (id) => { const d = DEPT_OF[id], s = SEAT[id]; return { x: d.cx + s[0], z: d.cz + s[1] }; };
  function route(from, to) {
    const out = [];
    const leave = (id) => {
      const d = DEPT_OF[id], s = seatWorld(id), g = gateOf(d), dir = d.top ? -1 : 1, sx = s.x + (Math.sign(g.x - s.x) || 1) * 1.5;
      return [s, { x: sx, z: s.z }, { x: sx, z: g.z + dir * 0.9 }, { x: g.x, z: g.z + dir * 0.9 }, { x: g.x, z: 0 }];
    };
    if (from === 'entrada') out.push({ x: CORR_X_ENTRY, z: 0 }); else out.push(...leave(from));
    out.push(...leave(to).reverse());
    return out.filter((p, i) => i === 0 || Math.abs(p.x - out[i - 1].x) > 0.01 || Math.abs(p.z - out[i - 1].z) > 0.01);
  }

  async function build(el, agents, onSelect) {
    let T, RoundedBoxGeometry, OrbitControls, RoomEnvironment;
    try {
      T = await import('three');
      ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
      ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
      ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    } catch (e) {
      el.innerHTML = '<div class="office-err"><b>No se pudo cargar el motor 3D.</b><br>Hace falta conexión a internet la primera vez (se descarga Three.js). Recarga la página.</div>';
      throw e;
    }
    const by = Object.fromEntries(agents.map((a) => [a.id, a]));
    el.innerHTML = ''; el.classList.add('office3d');
    const host = document.createElement('div'); host.className = 'cv'; el.appendChild(host);
    const tagsHost = document.createElement('div'); tagsHost.className = 'tags'; el.appendChild(tagsHost);

    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.setClearColor('#1a2744');
    host.appendChild(renderer.domElement);
    const scene = new T.Scene();
    scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new T.PerspectiveCamera(28, 1.6, 0.5, 400);
    const OVERVIEW = { pos: new T.Vector3(0, 52, 31), target: new T.Vector3(0, 0, 0.6) };
    const OV_DIST = OVERVIEW.pos.distanceTo(OVERVIEW.target);
    camera.position.copy(OVERVIEW.pos);
    const controls = new OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, minDistance: 12, maxDistance: 78, minPolarAngle: 0.45, maxPolarAngle: 1.2, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, rotateSpeed: 0.55, zoomSpeed: 0.9, panSpeed: 0.8, screenSpacePanning: false });
    controls.target.copy(OVERVIEW.target);

    const hemi = new T.HemisphereLight('#ffffff', '#d8cbb8', 0.7); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff4e4', 2.4); sun.position.set(-18, 40, 24); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 110 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun);

    // ── materiales y helpers ──
    const MC = {};
    const M = (key, color, rough = 0.65, metal = 0, extra = {}) => (MC[key] ||= new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
    const white = M('white', BRAND.white, 0.7), black = M('black', BRAND.ink, 0.55), alu = M('alu', '#c9cdd3', 0.3, 0.85), orange = M('orange', BRAND.orange, 0.5);
    const navyM = M('navy', BRAND.navy, 0.55), blueM = M('blueM', BRAND.blue, 0.5);
    const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
    const place = (m, p, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; p.add(m); return m; };
    const bx = (p, w, h, d, mat, x, y, z, ry = 0) => place(sh(new T.Mesh(new T.BoxGeometry(w, h, d), mat)), p, x, y, z, ry);
    const rb = (p, w, h, d, mat, x, y, z, ry = 0, r = 0.03) => place(sh(new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))), mat)), p, x, y, z, ry);
    const cy = (p, rt, rbm, h, mat, x, y, z, seg = 28) => place(sh(new T.Mesh(new T.CylinderGeometry(rt, rbm, h, seg), mat)), p, x, y, z);
    const sp = (p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = place(sh(new T.Mesh(new T.SphereGeometry(r, 24, 18), mat)), p, x, y, z); m.scale.set(sx, sy, sz); return m; };
    const pn = (p, w, h, mat, x, y, z, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.receiveShadow = true; return place(m, p, x, y, z, ry); };
    const grp = (p, x, y, z, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const ctex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
    const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
    const woodTex = (rep) => ctex(512, 512, (g, w, h) => { g.fillStyle = BRAND.wood; g.fillRect(0, 0, w, h); const rows = 10, ph = h / rows; for (let r = 0; r < rows; r++) { let x = -rnd(0, w * 0.5); while (x < w) { const pw = w * rnd(0.5, 1); g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,55,20' : '255,255,255'},${rnd(0.03, 0.12)})`; g.fillRect(x, r * ph, pw, ph); g.fillStyle = 'rgba(80,45,15,.28)'; g.fillRect(x, r * ph, 1.5, ph); x += pw; } g.fillStyle = 'rgba(80,45,15,.3)'; g.fillRect(0, r * ph, w, 1.5); } }, rep);
    const noiseTex = (base, rep) => ctex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${rnd(0.01, 0.05)})`; g.fillRect(rnd(0, w), rnd(0, h), 1.6, 1.6); } }, rep);
    // Reduce el tamaño de la letra hasta que el texto cabe en maxW.
    const fitFont = (g, txt, maxW, size, weight = 800) => { let s = size; for (; s > 12; s -= 2) { g.font = `${weight} ${s}px ${FONT}`; if (g.measureText(txt).width <= maxW) break; } g.font = `${weight} ${s}px ${FONT}`; return s; };
    const textTex = (txt, w, h, fg, bg, size, weight = 800) => ctex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, w * 0.86, size, weight); g.fillText(txt, w / 2, h / 2 + 3); });
    // Rótulo de dos líneas (nombre grande + línea pequeña con espaciado), ajustado al ancho para que nunca se corte.
    const signTwo = (title, sub, w, h, fg, bg) => ctex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = BRAND.orange; g.fillRect(0, h - 10, w, 10); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; fitFont(g, title, w * 0.84, Math.round(h * 0.4), 800); g.fillText(title, w / 2, h * 0.38); g.fillStyle = BRAND.orange; try { g.letterSpacing = '5px'; } catch (e) { /* sin soporte */ } fitFont(g, sub, w * 0.8, Math.round(h * 0.17), 700); g.fillText(sub, w / 2, h * 0.7); try { g.letterSpacing = '0px'; } catch (e) { /* sin soporte */ } });
    const scr = (draw) => ctex(512, 320, draw);
    const scrChart = scr((g, w, h) => { g.fillStyle = '#0e1620'; g.fillRect(0, 0, w, h); g.fillStyle = BRAND.orange; for (let i = 0; i < 8; i++) { const bh = rnd(40, 200); g.fillRect(30 + i * 56, h - 30 - bh, 38, bh); } g.fillStyle = '#9fb3c8'; g.fillRect(24, h - 30, w - 48, 2); g.font = `600 22px ${FONT}`; g.fillText('PubMed · resultados', 28, 38); });
    const scrText = scr((g, w, h) => { g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, w, h); g.fillStyle = BRAND.graphite; g.font = `700 24px ${FONT}`; g.fillText('Dossier de evidencia', 28, 44); for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 === 0 ? '#c4ccd6' : '#dfe4ea'; g.fillRect(28, 70 + i * 28, rnd(240, 440), 10); } });
    const scrDash = scr((g, w, h) => { g.fillStyle = '#101820'; g.fillRect(0, 0, w, h); g.strokeStyle = BRAND.orange; g.lineWidth = 4; g.beginPath(); g.moveTo(24, 240); for (let i = 1; i < 12; i++) g.lineTo(24 + i * 40, 240 - rnd(20, 170)); g.stroke(); g.fillStyle = '#26364a'; g.fillRect(24, 20, 150, 50); g.fillRect(190, 20, 150, 50); });
    const scrPage = scr((g, w, h) => { g.fillStyle = '#e9edf1'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(60, 24, 180, 270); g.fillRect(272, 24, 180, 270); g.fillStyle = BRAND.orange; g.fillRect(76, 40, 148, 60); g.fillStyle = '#c3cbd5'; for (let i = 0; i < 8; i++) { g.fillRect(76, 118 + i * 20, 148, 7); g.fillRect(288, 50 + i * 20, 148, 7); } });
    const SCREENS = [scrChart, scrText, scrDash, scrPage];
    const screenMats = [];
    const screenMat = (tex, k = 0.95) => { const m = new T.MeshStandardMaterial({ color: '#111', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: k, roughness: 0.3 }); m.userData.k = k; screenMats.push(m); return m; };
    const flat = (tex, rough = 0.6) => new T.MeshStandardMaterial({ map: tex, roughness: rough });
    const snellenTex = ctex(256, 420, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.textAlign = 'center'; [['E', 120], ['F P', 82], ['T O Z', 58], ['L P E D', 42], ['P E C F D', 32], ['E D F C Z P', 25], ['F E L O P Z D', 20]].forEach(([t, s], i) => { g.font = `800 ${s}px ${FONT}`; g.fillText(t, w / 2, 20 + [110, 190, 250, 298, 336, 366, 392][i]); }); });
    const boardTex = (title) => ctex(768, 288, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); g.fillStyle = BRAND.orange; g.fillRect(24, 22, 260, 12); g.fillStyle = '#fff'; g.font = `800 26px ${FONT}`; g.fillText(title, 24, 74); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#3a3d44' : '#555a63'; g.fillRect(24, 100 + i * 28, rnd(260, 640), 12); } g.fillStyle = BRAND.orange; g.fillRect(24, h - 28, 90, 8); });
    const kanbanTex = ctex(768, 288, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); ['POR HACER', 'EN CURSO', 'REVISIÓN', 'LISTO'].forEach((c, i) => { g.fillStyle = BRAND.graphite; g.font = `700 20px ${FONT}`; g.fillText(c, 24 + i * 186, 34); g.fillStyle = '#e6e9ee'; g.fillRect(16 + i * 186, 46, 172, 230); for (let k = 0; k < 2 + (i % 3); k++) { g.fillStyle = ['#ffd23f', BRAND.orange, '#7fc4ff', '#9bd37a'][(i + k) % 4]; g.fillRect(24 + i * 186, 58 + k * 62, 156, 50); } }); });
    const mindTex = ctex(640, 320, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa7b6'; g.lineWidth = 3; const c = [w / 2, h / 2]; [[110, 70], [520, 80], [100, 250], [540, 250], [320, 40], [320, 290]].forEach(([x, y]) => { g.beginPath(); g.moveTo(...c); g.lineTo(x, y); g.stroke(); g.fillStyle = BRAND.graphite; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); }); g.fillStyle = BRAND.orange; g.beginPath(); g.arc(...c, 44, 0, 7); g.fill(); });
    const slideTex = ctex(768, 432, (g, w, h) => { g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, w, h); g.fillStyle = BRAND.graphite; g.font = `800 40px ${FONT}`; g.fillText('Evidencia y mensajes clave', 40, 80); g.fillStyle = BRAND.orange; g.fillRect(40, 100, 120, 6); [90, 140, 110, 180].forEach((bh, i) => { g.fillStyle = i % 2 ? BRAND.graphite : BRAND.orange; g.fillRect(60 + i * 110, 380 - bh * 1.4, 70, bh * 1.4); }); });
    const stampTex = ctex(256, 96, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8302a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#e8302a'; g.font = `900 36px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VERIFICADO', w / 2, h / 2 + 2); });

    // ── muebles de bajo poli ──
    function desk(p, x, z, w, d, top = white) { const g = grp(p, x, 0, z); rb(g, w, 0.06, d, top, 0, 0.76, 0, 0, 0.02); for (const sx of [-1, 1]) bx(g, 0.06, 0.74, d - 0.1, black, sx * (w / 2 - 0.1), 0.37, 0); return g; }
    function chair(p, x, z, ry = 0, mat = orange) { const g = grp(p, x, 0, z, ry); cy(g, 0.28, 0.28, 0.03, black, 0, 0.04, 0, 5); cy(g, 0.035, 0.035, 0.4, black, 0, 0.24, 0, 10); rb(g, 0.55, 0.1, 0.52, mat, 0, 0.5, 0, 0, 0.05); rb(g, 0.52, 0.6, 0.08, mat, 0, 0.86, -0.25, 0, 0.04); return g; }
    function monitor(p, x, z, ry = 0, tex = scrChart, y = 0.79, w = 0.66) { const g = grp(p, x, y, z, ry); bx(g, 0.05, 0.22, 0.04, black, 0, 0.11, 0); bx(g, 0.26, 0.015, 0.18, black, 0, 0.008, 0.02); rb(g, w, w * 0.6, 0.035, black, 0, 0.22 + w * 0.3, 0.02, 0, 0.012); pn(g, w - 0.05, w * 0.6 - 0.05, screenMat(tex), 0, 0.22 + w * 0.3, 0.0405); return g; }
    function laptop(p, x, z, ry = 0, y = 0.79, tex = scrText) { const g = grp(p, x, y, z, ry); rb(g, 0.34, 0.016, 0.24, alu, 0, 0.008, 0, 0, 0.008); const lid = grp(g, 0, 0.016, -0.115); lid.rotation.x = -0.32; rb(lid, 0.34, 0.22, 0.012, alu, 0, 0.11, 0, 0, 0.006); pn(lid, 0.31, 0.19, screenMat(tex), 0, 0.11, 0.0068); return g; }
    function keyboard(p, x, z, ry = 0, y = 0.79) { const g = grp(p, x, y, z, ry); rb(g, 0.36, 0.015, 0.12, black, 0, 0.0075, 0, 0, 0.006); return g; }
    function mug(p, x, y, z, c = '#fff') { const g = grp(p, x, y, z); cy(g, 0.04, 0.035, 0.09, M('m' + c, c, 0.4), 0, 0.045, 0, 14); return g; }
    function papers(p, x, y, z, ry = 0, n = 3) { const g = grp(p, x, y, z, ry); for (let i = 0; i < n; i++) bx(g, 0.21, 0.004, 0.297, white, rnd(-0.02, 0.02), 0.003 + i * 0.004, rnd(-0.02, 0.02), rnd(-0.2, 0.2)); return g; }
    function plant(p, x, z, s = 1) {
      const g = grp(p, x, 0, z); g.scale.setScalar(s);
      cy(g, 0.26, 0.2, 0.4, white, 0, 0.2, 0, 14);
      const gm = [M('pg1', '#4aa84a', 0.8, 0, { flatShading: true }), M('pg2', '#3b9440', 0.8, 0, { flatShading: true }), M('pg3', '#5cba52', 0.8, 0, { flatShading: true })];
      [[0, 0.9, 0, 0.62], [0.25, 0.62, 0.1, 0.4], [-0.25, 0.66, -0.08, 0.42], [0.0, 1.32, 0.05, 0.36]].forEach(([x2, y2, z2, r], i) => { const m = new T.Mesh(new T.IcosahedronGeometry(r, 1), gm[i % 3]); m.scale.set(1, 1.08, 1); place(sh(m), g, x2, y2, z2); });
      return g;
    }
    function cubeShelf(p, x, y, z, w, h, ry = 0) {
      const g = grp(p, x, y, z, ry), rows = Math.max(2, Math.round(h / 0.7));
      bx(g, w, h, 0.05, M('shelfback', '#d9d5cd', 0.8), 0, h / 2, -0.15);
      for (let r = 0; r <= rows; r++) bx(g, w, 0.06, 0.34, M('shelfwood', '#e8d2b0', 0.6), 0, 0.03 + (r * (h - 0.06)) / rows, 0);
      const cols = [BRAND.orange, '#1b1c1f', '#efe7da', '#f4f4f2', '#d9b88f', '#ff9a4d'], items = [];
      for (let r = 0; r < rows; r++) { let px = -w / 2 + 0.25; while (px < w / 2 - 0.2) { const s = rnd(0.2, 0.32); items.push([px, 0.06 + (r * (h - 0.06)) / rows + s / 2 + 0.03, s]); px += s + rnd(0.1, 0.4); } }
      const inst = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 6), new T.MeshStandardMaterial({ roughness: 0.55, flatShading: true }), items.length), m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3();
      items.forEach(([ix, iy, s], i) => { q.setFromEuler(new T.Euler(0, rnd(0, 3), 0)); ps.set(ix, iy, 0); sc.set(s, s * rnd(0.8, 1.3), s); m4.compose(ps, q, sc); inst.setMatrixAt(i, m4); inst.setColorAt(i, new T.Color(cols[i % cols.length])); });
      inst.castShadow = true; inst.receiveShadow = true; g.add(inst); return g;
    }
    function sofa(p, x, z, w = 2.2, ry = 0, mat = orange) { const g = grp(p, x, 0, z, ry); rb(g, w, 0.3, 0.95, mat, 0, 0.3, 0, 0, 0.1); rb(g, w, 0.6, 0.24, mat, 0, 0.65, -0.37, 0, 0.1); for (const s of [-1, 1]) rb(g, 0.22, 0.52, 0.95, mat, s * (w / 2 - 0.11), 0.46, 0, 0, 0.08); return g; }
    function roundTable(p, x, z, r, y = 0.75, mat = white) { const g = grp(p, x, 0, z); cy(g, r, r, 0.05, mat, 0, y, 0, 40); cy(g, 0.06, 0.06, y, black, 0, y / 2, 0, 10); cy(g, r * 0.45, r * 0.45, 0.03, black, 0, 0.02, 0, 24); return g; }
    function lamp(p, x, z, h = 1.6) { const g = grp(p, x, 0, z); cy(g, 0.14, 0.14, 0.03, black, 0, 0.015, 0); cy(g, 0.015, 0.015, h, black, 0, h / 2, 0, 8); cy(g, 0.14, 0.2, 0.26, M('lampshade', '#fff6df', 0.9, 0, { emissive: '#ffd89a', emissiveIntensity: 0.8 }), 0, h + 0.05, 0); return g; }
    function board(p, tex, x, y, z, w, h, ry = 0, stand = false) { const g = grp(p, x, 0, z, ry); if (stand) { bx(g, 0.05, y, 0.05, black, -w / 2 + 0.15, y / 2, -0.06); bx(g, 0.05, y, 0.05, black, w / 2 - 0.15, y / 2, -0.06); } rb(g, w + 0.08, h + 0.08, 0.05, black, 0, y + h / 2, 0, 0, 0.012); pn(g, w, h, flat(tex, 0.5), 0, y + h / 2, 0.028); return g; }
    function framed(p, tex, x, y, z, w, h) { const g = grp(p, x, y, z); rb(g, w + 0.08, h + 0.08, 0.04, black, 0, 0, 0, 0, 0.01); pn(g, w, h, flat(tex, 0.5), 0, 0, 0.022); return g; }
    function workstation(p, x, z, o = {}) { const w = o.w || 2.2; desk(p, x, z, w, 1.0, o.top || white); monitor(p, x - (o.two ? 0.42 : 0), z - 0.05, Math.PI, o.tex || scrChart, 0.79, 0.62); if (o.two) monitor(p, x + 0.42, z - 0.05, Math.PI, o.tex2 || scrText, 0.79, 0.62); keyboard(p, x, z - 0.3); mug(p, x + w / 2 - 0.3, 0.79, z - 0.2); chair(p, x, z - 1.05, 0, o.chair || orange); rb(p, w + 0.8, 0.02, 2.6, M('wsrug', BRAND.blueSoft, 0.95), x, 0.012, z - 0.45, 0, 0.01); }

    // ── personas de bajo poli ──
    function makePerson(o) {
      const g = new T.Group(), flatM = (key, c, r = 0.65) => M(key, c, r, 0, { flatShading: true });
      const skin = flatM('sk' + o.skin, o.skin, 0.6), coat = flatM('coat' + o.coat, o.coat, 0.7), pant = flatM('pant', '#2a3140', 0.8), hairM = flatM('h' + o.hc, o.hc, 0.7), accent = flatM('ac' + o.accent, o.accent, 0.5);
      const upper = new T.Group(); g.add(upper); upper.position.y = o.seated ? -0.37 : 0;
      rb(upper, 0.46, 0.62, 0.27, coat, 0, 1.2, 0, 0, 0.1);
      bx(upper, 0.06, 0.3, 0.012, accent, 0, 1.28, 0.14); cy(upper, 0.052, 0.058, 0.12, skin, 0, 1.56, 0, 8);
      const head = new T.Mesh(new T.IcosahedronGeometry(0.14, 1), skin); head.scale.set(0.95, 1.08, 1); place(sh(head), upper, 0, 1.72, 0);
      const arms = [];
      for (const s of [-1, 1]) { const pv = grp(upper, s * 0.29, 1.46, 0); rb(pv, 0.11, 0.52, 0.11, coat, 0, -0.22, 0, 0, 0.05); sp(pv, 0.05, skin, 0, -0.5, 0); arms.push(pv); }
      if (o.hair !== 'bald') {
        if (o.hair === 'cap') { sp(upper, 0.15, M('capor', BRAND.orange, 0.6), 0, 1.76, -0.005, 1, 0.8, 1.02); bx(upper, 0.2, 0.02, 0.14, M('capor', BRAND.orange, 0.6), 0, 1.76, 0.16); }
        else { sp(upper, 0.148, hairM, 0, 1.76, -0.02, 1, 0.82, 1.02); if (o.hair === 'long') rb(upper, 0.3, 0.42, 0.08, hairM, 0, 1.55, -0.1, 0, 0.04); if (o.hair === 'bun') sp(upper, 0.07, hairM, 0, 1.93, -0.07); if (o.hair === 'messy') for (let i = 0; i < 4; i++) sp(upper, 0.05, hairM, -0.09 + i * 0.06, 1.87, rnd(-0.05, 0.05), 1, 1.4, 1); if (o.hair === 'curly') for (let i = 0; i < 6; i++) sp(upper, 0.06, hairM, Math.cos(i) * 0.11, 1.84 + (i % 2) * 0.03, Math.sin(i) * 0.09 - 0.02); }
      }
      if (o.beard) rb(upper, 0.17, 0.08, 0.1, hairM, 0, 1.64, 0.07, 0, 0.04);
      if (o.glasses) { const gm = M('glasses', '#15191f', 0.3, 0.4); for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(0.036, 0.006, 8, 18), gm); r.position.set(s * 0.055, 1.73, 0.125); upper.add(r); } }
      const legs = [];
      if (o.seated) { for (const s of [-1, 1]) { rb(g, 0.13, 0.13, 0.5, pant, s * 0.11, 0.55, 0.22, 0, 0.06); rb(g, 0.11, 0.5, 0.11, pant, s * 0.11, 0.27, 0.46, 0, 0.05); rb(g, 0.11, 0.06, 0.2, black, s * 0.11, 0.03, 0.52, 0, 0.03); } }
      else { for (const s of [-1, 1]) { const pv = grp(g, s * 0.11, 0.92, 0); rb(pv, 0.13, 0.86, 0.13, pant, 0, -0.43, 0, 0, 0.06); rb(pv, 0.12, 0.06, 0.22, black, 0, -0.89, 0.04, 0, 0.03); legs.push(pv); } }
      return { group: g, upper, arms, legs, seated: o.seated };
    }
    function animatePerson(pr, t, mode, seed = 0) {
      pr.upper.scale.y = 1 + Math.sin(t * 1.6 + seed) * 0.006;
      if (pr.seated) { const typing = mode === 'working'; pr.arms.forEach((a, i) => { a.rotation.x = typing ? -1.15 + Math.sin(t * 13 + i * 2 + seed) * 0.09 : -0.55 + Math.sin(t + seed) * 0.03; }); pr.upper.rotation.x = typing ? 0.08 + Math.sin(t * 2 + seed) * 0.02 : 0; }
      else { pr.arms.forEach((a, i) => { a.rotation.x = mode === 'working' ? -0.9 + Math.sin(t * 6 + i * 3) * 0.2 : Math.sin(t * 0.8 + i * 3 + seed) * 0.03; }); pr.upper.rotation.y = mode === 'working' ? Math.sin(t * 1.4 + seed) * 0.25 : Math.sin(t * 0.5 + seed) * 0.05; }
    }

    // ── base, pasillos y plataformas ──
    const world = new T.Group(); scene.add(world);
    const baseW = 3 * W + 2 * G + 2 * MARGIN, baseD = 2 * D + G + 2 * MARGIN;
    const baseWood = new T.MeshStandardMaterial({ map: woodTex([baseW / 3.4, baseD / 3.4]), roughness: 0.55 }), darkSide = M('bs', '#1b2438', 0.8);
    const baseSlab = new T.Mesh(new T.BoxGeometry(baseW, 0.5, baseD), [darkSide, darkSide, baseWood, darkSide, darkSide, darkSide]); baseSlab.position.y = -0.25; baseSlab.receiveShadow = true; world.add(baseSlab);
    const ground = new T.Mesh(new T.PlaneGeometry(220, 160), new T.ShadowMaterial({ opacity: 0.35 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.52; ground.receiveShadow = true; scene.add(ground);

    const platTex = noiseTex('#f1efeb', [W / 3, D / 3]);
    const signMats = (name) => { const t = new T.MeshStandardMaterial({ map: ctex(640, 160, (g, w, h) => { g.fillStyle = BRAND.orange; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, name, w * 0.84, 60, 800); g.fillText(name, w / 2, h / 2 + 4); }), roughness: 0.5 }); return [orange, orange, orange, orange, t, orange]; };
    const homes = {};
    // muros traseros: se vuelven translúcidos al mirar la oficina desde el norte (giro de 360°)
    const wallMat = new T.MeshStandardMaterial({ color: BRAND.navy, roughness: 0.55, transparent: true });
    for (const d of DEPTS) {
      const g = grp(world, d.cx, 0, d.cz); homes[d.key] = g;
      const topMat = new T.MeshStandardMaterial({ map: platTex, roughness: 0.75 });
      const slab = new T.Mesh(new T.BoxGeometry(W, 0.3, D), [white, white, topMat, white, white, white]); slab.position.y = 0.15; slab.receiveShadow = true; slab.castShadow = true; g.add(slab);
      const gz = d.top ? D / 2 : -D / 2, bz = d.top ? -D / 2 : D / 2, gapW = 2.8;
      const strip = (w, dd, x, z) => bx(g, w, 0.2, dd, orange, x, 0.4, z);
      strip(W, 0.16, 0, bz); strip(0.16, D, -W / 2 + 0.08, 0); strip(0.16, D, W / 2 - 0.08, 0); strip((W - gapW) / 2, 0.16, -(W + gapW) / 4, gz); strip((W - gapW) / 2, 0.16, (W + gapW) / 4, gz);
      for (const s of [-1, 1]) { const ex = s * (gapW / 2 + 0.55), dz = d.top ? gz - 0.4 : gz + 0.4; bx(g, 1.0, 1.15, 0.28, white, ex, 0.9, gz); bx(g, 1.1, 0.09, 0.34, orange, ex, 1.52, gz); bx(g, 0.5, 2.7, 0.5, navyM,s * (gapW / 2 + 1.25), 1.65, dz); }
      if (d.top) {
        bx(g, W, 3.1, 0.3, wallMat, 0, 1.85, -D / 2 + 0.15);
        const sign = new T.Mesh(new T.BoxGeometry(4.4, 1.0, 0.12), signMats(d.name)); sign.position.set(0, 3.55, -D / 2 + 0.36); sign.castShadow = true; g.add(sign);
        bx(g, 0.1, 0.5, 0.1, black, -1.8, 3.2, -D / 2 + 0.3); bx(g, 0.1, 0.5, 0.1, black, 1.8, 3.2, -D / 2 + 0.3);
      } else {
        const sign = new T.Mesh(new T.BoxGeometry(4.2, 0.9, 0.12), signMats(d.name)); sign.position.set(-3.6, 1.0, -D / 2 + 0.25); sign.castShadow = true; g.add(sign);
        bx(g, 0.08, 0.7, 0.08, black, -5.3, 0.65, -D / 2 + 0.25); bx(g, 0.08, 0.7, 0.08, black, -1.9, 0.65, -D / 2 + 0.25);
      }
    }
    const L = (key) => grp(homes[key], 0, 0.3, 0);

    // ── Dirección ──
    (function () { const g = L('direccion'), z0 = -D / 2;
      board(g, boardTex('Agenda de la jefa'), 0, 1.3, z0 + 0.36, 3.4, 1.3); cubeShelf(g, -3.8, 0.4, z0 + 0.4, 2.0, 2.6); cubeShelf(g, 3.8, 0.4, z0 + 0.4, 2.0, 2.6);
      desk(g, -2.7, -0.6, 3.0, 1.2, black); laptop(g, -3.2, -0.5, Math.PI, 0.82); monitor(g, -2.1, -0.75, Math.PI, scrDash, 0.82, 0.6); mug(g, -1.6, 0.82, -0.3, '#FF7A1A'); chair(g, -2.7, -1.8, 0, M('chairblk', '#26282c', 0.5));
      workstation(g, 2.8, -0.6, { two: true, tex: scrChart, tex2: scrText, w: 2.4 });
      sofa(g, -3.6, 2.9, 2.2, Math.PI, orange); roundTable(g, -1.4, 2.6, 0.5, 0.4, white); plant(g, 4.7, 2.7, 1); plant(g, -4.8, -3.2, 0.9); board(g, kanbanTex, 3.4, 0, 3.0, 2.2, 1.2, Math.PI, true); })();
    // ── Investigación (incluye verificación) ──
    (function () { const g = L('investigacion'), z0 = -D / 2;
      board(g, boardTex('Estrategia PubMed'), -1.6, 1.3, z0 + 0.36, 2.6, 1.3); framed(g, snellenTex, 1.7, 1.9, z0 + 0.34, 0.8, 1.3); cubeShelf(g, -4.0, 0.4, z0 + 0.4, 1.6, 2.6); cubeShelf(g, 4.0, 0.4, z0 + 0.4, 1.6, 2.6);
      workstation(g, -3.0, -0.6, { two: true, tex: scrChart, tex2: scrPage, w: 2.6, chair: blueM });
      const oct = grp(g, -4.4, 0, 2.3, Math.PI / 2); rb(oct, 0.9, 0.9, 0.6, white, 0, 0.45, 0, 0, 0.06); rb(oct, 0.5, 0.42, 0.34, white, 0, 1.12, 0.05, 0, 0.05); pn(oct, 0.32, 0.22, screenMat(scrChart), 0, 1.12, 0.231); bx(oct, 0.5, 0.05, 0.1, alu, 0, 0.93, 0.34);
      workstation(g, 3.0, -0.6, { tex: scrText, w: 2.2, chair: blueM }); rb(g, 0.18, 0.09, 0.18, M('stampbase', '#e8302a', 0.5), 3.9, 0.84, -0.4, 0, 0.03); framed(g, stampTex, 4.4, 1.5, z0 + 0.34, 0.95, 0.36);
      const ch = grp(g, 3.6, 0, 2.3, Math.PI), seat = M('examorange', BRAND.orange, 0.45);
      cy(ch, 0.34, 0.4, 0.14, black, 0, 0.07, 0, 12); cy(ch, 0.08, 0.1, 0.4, alu, 0, 0.3, 0, 12); rb(ch, 0.74, 0.18, 0.86, seat, 0, 0.58, 0.05, 0, 0.08); const bk = rb(ch, 0.7, 0.9, 0.2, seat, 0, 0.98, -0.5, 0, 0.09); bk.rotation.x = -0.22; rb(ch, 0.34, 0.2, 0.16, seat, 0, 1.5, -0.62, 0, 0.07);
      const ph = grp(g, 2.5, 0, 2.3, Math.PI); bx(ph, 0.06, 1.0, 0.06, alu, 0.35, 0.5, 0); bx(ph, 0.5, 0.05, 0.05, alu, 0.1, 1.0, 0); rb(ph, 0.34, 0.2, 0.22, white, -0.12, 0.95, 0, 0, 0.04); for (const s of [-1, 1]) cy(ph, 0.065, 0.065, 0.03, black, -0.12 + s * 0.08, 0.95, 0.12, 16).rotation.x = Math.PI / 2;
      plant(g, -0.2, 2.9, 1); plant(g, 4.8, -3.2, 0.9); })();
    // ── Redacción (síntesis + redacción) ──
    (function () { const g = L('redaccion'), z0 = -D / 2;
      board(g, boardTex('Síntesis verificada'), 0, 1.3, z0 + 0.36, 3.0, 1.3); cubeShelf(g, -4.0, 0.4, z0 + 0.4, 1.8, 2.6); cubeShelf(g, 4.0, 0.4, z0 + 0.4, 1.8, 2.6);
      roundTable(g, -1.5, -0.9, 1.1); for (let i = 0; i < 3; i++) papers(g, -1.9 + i * 0.5, 0.78, -1.1 + (i % 2) * 0.4, i); chair(g, -2.95, -0.9, Math.PI / 2); chair(g, 0.0, -0.9, -Math.PI / 2); chair(g, -1.5, -2.3, 0); chair(g, -1.5, 0.5, Math.PI);
      workstation(g, 3.0, -0.6, { tex: scrText, w: 2.6 }); papers(g, 3.9, 0.79, -0.3, 0.3, 4); const tw = grp(g, 2.2, 0.79, -0.2); rb(tw, 0.36, 0.1, 0.3, black, 0, 0.05, 0, 0, 0.03); bx(tw, 0.2, 0.2, 0.01, white, 0, 0.2, -0.1);
      sofa(g, 3.6, 2.9, 2.0, Math.PI, orange); lamp(g, 1.8, 3.2); plant(g, -4.8, 2.9, 1); plant(g, 5.0, -3.2, 0.9); board(g, mindTex, -2.4, 0, 3.0, 1.8, 1.0, Math.PI, true); })();
    // ── Publicación (maquetación + presentación) ──
    (function () { const g = L('publicacion');
      const pt = grp(g, -2.3, 0, 0.3); rb(pt, 3.6, 0.07, 1.5, white, 0, 0.92, 0, 0, 0.02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(pt, 0.07, 0.9, 0.07, black, sx * 1.65, 0.45, sz * 0.65);
      pn(pt, 3.4, 1.3, flat(ctex(1024, 384, (c, w, h) => { c.fillStyle = '#f4f5f7'; c.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { const x = 40 + k * 330; c.fillStyle = '#fff'; c.fillRect(x, 30, 290, 324); c.fillStyle = BRAND.orange; c.fillRect(x + 20, 50, 250, 70); c.fillStyle = '#c3cbd5'; for (let i = 0; i < 8; i++) c.fillRect(x + 20, 140 + i * 24, 250, 9); } }), 0.6), 0, 0.96, 0, 0).rotation.x = -Math.PI / 2;
      workstation(g, -3.0, 2.2, { two: true, tex: scrPage, tex2: scrDash, w: 2.6, chair: blueM });
      framed(g, slideTex, 3.3, 1.9, -D / 2 + 0.2, 3.0, 1.7); const pod = grp(g, 3.3, 0, -1.7); rb(pod, 0.7, 1.05, 0.45, black, 0, 0.525, 0, 0, 0.03);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) chair(g, 1.6 + i * 1.0, 0.5 + r * 1.1, Math.PI);
      cubeShelf(g, 4.6, 0.4, 3.9, 1.6, 2.4, Math.PI); plant(g, -4.9, -3.2, 1); plant(g, 4.9, 3.4, 0.9); })();
    // ── Recepción y café ──
    (function () { const g = L('recepcion');
      const rd = grp(g, -1.5, 0, -1.0); rb(rd, 3.4, 1.05, 0.8, black, 0, 0.525, 0, 0, 0.06); rb(rd, 3.5, 0.06, 0.9, M('walnutT', '#8a6246', 0.5), 0, 1.07, 0, 0, 0.02); pn(rd, 2.6, 0.6, flat(textTex(BRAND.name, 1024, 240, '#fff', BRAND.orange, 92, 800), 0.4), 0, 0.55, 0.402); laptop(g, -1.9, -1.0, 0, 1.1); monitor(g, -0.8, -1.0, Math.PI, scrDash, 1.1, 0.5);
      board(g, signTwo(BRAND.name, 'OFTALMOLOGÍA · INVESTIGACIÓN', 1200, 300, '#fff', BRAND.navy), 0, 1.6, -D / 2 + 0.4, 4.4, 1.1, 0, true);
      sofa(g, -3.6, 1.6, 2.2, Math.PI / 2, blueM); sofa(g, -1.0, 3.0, 2.4, Math.PI, M('sofag', '#3a4048', 0.8)); roundTable(g, -2.2, 1.6, 0.45, 0.4);
      const bar = grp(g, 3.6, 0, 0.6); rb(bar, 0.8, 1.0, 3.6, white, 0, 0.5, 0, 0, 0.05); rb(bar, 0.9, 0.06, 3.7, M('walnutT', '#8a6246', 0.5), 0, 1.03, 0, 0, 0.02); rb(bar, 0.4, 0.4, 0.4, black, 0, 1.26, -1.0, 0, 0.05); mug(bar, 0, 1.06, 0.2);
      for (let i = 0; i < 3; i++) { const s = grp(g, 2.7, 0, -0.6 + i * 1.2); cy(s, 0.2, 0.2, 0.06, orange, 0, 0.7, 0, 20); cy(s, 0.03, 0.03, 0.68, black, 0, 0.35, 0, 8); }
      plant(g, -4.9, -3.2, 1); plant(g, 4.9, 3.5, 1); plant(g, 0.8, 3.6, 0.9); })();
    // ── Sala de juntas ──
    const tvs = [];
    (function () { const g = L('juntas'), z0 = -D / 2, wal = M('walnutT', '#8a6246', 0.5);
      const tb = grp(g, 0, 0, 0.2); rb(tb, 5.6, 0.1, 1.9, wal, 0, 0.78, 0, 0, 0.05); rb(tb, 4.6, 0.7, 0.9, black, 0, 0.38, 0, 0, 0.05);
      bx(tb, 5.0, 0.012, 0.02, M('tbline', BRAND.orange, 0.4), 0, 0.84, 0.0);
      const tvTex = ctex(512, 288, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2D6CDF'); gr.addColorStop(1, '#16213A'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }); tvs.push(tvTex);
      rb(g, 3.6, 1.9, 0.08, black, 0, 2.0, z0 + 0.12, 0, 0.02); pn(g, 3.46, 1.76, screenMat(tvTex, 1.1), 0, 2.0, z0 + 0.17);
      board(g, signTwo('Sala de juntas', 'REUNIONES · DECISIONES', 1000, 260, '#fff', BRAND.navy), -4.2, 2.9, z0 + 0.3, 2.2, 0.6, 0, true);
      for (let i = 0; i < 4; i++) { chair(g, -2.1 + i * 1.4, -0.75, 0); chair(g, -2.1 + i * 1.4, 1.55, Math.PI); }
      chair(g, -3.3, 0.2, Math.PI / 2); chair(g, 3.3, 0.2, -Math.PI / 2);
      for (let i = 0; i < 4; i++) { if (i % 2) papers(g, -2.1 + i * 1.4, 0.84, -0.35, i * 0.4, 3); else papers(g, -2.1 + i * 1.4, 0.84, 1.0, i * 0.4 + 1, 3); }
      laptop(g, -2.1, -0.35, Math.PI, 0.84); laptop(g, 0.7, -0.35, Math.PI, 0.84); laptop(g, -0.7, 1.0, 0, 0.84); laptop(g, 2.1, 1.0, 0, 0.84); mug(tb, -0.4, 0.84, 0.3); mug(tb, 0.6, 0.84, -0.3);
      cubeShelf(g, -4.6, 0.4, z0 + 0.4, 1.4, 2.4); cubeShelf(g, 4.6, 0.4, z0 + 0.4, 1.4, 2.4);
      lamp(g, 4.4, 3.2); plant(g, -4.9, 3.5, 1); plant(g, 4.9, 3.5, 1); plant(g, 4.9, -3.4, 0.9); })();
    const deptLights = [];
    for (const d of DEPTS) { const l = new T.PointLight('#fff1dc', 14, 12, 2); l.position.set(d.cx, 3.6, d.cz); scene.add(l); deptLights.push(l); }

    // ── personas, resaltes y tarjetas ──
    const people = {}, states = {}, hits = [], highlights = {};
    for (const id of ORDER) {
      const d = DEPT_OF[id], [lx, lz, ry, seated] = SEAT[id], a = by[id];
      const pr = makePerson({ ...LOOK[id], accent: a.color, seated }); pr.group.position.set(d.cx + lx, 0.3, d.cz + lz); pr.group.rotation.y = ry; world.add(pr.group);
      people[id] = pr; states[id] = 'idle';
    }
    for (const d of DEPTS) {
      const fill = new T.Mesh(new T.PlaneGeometry(W - 0.5, D - 0.5), new T.MeshBasicMaterial({ color: BRAND.orange, transparent: true, opacity: 0, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.position.set(d.cx, 0.33, d.cz); world.add(fill);
      highlights[d.key] = { fill };
      const hit = new T.Mesh(new T.BoxGeometry(W, 3.4, D), new T.MeshBasicMaterial({ visible: false })); hit.position.set(d.cx, 1.7, d.cz); hit.userData.dept = d.key; world.add(hit); hits.push(hit);
    }
    const tags = {};
    for (const id of ORDER) {
      const a = by[id], d = document.createElement('div'); d.className = 'tag'; d.dataset.id = id; d.style.setProperty('--ac', a.color);
      d.innerHTML = `<span class="tdot"></span><span class="tt"><b>${a.role}</b><em class="tsub"></em></span><span class="tk">✓</span>`;
      d.addEventListener('click', () => onSelect(id)); tagsHost.appendChild(d); tags[id] = d;
    }
    const zoneTags = [['juntas', 'Sala de juntas'], ['recepcion', 'Recepción y café']].map(([k, t]) => { const dd = DEPTS.find((x) => x.key === k), e = document.createElement('div'); e.className = 'tag tag-zone'; e.innerHTML = `<span class="tdot z"></span><span class="tt"><b>${t}</b></span>`; e.addEventListener('click', () => ctrl.focus(k)); tagsHost.appendChild(e); return { e, v: new T.Vector3(dd.cx, 2.4, dd.cz + 0.5) }; });

    const card = document.createElement('div'); card.className = 'agentcard'; card.hidden = true; el.appendChild(card);
    const zoomBox = document.createElement('div'); zoomBox.className = 'zoombox';
    zoomBox.innerHTML = '<button data-z="out" aria-label="Alejar">−</button><span class="zpct">100%</span><button data-z="in" aria-label="Acercar">+</button><button data-z="fit" aria-label="Ver toda la oficina">⛶</button>';
    el.appendChild(zoomBox);
    const flowBtn = document.createElement('button'); flowBtn.className = 'flowbtn'; flowBtn.textContent = '↝ Ver flujo'; el.appendChild(flowBtn);
    const spinBtn = document.createElement('button'); spinBtn.className = 'flowbtn spin'; spinBtn.textContent = '↻ Girar 360°'; el.appendChild(spinBtn);
    spinBtn.addEventListener('click', () => { controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 1.6; spinBtn.classList.toggle('on', controls.autoRotate); });
    controls.addEventListener('start', () => { if (controls.autoRotate) { controls.autoRotate = false; spinBtn.classList.remove('on'); } });

    const flowGroup = new T.Group(); flowGroup.visible = false; world.add(flowGroup);
    const headPos = (id) => new T.Vector3(DEPT_OF[id].cx + SEAT[id][0], 2.3, DEPT_OF[id].cz + SEAT[id][1]);
    ORDER.forEach((id, i) => { const nx = ORDER[(i + 1) % ORDER.length], a = headPos(id), b = headPos(nx), mid = a.clone().add(b).multiplyScalar(0.5); mid.y += Math.max(2.5, a.distanceTo(b) * 0.28); const curve = new T.QuadraticBezierCurve3(a, mid, b); const ln = new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(40)), new T.LineDashedMaterial({ color: BRAND.orange, dashSize: 0.35, gapSize: 0.25 })); ln.computeLineDistances(); flowGroup.add(ln); });
    flowBtn.addEventListener('click', () => { flowGroup.visible = !flowGroup.visible; flowBtn.classList.toggle('on', flowGroup.visible); });

    // ── interacción ──
    const ray = new T.Raycaster(), mouse = new T.Vector2(); let down = null, hover = null;
    const setRay = (ev) => { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); };
    const pickDept = (ev) => { setRay(ev); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.dept : null; };
    const pickPerson = (ev) => { setRay(ev); let best = null, bd = 1e9; for (const id of ORDER) { const pt = people[id].group.position.clone(); pt.y += 1.1; const dist = ray.ray.distanceToPoint(pt), od = ray.ray.origin.distanceTo(pt); if (dist < 0.9 && od < bd) { bd = od; best = id; } } return best; };
    renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const p = pickPerson(e); if (p) onSelect(p); else { const dk = pickDept(e); if (dk) ctrl.focus(dk); } } down = null; });
    renderer.domElement.addEventListener('pointermove', (e) => { if (e.buttons) return; const p = pickPerson(e); if (p !== hover) { if (hover) tags[hover].classList.remove('hov'); hover = p; if (p) tags[p].classList.add('hov'); renderer.domElement.style.cursor = p ? 'pointer' : 'grab'; } });

    // ── cámara animada ──
    let anim = null;
    function flyTo(pos, target, ms = 900) { anim = { t0: performance.now(), ms, p0: camera.position.clone(), t0v: controls.target.clone(), p1: pos.clone(), t1: target.clone() }; }
    const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

    // ── modo noche: luz de luna azulada, lámparas y pantallas encendidas, zócalos naranja con brillo ──
    const col = (h) => new T.Color(h), lerp = (a, b, k) => a + (b - a) * k;
    const DAY = { sun: col('#fff4e4'), sky: col('#ffffff'), gnd: col('#d8cbb8'), bg: col('#1a2744'), warm: col('#fff1dc') };
    const NIGHT = { sun: col('#7f9dff'), sky: col('#4a6fd0'), gnd: col('#16203c'), bg: col('#050811'), warm: col('#ffcf8a') };
    let saved = null; try { saved = localStorage.getItem('oficina-noche'); } catch (e) { /* sin almacenamiento */ }
    let nightK = saved === '1' ? 1 : 0, nightTarget = nightK, envMats = [];
    const collectMats = () => { const set = new Set(); scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { if (m.isMeshStandardMaterial) set.add(m); }); }); envMats = [...set]; };
    function applyNight(k) {
      sun.intensity = lerp(2.4, 0.4, k); sun.color.copy(DAY.sun).lerp(NIGHT.sun, k);
      hemi.intensity = lerp(0.7, 0.34, k); hemi.color.copy(DAY.sky).lerp(NIGHT.sky, k); hemi.groundColor.copy(DAY.gnd).lerp(NIGHT.gnd, k);
      renderer.setClearColor(col('#1a2744').lerp(NIGHT.bg, k)); renderer.toneMappingExposure = lerp(1.0, 0.92, k);
      for (const l of deptLights) { l.intensity = lerp(14, 42, k); l.color.copy(DAY.warm).lerp(NIGHT.warm, k); }
      const env = lerp(1, 0.1, k); for (const m of envMats) m.envMapIntensity = env;
      for (const m of screenMats) m.emissiveIntensity = (m.userData.k || 1) * lerp(1, 1.55, k);
      const lamp = MC.lampshade; if (lamp) lamp.emissiveIntensity = lerp(0.8, 2.6, k);
      orange.emissive.set('#ff6a00'); orange.emissiveIntensity = lerp(0, 0.4, k);
      ground.material.opacity = lerp(0.35, 0.55, k);
    }
    const nightBtn = document.createElement('button'); nightBtn.className = 'flowbtn night'; el.appendChild(nightBtn);
    const nightLabel = () => { nightBtn.textContent = nightTarget ? '☀ Modo día' : '☾ Modo noche'; nightBtn.classList.toggle('on', !!nightTarget); el.classList.toggle('is-night', !!nightTarget); };
    nightBtn.addEventListener('click', () => { collectMats(); nightTarget = nightTarget ? 0 : 1; nightLabel(); try { localStorage.setItem('oficina-noche', String(nightTarget)); } catch (e) { /* sin almacenamiento */ } });
    collectMats(); applyNight(nightK); nightLabel();

    // ── bucle ──
    const clock = new T.Clock(), couriers = [], v = new T.Vector3(); let tvT = 0, focusKey = null, selected = null;
    function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 500; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    new ResizeObserver(resize).observe(host); resize();
    function frame() {
      const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      if (anim) { const k = Math.min(1, (performance.now() - anim.t0) / anim.ms), e = ease(k); camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0v, anim.t1, e); if (k >= 1) anim = null; }
      controls.update();
      if (nightK !== nightTarget) { nightK += Math.sign(nightTarget - nightK) * Math.min(Math.abs(nightTarget - nightK), dt * 1.1); applyNight(nightK); }
      const fromNorth = camera.position.z < controls.target.z - 3;
      wallMat.opacity += ((fromNorth ? 0.14 : 1) - wallMat.opacity) * 0.15; wallMat.depthWrite = wallMat.opacity > 0.9;
      zoomBox.querySelector('.zpct').textContent = Math.round((OV_DIST / camera.position.distanceTo(controls.target)) * 100) + '%';
      for (const id in people) animatePerson(people[id], t, states[id], id.length);
      for (const d of DEPTS) { const wk = d.agents.some((a) => states[a] === 'working'), h = highlights[d.key], tgt = wk ? 0.1 + 0.07 * Math.sin(t * 4) : 0; h.fill.material.opacity += (tgt - h.fill.material.opacity) * 0.2; }
      tvT += dt; if (tvT > 1.4) { tvT = 0; for (const tx of tvs) { const c = tx.image.getContext('2d'), w = tx.image.width, hh = tx.image.height, gr = c.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, `hsl(${Math.floor(rnd(10, 40))},95%,${Math.floor(rnd(45, 60))}%)`); gr.addColorStop(1, '#1b1c1f'); c.fillStyle = gr; c.fillRect(0, 0, w, hh); tx.needsUpdate = true; } }
      for (let i = couriers.length - 1; i >= 0; i--) { const c = couriers[i]; c.t += dt * c.speed; const k = Math.min(c.t, c.len); let d = k, s = 0; while (s < c.seg.length - 1 && d > c.seg[s]) { d -= c.seg[s]; s++; } const f = c.seg[s] ? d / c.seg[s] : 1, a = c.pts[s], b = c.pts[s + 1]; c.group.position.set(a.x + (b.x - a.x) * f, 0.3, a.z + (b.z - a.z) * f); c.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); const sw = Math.sin(t * 11) * 0.6; c.pr.legs[0].rotation.x = sw; c.pr.legs[1].rotation.x = -sw; c.pr.arms[0].rotation.x = -sw * 0.5; c.pr.arms[1].rotation.x = -1.2; if (c.t >= c.len + 0.6) { world.remove(c.group); c.trail.forEach((m) => world.remove(m)); couriers.splice(i, 1); } else if (c.t >= c.len) c.trail.forEach((m) => { m.material.opacity *= 0.9; }); }
      const w = host.clientWidth, h = host.clientHeight;
      for (const id in tags) { const pr = people[id], top = pr.seated ? 1.45 : 1.9; v.set(pr.group.position.x, top + 0.55, pr.group.position.z); v.project(camera); const vis = v.z < 1; tags[id].style.display = vis ? '' : 'none'; if (vis) tags[id].style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`; }
      for (const z of zoneTags) { v.copy(z.v).project(camera); z.e.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`; }
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    zoomBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.z; if (k === 'fit') return ctrl.focus(null); const dir = camera.position.clone().sub(controls.target), f = k === 'in' ? 0.78 : 1.28, nd = Math.min(78, Math.max(12, dir.length() * f)); flyTo(controls.target.clone().add(dir.setLength(nd)), controls.target.clone(), 350); });

    const showCard = (id) => {
      if (!id) { card.hidden = true; return; }
      const a = by[id], st = states[id], txt = tags[id].querySelector('.tsub').textContent;
      card.hidden = false; card.style.setProperty('--ac', a.color);
      card.innerHTML = `<span class="cdot"></span><div class="cbody"><b>${a.name}</b><span>${a.role} · ${DEPT_OF[id].name}</span><em>${st === 'working' ? 'Trabajando' + (txt ? ' · ' + txt : '') : st === 'done' ? 'Entregado' : st === 'revise' ? 'A revisar' : st === 'error' ? 'Con error' : 'Listo para su próxima tarea'}</em></div><div class="cbtns"><button type="button" class="ghost" data-act="profile">Ver perfil</button><button type="button" data-act="talk">Hablar →</button></div>`;
      card.querySelector('[data-act=talk]').onclick = () => onSelect(id);
      card.querySelector('[data-act=profile]').onclick = () => root.dispatchEvent(new CustomEvent('office-profile', { detail: id }));
    };
    const ctrl = {
      setState(id, st, text) {
        if (!tags[id]) return;
        states[id] = st; const tg = tags[id];
        tg.className = `tag state-${st}${tg.classList.contains('sel') ? ' sel' : ''}${tg.classList.contains('hov') ? ' hov' : ''}`;
        tg.querySelector('.tsub').textContent = ((text || '').split(' · ')[0] || '').slice(0, 22);
        if (selected === id) showCard(id);
      },
      select(id) { selected = id; for (const k in tags) tags[k].classList.toggle('sel', k === id); showCard(id); const d = DEPT_OF[id]; if (d && focusKey && focusKey !== d.key) ctrl.focus(d.key); },
      focus(key) {
        focusKey = key;
        if (!key) flyTo(OVERVIEW.pos, OVERVIEW.target); else { const d = DEPTS.find((x) => x.key === key), tg = new T.Vector3(d.cx, 0, d.cz + 0.4); flyTo(tg.clone().add(new T.Vector3(0, 22, 19)), tg); }
        root.dispatchEvent(new CustomEvent('office-focus', { detail: key }));
      },
      workingCount() { return Object.values(states).filter((s) => s === 'working').length; },
      handoff(from, to) {
        if (!DEPT_OF[to] || (from !== 'entrada' && !DEPT_OF[from])) return;
        const pts = route(from, to), seg = []; let len = 0;
        for (let i = 1; i < pts.length; i++) { const dd = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); seg.push(dd); len += dd; }
        const pr = makePerson({ hair: 'short', hc: '#2b2b2b', skin: '#e4bb96', accent: '#ffffff', coat: BRAND.orange, seated: false });
        const folder = grp(pr.arms[1], 0, -0.5, 0.12); rb(folder, 0.3, 0.02, 0.22, M('folder', '#f4c542', 0.5), 0, 0, 0, 0, 0.01); pr.group.position.set(pts[0].x, 0.3, pts[0].z); world.add(pr.group);
        const trail = [], tm = () => new T.MeshBasicMaterial({ color: BRAND.orange, transparent: true, opacity: 0.6, depthWrite: false });
        for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ll = Math.hypot(b.x - a.x, b.z - a.z); const m = new T.Mesh(new T.BoxGeometry(Math.abs(b.x - a.x) > 0.001 ? ll : 0.14, 0.02, Math.abs(b.z - a.z) > 0.001 ? ll : 0.14), tm()); m.position.set((a.x + b.x) / 2, 0.36, (a.z + b.z) / 2); world.add(m); trail.push(m); }
        couriers.push({ group: pr.group, pr, pts, seg, len, t: 0, speed: 8, trail });
      },
    };
    root.Office.ctrl = ctrl;
    frame();
    return ctrl;
  }

  root.Office = { build, BRAND, LOOK, ORDER, DEPT_OF, DEPTS: DEPTS.map((d) => ({ key: d.key, name: d.name })) };
})(window);
