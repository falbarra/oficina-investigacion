'use strict';
// Búsqueda real en PubMed vía NCBI E-utilities (gratis, sin clave).
// El investigador SOLO puede citar lo que este módulo devuelve.

const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'user-agent': 'oficina-oftalmologica/1.0' } });
      if (res.status === 429) { await sleep(1200 * (i + 1)); continue; }
      if (!res.ok) throw new Error(`PubMed HTTP ${res.status}`);
      return res;
    } catch (e) {
      lastErr = e;
      await sleep(700 * (i + 1));
    }
  }
  throw new Error(`No se pudo consultar PubMed: ${lastErr?.message || lastErr}`);
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'" };
const clean = (s) =>
  (s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|apos|#39);/g, (m) => ENT[m])
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();

function parseArticle(xml) {
  const pmid = (xml.match(/<PMID[^>]*>(\d+)<\/PMID>/) || [])[1];
  if (!pmid) return null;
  const title = clean((xml.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/) || [])[1]);
  const abstractParts = [...xml.matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/g)].map((m) => {
    const label = (m[1].match(/Label="([^"]*)"/) || [])[1];
    const body = clean(m[2]);
    return label ? `${label}: ${body}` : body;
  });
  const journal = clean((xml.match(/<Journal>[\s\S]*?<Title>([\s\S]*?)<\/Title>/) || [])[1]);
  const pubDate = (xml.match(/<PubDate>([\s\S]*?)<\/PubDate>/) || [])[1] || '';
  const year = (pubDate.match(/<Year>(\d{4})<\/Year>/) || pubDate.match(/(\d{4})/) || [])[1] || 's.f.';
  const authors = [...xml.matchAll(/<Author[^>]*>[\s\S]*?<\/Author>/g)]
    .map((a) => {
      const last = (a[0].match(/<LastName>([\s\S]*?)<\/LastName>/) || [])[1];
      const ini = (a[0].match(/<Initials>([\s\S]*?)<\/Initials>/) || [])[1];
      return last ? clean(`${last} ${ini || ''}`) : null;
    })
    .filter(Boolean);
  const types = [...xml.matchAll(/<PublicationType[^>]*>([\s\S]*?)<\/PublicationType>/g)].map((m) => clean(m[1]));
  const doi = (xml.match(/<ArticleId IdType="doi">([\s\S]*?)<\/ArticleId>/) || [])[1];
  return {
    pmid,
    title,
    abstract: abstractParts.join(' '),
    journal,
    year,
    authors: authors.length > 6 ? authors.slice(0, 6).join(', ') + ', et al.' : authors.join(', '),
    types,
    doi: doi ? clean(doi) : '',
  };
}

async function fetchRecords(ids) {
  if (!ids.length) return [];
  const params = new URLSearchParams({ db: 'pubmed', id: ids.join(','), retmode: 'xml', tool: 'oficina-oftalmologica' });
  const xml = await (await get(`${BASE}/efetch.fcgi?${params}`)).text();
  const articles = xml.split(/<PubmedArticle[ >]/).slice(1);
  const byId = new Map();
  for (const a of articles) {
    const rec = parseArticle(a);
    if (rec) byId.set(rec.pmid, rec);
  }
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

async function search({ query, years = 5, max = 12 }) {
  const params = new URLSearchParams({
    db: 'pubmed',
    term: query,
    retmax: String(max),
    sort: 'relevance',
    retmode: 'json',
    datetype: 'pdat',
    reldate: String(Math.round(years * 365)),
    tool: 'oficina-oftalmologica',
  });
  const j = await (await get(`${BASE}/esearch.fcgi?${params}`)).json();
  const ids = j.esearchresult?.idlist || [];
  const total = Number(j.esearchresult?.count || 0);
  await sleep(400); // cortesía con el límite de 3 consultas/s
  const records = await fetchRecords(ids);
  return { query, total, records };
}

// Texto compacto que se entrega a los agentes.
function formatRecords(records, abstractMax = 1900) {
  return records
    .map((r) => {
      const abs = r.abstract ? (r.abstract.length > abstractMax ? r.abstract.slice(0, abstractMax) + ' […]' : r.abstract) : '(sin resumen disponible en PubMed)';
      return `[PMID:${r.pmid}] ${r.title}\n${r.authors} — ${r.journal} (${r.year}). Tipo: ${r.types.join('; ') || 'n/d'}${r.doi ? ` · DOI: ${r.doi}` : ''}\nResumen: ${abs}`;
    })
    .join('\n\n');
}

function formatReferenceList(records) {
  return records.map((r) => `PMID ${r.pmid}: ${r.authors}. ${r.title} ${r.journal}. ${r.year}.${r.doi ? ` doi:${r.doi}` : ''}`).join('\n');
}

module.exports = { search, formatRecords, formatReferenceList };
