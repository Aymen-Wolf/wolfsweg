// Suche in den Büchern (läuft im Hintergrund, damit die Oberfläche flüssig bleibt)
const NORM = new Map(); let normChars = 0; const LIMIT = 90e6;
function norm(s) {
  return s.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[«»"“”]/g, '');
}
async function load(id) {
  if (NORM.has(id)) return NORM.get(id);
  const r = await fetch('books/' + id + '.json'); if (!r.ok) throw new Error('nf');
  const d = await r.json();
  const n = d.pages.map(p => norm(p[2]));
  const x = { pages: d.pages, n };
  const c = n.reduce((a, s) => a + s.length, 0);
  if (normChars + c < LIMIT) { NORM.set(id, x); normChars += c }
  return x;
}
let job = 0;
onmessage = async e => {
  const { q, books, id, max } = e.data; const my = ++job;
  let phrase = null, words = [];
  const qq = q.trim();
  const m = qq.match(/^["«](.+)["»]$/);
  const STOP = new Set(['علي','في','من','عن','الي','ما','او','ثم','ان','لا','هل','مع','هو','هي','ذلك','هذا','هذه','التي','الذي','كان','قد','كل','بين','عند','حتي','لم','لن','اذا','و','ب','ل','ف']);
  if (m) phrase = norm(m[1].trim()); else { const all = norm(qq).split(/\s+/).filter(Boolean); words = all.filter(w => !STOP.has(w) && (w.length > 1 || /\d/.test(w))); if (!words.length) words = all; var full = words.join(' ') }
  if (!phrase && !words.length) { postMessage({ id, done: true }); return }
  let total = 0;
  for (const b of books) {
    if (my !== job) return;
    let x; try { x = await load(b) } catch (err) { postMessage({ id, book: b, missing: true }); continue }
    const hits = [];
    for (let i = 0; i < x.n.length; i++) {
      const s = x.n[i]; let ok, pos;
      if (phrase) { pos = s.indexOf(phrase); ok = pos >= 0 }
      else { ok = true; pos = -1; for (const w of words) { const k = s.indexOf(w); if (k < 0) { ok = false; break } if (pos < 0) pos = k } }
      if (ok) {
        let sc = 1, at = pos;
        if (phrase) sc = 3; else if (words.length > 1) {
          const fk = s.indexOf(full); if (fk >= 0) { sc = 3; at = fk } else {
            // kleinstes Fenster, das alle Wörter enthält (Näherung)
            let best = 1e9; let k = s.indexOf(words[0]);
            while (k >= 0 && best > 40) { let lo = k, hi = k + words[0].length, okw = true; for (let j = 1; j < words.length; j++) { const a = s.lastIndexOf(words[j], k), b = s.indexOf(words[j], k); const c = (a >= 0 && (b < 0 || k - a < b - k)) ? a : b; if (c < 0) { okw = false; break } lo = Math.min(lo, c); hi = Math.max(hi, c + words[j].length) } if (okw && hi - lo < best) { best = hi - lo; at = lo } k = s.indexOf(words[0], k + 1) }
            if (best <= 80) sc = 2;
          }
        }
        hits.push([i, sc, at]);
        if (hits.length >= (max || 300)) break;
      }
    }
    hits.sort((a, b) => b[1] - a[1]);
    total += hits.length;
    // Ausschnitt aus dem Originaltext (gleiche Position nach Normalisierung ungefähr)
    const out = hits.slice(0, 60).map(([i, sc, k]) => {
      const orig = x.pages[i][2].replace(/§/g, ''), s = x.n[i];
      const ratio = orig.length / Math.max(1, s.length); const c = Math.max(0, Math.floor(k * ratio) - 90);
      return { i, sc, v: x.pages[i][0], p: x.pages[i][1], snip: (c > 0 ? '… ' : '') + orig.slice(c, c + 260).replace(/\n/g, ' ') + ' …' };
    });
    postMessage({ id, book: b, count: hits.length, best: hits.length ? hits[0][1] : 0, more: hits.length >= (max || 300), hits: out });
  }
  postMessage({ id, done: true, total, terms: phrase ? [phrase] : words });
};
