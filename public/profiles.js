/* Perfiles de los empleados: ficha con biografía, funciones, reglas, límites y rendimiento real,
   más la cuadrícula de la pestaña "Equipo". Se inicializa desde app.js con Profiles.init(ctx). */
(function (root) {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Retrato ilustrado del personaje (usa el mismo aspecto que su figura en la oficina 3D).
  function portrait(id, color, size = 64) {
    const l = (root.Office && root.Office.LOOK && root.Office.LOOK[id]) || { hair: 'short', hc: '#333', skin: '#e0ac82' };
    const uid = 'pc' + id + size, H = `fill="${l.hc}"`;
    let hair = '';
    switch (l.hair) {
      case 'slick': hair = `<path d="M-11,-5 C-13,-24 13,-24 11,-5 C6,-14 -5,-15 -11,-5Z" ${H}/>`; break;
      case 'short': hair = `<path d="M-10.5,-6 C-12,-22 12,-22 10.5,-6 C5,-12 -5,-12 -10.5,-6Z" ${H}/>`; break;
      case 'messy': hair = `<path d="M-11,-5 L-13,-20 L-6,-15 L-3,-25 L2,-16 L8,-25 L9,-15 L14,-20 L11,-5 C5,-13 -5,-13 -11,-5Z" ${H}/>`; break;
      case 'bun': hair = `<path d="M-11,-5 C-13,-23 13,-23 11,-5 C5,-13 -5,-13 -11,-5Z" ${H}/><circle cx="0" cy="-25" r="5.5" ${H}/>`; break;
      case 'long': hair = `<path d="M-12,-4 C-15,-26 15,-26 12,-4 L15,22 L8,22 L9,-3 C4,-14 -4,-14 -9,-3 L-8,22 L-15,22Z" ${H}/>`; break;
      case 'cap': hair = '<path d="M-11,-10 C-11,-24 11,-24 11,-10Z" fill="#FF7A1A"/><path d="M-11,-10 H18 L16,-7 H-11Z" fill="#c4560a"/>'; break;
      case 'curly': hair = [-8, -3, 3, 8].map((x, i) => `<circle cx="${x}" cy="${-17 + (i % 2) * 2}" r="6" ${H}/>`).join('') + `<rect x="-11" y="-14" width="22" height="6" rx="3" ${H}/>`; break;
      default: hair = '';
    }
    const eyes = [-4.4, 4.4].map((x) => `<ellipse cx="${x}" cy="-3" rx="3.2" ry="3.4" fill="#fff"/><circle cx="${x}" cy="-3" r="2.1" fill="${color}"/><circle cx="${x}" cy="-3" r="1" fill="#111"/>`).join('');
    const glasses = l.glasses ? '<g fill="none" stroke="#222" stroke-width="1.2"><circle cx="-4.4" cy="-3" r="4.4"/><circle cx="4.4" cy="-3" r="4.4"/></g>' : '';
    const beard = l.beard ? `<path d="M-9,2 C-8,12 8,12 9,2 C5,5 -5,5 -9,2Z" ${H} opacity=".9"/>` : '';
    return `<svg viewBox="-24 -24 48 48" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="${uid}"><circle r="22"/></clipPath></defs><circle r="23" fill="${color}" opacity=".25"/><circle r="22" fill="#eef1f5"/><g clip-path="url(#${uid})"><path d="M-26,26 C-26,10 -12,9 0,9 C12,9 26,10 26,26Z" fill="#fff" stroke="rgba(0,0,0,.18)"/><path d="M-6,9 L0,19 L6,9Z" fill="${color}"/><rect x="-4" y="3" width="8" height="8" fill="${l.skin}"/><ellipse cx="0" cy="-4" rx="10" ry="12" fill="${l.skin}" stroke="rgba(0,0,0,.2)"/>${hair}${eyes}${glasses}${beard}<path d="M-3,5.5 Q0,8 3,5.5" fill="none" stroke="#7a2f20" stroke-width="1.4" stroke-linecap="round"/></g><circle r="22" fill="none" stroke="${color}" stroke-width="1.6"/></svg>`;
  }

  const fmtDur = (ms) => (!ms ? '—' : ms < 60000 ? Math.round(ms / 1000) + ' s' : (ms / 60000).toFixed(1) + ' min');
  const list = (arr) => '<ul>' + arr.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
  const chips = (arr) => '<div class="pchips">' + arr.map((x) => `<span>${esc(x)}</span>`).join('') + '</div>';
  const STATE = { working: 'Trabajando ahora', done: 'Entregó su parte', revise: 'A revisar', error: 'Con error', idle: 'Libre' };
  const STATE_SHORT = { working: 'Trabajando', done: 'Entregó', revise: 'A revisar', error: 'Error', idle: 'Libre' };

  function init(ctx) {
    const { $, $$, S, byId, agentState, selectAgent, openDoc, closeDoc, api } = ctx;
    const O = root.Office || {};

    function stats(id) {
      let n = 0, cases = 0, tot = 0, tn = 0, last = 0, ap = 0, rv = 0;
      for (const r of S.runs) {
        let any = false;
        for (const s of Object.values(r.stages || {})) {
          if (s.agent === id && s.status === 'done') { n++; any = true; if (s.startedAt && s.endedAt) { tot += s.endedAt - s.startedAt; tn++; } last = Math.max(last, s.endedAt || 0); }
        }
        if (any) cases++;
        if (id === 'revisor' && r.verdict) { if (r.verdict === 'APROBADO') ap++; else rv++; }
      }
      return { n, cases, avg: tn ? tot / tn : 0, last, ap, rv };
    }

    async function open(id) {
      const a = byId(id), b = a && a.bio;
      if (!a || !b) return;
      const order = O.ORDER || [], i = Math.max(0, order.indexOf(id)), n = order.length || 8;
      const prev = byId(order[(i - 1 + n) % n]), next = byId(order[(i + 1) % n]), dept = (O.DEPT_OF || {})[id];
      const st = agentState(id)[0], sx = stats(id);
      $('#m-title').textContent = a.name;
      $('#m-sub').textContent = `${a.role}${dept ? ' · ' + dept.name : ''}`;
      const btns = $('#m-btns'); btns.innerHTML = '';
      const mk = (label, fn) => { const x = document.createElement('button'); x.className = 'mini'; x.textContent = label; x.onclick = fn; btns.appendChild(x); };
      mk(`Hablar con ${a.name.split(' ')[0]}`, () => { closeDoc(); selectAgent(id); $('#input').focus(); });
      const last = S.run && Object.entries(S.run.stages).reverse().find(([, s]) => s.agent === id && ['done', 'revise'].includes(s.status));
      if (last) mk('Ver su último trabajo', () => { closeDoc(); openDoc(last[0]); });
      $('#m-tabs').innerHTML = '';
      const body = $('#m-body'); body.className = 'mbody doc';
      body.innerHTML = `<div class="prof">
        <div class="phead"><div class="pav">${portrait(id, a.color, 96)}</div><div><h2>${esc(a.name)}</h2><p>${esc(a.role)}${dept ? ' · ' + esc(dept.name) : ''}</p><p class="pstep"><b>${b.edad} años</b> · ${esc(b.experiencia)}</p><p class="pstep">Paso ${i + 1} de ${n} · ${STATE[st] || 'Libre'}</p></div></div>
        <blockquote class="pquote">“${esc(b.frase)}”</blockquote>
        <h3>Biografía</h3>${b.biografia.map((p) => `<p>${esc(p)}</p>`).join('')}
        <p class="pnote">Personaje de la oficina: su trayectoria es ficticia. Sus funciones, entregables, reglas y límites son reales.</p>
        <div class="two"><div><h3>Estudios</h3>${list(b.estudios)}</div><div><h3>Trayectoria</h3><ol class="ptime">${b.trayectoria.map((x) => `<li><b>${esc(x.a)}</b><span>${esc(x.t)}</span></li>`).join('')}</ol></div></div>
        <h3>Fortalezas</h3>${chips(b.fortalezas)}
        <h3>Estilo de trabajo</h3><p>${esc(b.estilo)}</p>
        <h3>Fuera de la oficina</h3>${list(b.curiosidades)}
        <div class="two"><div class="pcard"><h3>Recibe</h3><p>${esc(b.recibe)}</p><small>${i === 0 ? 'de ti' : 'de ' + esc(prev.name)}</small></div><div class="pcard"><h3>Entrega</h3><p>${esc(b.entrega)}</p><small>a ${esc(next.name)}${i === n - 1 ? ' (cierre del caso)' : ''}</small></div></div>
        <div class="two"><div><h3>Reglas que cumple</h3>${list(b.reglas)}</div><div><h3>Límites</h3>${list(b.limites)}</div></div>
        <h3>Herramientas</h3>${chips(b.herramientas)}
        <h3>Rendimiento en tus casos</h3>
        <div class="pstats"><div><b>${sx.cases}</b><span>casos</span></div><div><b>${sx.n}</b><span>entregas</span></div><div><b>${fmtDur(sx.avg)}</b><span>tiempo medio</span></div><div><b id="pmsgs">…</b><span>mensajes contigo</span></div>${id === 'revisor' ? `<div><b>${sx.ap} / ${sx.rv}</b><span>aprobado / revisar</span></div>` : ''}</div>
        <p class="hint">${sx.last ? 'Última entrega: ' + new Date(sx.last).toLocaleString() : 'Todavía no ha participado en ningún caso.'}</p>
      </div>`;
      $('#modal').hidden = false; body.scrollTop = 0;
      try {
        const { history } = await api(`/api/chat/${id}`);
        const el = $('#pmsgs'); if (el) el.textContent = history.filter((m) => m.role === 'user').length;
      } catch { /* sin historial */ }
    }

    function renderTeam() {
      const g = $('#teamgrid');
      if (!g || !S.agents.length) return;
      const order = O.ORDER || S.agents.map((a) => a.id);
      g.innerHTML = order.map((id, i) => {
        const a = byId(id), st = agentState(id)[0], dept = (O.DEPT_OF || {})[id];
        return `<article class="tcard"><div class="tav">${portrait(id, a.color, 56)}</div><div class="tinfo"><b>${esc(a.name)}</b><span>${esc(a.role)}</span><small>${i + 1}. ${dept ? esc(dept.name) : ''}${a.bio ? ' · ' + a.bio.edad + ' años' : ''}</small></div><span class="tst ${st}">${STATE_SHORT[st] || 'Libre'}</span><p>${esc(a.bio ? a.bio.biografia[0].split('. ')[0] + '.' : a.tagline)}</p><div class="tbtns"><button class="mini" data-prof="${id}">Ver perfil</button><button class="mini" data-talk="${id}">Hablar</button></div></article>`;
      }).join('');
      $$('[data-prof]', g).forEach((b) => b.addEventListener('click', () => open(b.dataset.prof)));
      $$('[data-talk]', g).forEach((b) => b.addEventListener('click', () => selectAgent(b.dataset.talk)));
    }

    return { open, renderTeam };
  }

  root.Profiles = { init, portrait };
})(window);
