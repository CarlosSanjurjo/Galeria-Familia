// Genera datos/artistas.json: pintores españoles con artículo en Wikipedia (es o gl)
// y todos los pintores nacidos o muertos en Galicia, con sus datos de Wikidata (CC0).
// Se ejecuta en GitHub Actions (.github/workflows/artistas.yml).
import { writeFileSync, mkdirSync } from 'node:fs';

const ENDPOINT = 'https://query.wikidata.org/sparql';
const UA = 'GaleriaFamiliar/1.0 (catalogo personal de pintores; script de GitHub Actions)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function sparql(q, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'query=' + encodeURIComponent(q),
      });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 300));
      return (await r.json()).results.bindings;
    } catch (e) {
      console.warn('Reintento', i + 1, e.message);
      await sleep(5000 * (i + 1));
    }
  }
  throw new Error('Wikidata no responde');
}
const qid = u => u.split('/').pop();
const year = v => { if (!v) return null; const m = v.match(/^(-?\d{1,4})/); return m ? +m[1] : null; };

const PAINTER = 'wd:Q1028181';
const GALICIA = 'wd:Q3908';

// 1. Quiénes
const sets = {
  es: `SELECT DISTINCT ?p WHERE { ?p wdt:P106 ${PAINTER}; wdt:P27 wd:Q29. ?a schema:about ?p; schema:isPartOf <https://es.wikipedia.org/>. }`,
  gl: `SELECT DISTINCT ?p WHERE { ?p wdt:P106 ${PAINTER}; wdt:P27 wd:Q29. ?a schema:about ?p; schema:isPartOf <https://gl.wikipedia.org/>. }`,
  galNac: `SELECT DISTINCT ?p WHERE { ?p wdt:P106 ${PAINTER}; wdt:P19 ?b. ?b wdt:P131* ${GALICIA}. }`,
  galMue: `SELECT DISTINCT ?p WHERE { ?p wdt:P106 ${PAINTER}; wdt:P20 ?b. ?b wdt:P131* ${GALICIA}. }`,
};
const ids = new Set(), galegos = new Set();
for (const [k, q] of Object.entries(sets)) {
  const rows = await sparql(q);
  for (const r of rows) { const id = qid(r.p.value); ids.add(id); if (k.startsWith('gal')) galegos.add(id); }
  console.log(k, rows.length);
  await sleep(1500);
}
console.log('Artistas:', ids.size, 'gallegos:', galegos.size);

// 2. Datos, por tandas
const art = new Map([...ids].map(id => [id, { q: id }]));
const list = [...ids];
const BATCH = 250;
const multi = {
  mov: 'P135', gen: 'P136', form: 'P69', maes: 'P1066', alum: 'P802', prem: 'P166', obras: 'P800', museos: 'P6379', ocup: 'P106',
};
for (let i = 0; i < list.length; i += BATCH) {
  const vals = list.slice(i, i + BATCH).map(x => 'wd:' + x).join(' ');
  const base = await sparql(`SELECT ?p ?n ?ng ?d ?dg ?nac ?mue ?lnLabel ?lmLabel ?es ?gl ?img WHERE {
    VALUES ?p { ${vals} }
    OPTIONAL { ?p rdfs:label ?n FILTER(LANG(?n)="es") }
    OPTIONAL { ?p rdfs:label ?ng FILTER(LANG(?ng)="gl") }
    OPTIONAL { ?p schema:description ?d FILTER(LANG(?d)="es") }
    OPTIONAL { ?p schema:description ?dg FILTER(LANG(?dg)="gl") }
    OPTIONAL { ?p wdt:P569 ?nac } OPTIONAL { ?p wdt:P570 ?mue }
    OPTIONAL { ?p wdt:P19 ?ln } OPTIONAL { ?p wdt:P20 ?lm }
    OPTIONAL { ?es schema:about ?p; schema:isPartOf <https://es.wikipedia.org/> }
    OPTIONAL { ?gl schema:about ?p; schema:isPartOf <https://gl.wikipedia.org/> }
    OPTIONAL { ?p wdt:P18 ?img }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,gl,en". }
  }`);
  for (const r of base) {
    const a = art.get(qid(r.p.value));
    a.n ??= r.n?.value || r.ng?.value;
    if (r.ng?.value && r.ng.value !== a.n) a.ng ??= r.ng.value;
    a.d ??= r.d?.value || r.dg?.value;
    a.an ??= year(r.nac?.value); a.am ??= year(r.mue?.value);
    a.ln ??= r.lnLabel?.value; a.lm ??= r.lmLabel?.value;
    a.es ??= r.es && decodeURIComponent(r.es.value.split('/wiki/')[1]).replace(/_/g, ' ');
    a.gl ??= r.gl && decodeURIComponent(r.gl.value.split('/wiki/')[1]).replace(/_/g, ' ');
    a.img ??= r.img && decodeURIComponent(r.img.value.split('/').pop());
  }
  await sleep(1200);
  for (const [k, prop] of Object.entries(multi)) {
    const rows = await sparql(`SELECT ?p (GROUP_CONCAT(DISTINCT ?l; separator="|") AS ?v) WHERE {
      VALUES ?p { ${vals} } ?p wdt:${prop} ?x.
      ?x rdfs:label ?l FILTER(LANG(?l)="es")
    } GROUP BY ?p`);
    for (const r of rows) {
      const v = r.v.value.split('|').filter(Boolean);
      const lim = k === 'obras' || k === 'museos' ? 12 : 8;
      if (v.length) art.get(qid(r.p.value))[k] = v.slice(0, lim);
    }
    await sleep(800);
  }
  console.log('Tanda', i / BATCH + 1, 'de', Math.ceil(list.length / BATCH));
}

// 3. Limpiar y guardar
const out = [...art.values()].filter(a => a.n && !/^Q\d+$/.test(a.n)).map(a => {
  if (galegos.has(a.q)) a.gal = 1;
  if (a.ocup) { a.ocup = a.ocup.filter(o => o !== 'pintor' && o !== 'pintora'); if (!a.ocup.length) delete a.ocup; }
  for (const k of Object.keys(a)) if (a[k] == null) delete a[k];
  return a;
}).sort((x, y) => x.n.localeCompare(y.n, 'es'));
mkdirSync('datos', { recursive: true });
writeFileSync('datos/artistas.json', JSON.stringify({
  fuente: 'Wikidata (CC0) · https://www.wikidata.org',
  generado: new Date().toISOString().slice(0, 10),
  total: out.length, gallegos: out.filter(a => a.gal).length,
  artistas: out,
}));
console.log('Guardados', out.length);
