'use strict';
// Exportadores: manuscrito maquetado (HTML imprimible → PDF) y presentación (HTML autónomo).

const MD = require('../public/md.js');

function manuscriptHtml(markdown, spec = {}, meta = {}) {
  const cols = spec.columns === 2 ? 2 : 1;
  const serif = spec.fontFamily !== 'sans';
  const journal = spec.journal || meta.journal || 'Revista objetivo';
  return `<!doctype html><html lang="${meta.lang || 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${MD.esc(meta.title || 'Manuscrito')}</title>
<style>
  @page { size: A4; margin: 22mm 18mm; }
  body { font-family: ${serif ? '"Times New Roman", Georgia, serif' : 'Arial, Helvetica, sans-serif'}; font-size: 11pt; line-height: 1.45; color:#111; max-width: 820px; margin: 24px auto; padding: 0 20px; }
  .banner { font: 600 9pt/1.3 Arial, sans-serif; letter-spacing:.08em; text-transform:uppercase; border:1px solid #111; padding:6px 10px; margin-bottom:18px; display:flex; justify-content:space-between; gap:12px; }
  .draft { color:#b00000; }
  h1 { font-size: 19pt; line-height:1.2; margin: 0 0 8px; }
  h2 { font-size: 13pt; margin: 20px 0 6px; border-bottom: 1px solid #999; padding-bottom: 2px; }
  h3 { font-size: 11.5pt; margin: 14px 0 4px; }
  .body { ${cols === 2 ? 'column-count: 2; column-gap: 9mm;' : ''} text-align: justify; hyphens: auto; }
  .body h1, .body table, .body pre { column-span: ${cols === 2 ? 'all' : 'none'}; }
  table { border-collapse: collapse; width:100%; font-size: 9.5pt; margin: 10px 0; }
  th, td { border-top:1px solid #333; border-bottom:1px solid #333; padding: 4px 6px; text-align:left; vertical-align: top; }
  th { background:#f2f2f2; }
  blockquote { border-left: 3px solid #999; margin: 8px 0; padding: 2px 12px; color:#333; }
  a.pmid { color: inherit; text-decoration: none; border-bottom: 1px dotted #666; }
  code, pre { font-family: Menlo, monospace; font-size: 9pt; }
  ol li { margin-bottom: 3px; }
  @media print { .banner { display:none; } body { margin:0; max-width:none; padding:0; } }
</style></head><body>
<div class="banner"><span>${MD.esc(journal)} · ${meta.lang === 'es' ? 'formato de envío' : 'submission format'}</span><span class="draft">${meta.lang === 'es' ? 'Borrador para revisión humana — no es una versión final' : 'Draft for human review — not a final version'}</span></div>
<div class="body">${MD.render(markdown)}</div>
</body></html>`;
}

function splitSlides(md) {
  return String(md || '')
    .replace(/\r/g, '')
    .split(/\n\s*---+\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const notes = [];
      const body = s
        .split('\n')
        .filter((l) => {
          const m = l.match(/^>\s*(?:\*\*)?(?:Notas?(?: del orador)?|Speaker notes?)(?:\*\*)?:?\s*(.*)$/i);
          if (m) { notes.push(m[1]); return false; }
          return true;
        })
        .join('\n');
      return { body, notes: notes.join(' ') };
    });
}

function deckHtml(markdown, meta = {}) {
  const slides = splitSlides(markdown);
  const data = JSON.stringify(slides.map((s) => ({ html: MD.render(s.body), notes: s.notes }))).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="${meta.lang === 'en' ? 'en' : 'es'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${MD.esc(meta.title || 'Presentación')}</title>
<style>
  *{box-sizing:border-box} html,body{margin:0;height:100%;background:#fff4d6;color:#4a2f1a;font-family:"Nunito",Georgia,serif}
  #stage{height:100%;display:flex;align-items:center;justify-content:center;padding:4vh 6vw}
  .slide{width:min(1200px,100%);max-height:100%;overflow:auto;border-left:10px solid #4cae2a;background:#fffdf5;border-radius:14px;box-shadow:0 6px 0 #a86f3a;padding:2vh 3vw}
  .slide h1{font-family:"Baloo 2",Impact,sans-serif;font-weight:800;font-size:clamp(28px,5vw,60px);line-height:1.05;margin:0 0 .5em;color:#7a4a1f}
  .slide h2{font-family:"Baloo 2",Impact,sans-serif;font-weight:800;font-size:clamp(20px,3vw,36px);color:#ff8a1f;margin:.6em 0 .3em}
  .slide li,.slide p{font-size:clamp(16px,2.2vw,28px);line-height:1.4}
  .slide table{border-collapse:collapse;width:100%;font-size:clamp(12px,1.5vw,20px)} .slide th,.slide td{border:2px solid #e3cfa0;padding:6px 10px;text-align:left} .slide th{background:#fff4d6}
  .slide a{color:#1a6fcc} .slide blockquote{border-left:4px solid #ff8a1f;margin:.6em 0;padding-left:14px;color:#8a6a48}
  #bar{position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:center;padding:8px 18px;font:12px/1 Menlo,monospace;color:#7a4a1f;background:linear-gradient(transparent,#fff4d6)}
  #notes{position:fixed;left:0;right:0;bottom:34px;background:#fffaeaee;color:#4a2f1a;padding:10px 18px;font:14px/1.4 Georgia,serif;display:none;border-top:3px solid #a86f3a}
  button{background:#fff;color:#4a2f1a;border:2px solid #a86f3a;padding:4px 10px;cursor:pointer;font:12px Menlo,monospace}
</style></head><body>
<div id="stage"><div class="slide" id="slide"></div></div>
<div id="notes"></div>
<div id="bar"><span>${meta.lang === 'en' ? '← → navigate · N speaker notes · F full screen' : '← → navegar · N notas del orador · F pantalla completa'}</span><span id="pos"></span></div>
<script>
const S=${data};let i=0;const $=(id)=>document.getElementById(id);
function show(){i=Math.max(0,Math.min(S.length-1,i));$('slide').innerHTML=S[i].html;$('pos').textContent=(i+1)+' / '+S.length;$('notes').textContent=S[i].notes||'(sin notas)';location.hash=i+1}
addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' '].includes(e.key)){i++;show()}else if(['ArrowLeft','PageUp'].includes(e.key)){i--;show()}else if(e.key==='n'||e.key==='N'){const n=$('notes');n.style.display=n.style.display==='block'?'none':'block'}else if(e.key==='f'||e.key==='F'){document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()}});
addEventListener('click',e=>{if(e.target.closest('a'))return;if(e.clientX>innerWidth/2){i++}else{i--}show()});
i=(parseInt(location.hash.slice(1))||1)-1;show();
</script></body></html>`;
}

module.exports = { manuscriptHtml, deckHtml, splitSlides };
