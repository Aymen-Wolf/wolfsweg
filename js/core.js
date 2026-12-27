/* Wolfsweg – Kern: Speicher, Thema, Router, Stimme, Mikrofon, SRS, Statistik.
   Erweiterbar: neue Bildschirme mit W.screen('name', fn) anmelden, neue Aufgaben mit W.taskType(...). */
(function () {
'use strict';
const W = window.W = { screens: {}, taskTypes: {}, D: window.WOLF || {} };
W.VERSION = '1.3';

/* ---------- Helfer ---------- */
const esc = W.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.addEventListener('unhandledrejection', e => { if (/of null|of undefined/.test(String(e.reason && e.reason.message))) e.preventDefault(); });
W.q = (sel, root) => (root || document).querySelector(sel) || { style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, dataset: {}, textContent: '', innerHTML: '', value: '', disabled: false, checked: false };
W.$ = (sel, el) => (el || document).querySelector(sel);
W.$$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
W.todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
W.dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
W.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
W.pick = (a, n) => W.shuffle(a).slice(0, n);
W.norm = s => String(s || '').toLowerCase().replace(/[.,!?;:"'„“”«»()\-–—…]/g, ' ').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
W.lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array(n + 1).fill(0).map((_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
W.sim = (a, b) => { a = W.norm(a); b = W.norm(b); if (!a && !b) return 1; return 1 - W.lev(a, b) / Math.max(a.length, b.length); };
W.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/* Artikel einfärben: "Die Familie" -> <span class=art-die>die</span> Familie */
W.deHtml = (w) => { const m = /^(der|die|das|Der|Die|Das)\s+(.*)$/.exec(w || ''); if (!m) return '<span class="de">' + esc(w) + '</span>';
  const a = m[1].toLowerCase(); return '<span class="de"><span class="art-' + a + '">' + a + '</span> ' + esc(m[2]) + '</span>'; };
W.art = w => { const m = /^(der|die|das)\s/i.exec(w || ''); return m ? m[1].toLowerCase() : ''; };
W.toast = (msg, kind) => { const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
W.icon = name => (W.ICONS[name] || '');
W.ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  path: '<svg viewBox="0 0 24 24"><path d="M3 20l6-12 4 7 3-4 5 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  lib: '<svg viewBox="0 0 24 24"><path d="M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 1-3 13-3-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  job: '<svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM9 8V5h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  spk: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  rec: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12l4 4 10-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  starOn: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="#F2B134"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  wolf: '<svg viewBox="0 0 100 100"><defs><linearGradient id="wwB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d3b6e"/><stop offset="1" stop-color="#0b1424"/></linearGradient><linearGradient id="wwG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe390"/><stop offset=".6" stop-color="#e6ad2e"/><stop offset="1" stop-color="#c88912"/></linearGradient><radialGradient id="wwH" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#ffd76a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient><radialGradient id="wwE"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffb300"/><stop offset="1" stop-color="#ff6a00"/></radialGradient><clipPath id="wwC"><rect width="100" height="100" rx="22"/></clipPath></defs><g clip-path="url(#wwC)"><rect width="100" height="100" fill="url(#wwB)"/><circle cx="50" cy="46" r="34" fill="#2a4a80" opacity=".55"/><circle cx="50" cy="46" r="34" fill="none" stroke="#e0b84a" stroke-width="1" opacity=".7"/><circle cx="14" cy="18" r="0.8" fill="#fff" opacity=".8"/><circle cx="84" cy="14" r="1" fill="#fff" opacity=".8"/><circle cx="88" cy="36" r="0.6" fill="#fff" opacity=".8"/><circle cx="12" cy="40" r="0.6" fill="#fff" opacity=".8"/><circle cx="78" cy="74" r="0.7" fill="#fff" opacity=".8"/><circle cx="20" cy="70" r="0.6" fill="#fff" opacity=".8"/><g transform="translate(0,1)"><polygon points="27,15 41,33 59,33 73,15 77,45 67,63 55,80 50,85 45,80 33,63 23,45" fill="url(#wwG)" /><polygon points="27,15 41,33 33,40" fill="#b8790f"/><polygon points="73,15 59,33 67,40" fill="#b8790f"/><polygon points="31,22 37,31 33,34" fill="#7a4d06"/><polygon points="69,22 63,31 67,34" fill="#7a4d06"/><polygon points="41,33 50,40 59,33" fill="#ffeeb5"/><polygon points="23,45 33,63 36,52" fill="#c48714"/><polygon points="77,45 67,63 64,52" fill="#c48714"/><polygon points="33,40 41,33 50,40 44,48" fill="#f7c552"/><polygon points="67,40 59,33 50,40 56,48" fill="#e9b03a"/><polygon points="36,52 44,48 40,58" fill="#d99a20"/><polygon points="64,52 56,48 60,58" fill="#cf9119"/><polygon points="33,63 40,58 45,72" fill="#b97f0e"/><polygon points="67,63 60,58 55,72" fill="#ad760c"/><polygon points="40,58 50,52 60,58 55,72 50,77 45,72" fill="#fff4cf"/><polygon points="45,73 55,73 50,79" fill="#121d2e"/><polygon points="31,46 45,51 44,54 33,50" fill="#121d2e"/><polygon points="69,46 55,51 56,54 67,50" fill="#121d2e"/><ellipse cx="40.5" cy="50.6" rx="3.2" ry="1.5" fill="url(#wwE)" transform="rotate(18 40.5 50.6)"/><ellipse cx="59.5" cy="50.6" rx="3.2" ry="1.5" fill="url(#wwE)" transform="rotate(-18 59.5 50.6)"/></g><rect x="30" y="91" width="13.4" height="3" rx="1.5" fill="#000"/><rect x="43.3" y="91" width="13.4" height="3" fill="#dd0000"/><rect x="56.6" y="91" width="13.4" height="3" rx="1.5" fill="#ffce00"/><rect x="1.3" y="1.3" width="97.4" height="97.4" rx="20.2" fill="none" stroke="#e0b84a" stroke-width="1.6"/></g></svg>',
  fire: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z" fill="none" stroke="#F2B134" stroke-width="2" stroke-linejoin="round"/></svg>'
};
{ const _WOLF = W.ICONS.wolf; Object.defineProperty(W.ICONS, 'wolf', { get() { W._wid = (W._wid || 0) + 1; return _WOLF.replace(/ww([BGHEC])/g, 'ww$1' + W._wid); } }); }   // eigene IDs je Logo (sonst fehlen Verlaeufe, wenn ein Logo versteckt ist)

/* ---------- Speicher (lokal, automatisch) ---------- */
const KEY = 'wolfsweg_v1';
const DEF = () => ({ v: 1, started: null, startKey: null, dayPtr: 1, lastAdvance: null,
  settings: { theme: 'auto', fs: 1, rate: 0.95, rateAr: 1, mode: 'fast', rounds: 1, restDay: null, voiceDe: '', voiceAr: '', voiceDe2: '', goalWords: 200, budget: 120, newCards: 40, reportEvery: 7 },
  days: {}, srs: {}, known: {}, hard: {}, review: { order: 'orig', topic: '', grp: 0 }, logs: {}, errors: [], badges: {}, notes: [], tests: {}, interview: {}, plan: null, points: 0, xp: 0 });
let S = null;
W.load = () => { try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = DEF(); } S.settings = Object.assign(DEF().settings, S.settings || {});
  S.settings = Object.assign(DEF().settings, S.settings || {}); return S; };
let saveT = null;
W.save = () => { clearTimeout(saveT); saveT = setTimeout(W.saveNow, 250); };
W.saveNow = (keep) => { try { if (!keep) S._upd = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); if (!keep && W.sync) W.sync.dirty(); } catch (e) { W.toast('الذاكرة ممتلئة: احفظ نسخة احتياطية', 'red'); } };
W.S = () => S;
W.reset = () => { localStorage.removeItem(KEY); location.reload(); };

/* Tageslog */
W.log = (field, n, extra) => { const k = W.todayKey(); const L = S.logs[k] = S.logs[k] || { min: 0, words: 0, review: 0, cards: 0, pron: [], dict: [], stories: [], q: [], tasks: 0, sec: 0 };
  if (typeof n === 'number') L[field] = (L[field] || 0) + n; else if (Array.isArray(L[field])) L[field].push(extra); W.save(); };
W.logPush = (field, val) => { const k = W.todayKey(); W.log('tasks', 0); S.logs[k][field] = S.logs[k][field] || []; S.logs[k][field].push(val); W.save(); };
W.addError = (kind, item) => { S.errors.unshift(Object.assign({ kind, at: W.todayKey() }, item)); if (S.errors.length > 600) S.errors.length = 600; W.save(); };
W.addPoints = (n, why) => { S.points += n; W.save(); if (n >= 20) W.toast('🏆 +' + n + ' ' + (why || ''), 'gold'); };
/* aktive Lernzeit zählen (nur sichtbar) */
setInterval(() => { if (S && S.started && document.visibilityState === 'visible' && W.active) { W.log('sec', 15); } }, 15000);

/* ---------- Thema (Tag/Nacht) ---------- */
W.applyTheme = () => { const t = S.settings.theme; const h = new Date().getHours();
  const day = t === 'day' || (t === 'auto' && h >= 7 && h < 19);
  document.documentElement.dataset.theme = day ? 'day' : 'night';
  document.documentElement.style.setProperty('--fs', S.settings.fs || 1);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = day ? '#F5F3EE' : '#121D2E'; };
setInterval(() => S && W.applyTheme(), 60000);
/* v1.4: Tag/Nacht mit einem Tippen (wie in Riyad al-Fath) */
W.toggleTheme = () => { const now = document.documentElement.dataset.theme; S.settings.theme = now === 'night' ? 'day' : 'night'; W.save(); W.applyTheme(); };
/* v1.4: kleine Feier */
W.confetti = () => { const red = document.documentElement.hasAttribute('data-reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches; if (red) return;
  const box = document.createElement('div'); box.className = 'confetti'; const E = ['🎉', '⭐', '🐺', '🏆', '✨', '🇩🇪'];
  for (let i = 0; i < 28; i++) { const sp = document.createElement('span'); sp.textContent = E[i % E.length]; sp.style.left = Math.random() * 100 + '%'; sp.style.animationDelay = Math.random() * 0.8 + 's'; sp.style.fontSize = (16 + Math.random() * 16) + 'px'; box.appendChild(sp); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3600); };

/* ---------- Stimme: zuerst natürliche Audiodateien, sonst Gerätestimme ---------- */
let voices = [];
const loadVoices = () => { voices = (window.speechSynthesis && speechSynthesis.getVoices()) || []; };
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
W.voices = lang => voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
const PREF = { de: [/Katja.*Natural/i, /Conrad.*Natural/i, /Seraphina/i, /Florian/i, /Amala/i, /Natural/i, /Online/i, /Google/i, /Anna/i], ar: [/Hamed.*Natural/i, /Zariyah/i, /Amina/i, /Ismael/i, /Natural/i, /Online/i, /Google/i] };
const pickVoice = (lang, alt) => { const want = alt ? S.settings.voiceDe2 : (lang === 'de' ? S.settings.voiceDe : S.settings.voiceAr);
  const list = W.voices(lang); if (want) { const v = list.find(x => x.name === want); if (v) return v; }
  for (const re of PREF[lang] || []) { const v = list.filter(x => re.test(x.name)); if (v.length) return alt && v[1] ? v[1] : v[0]; } return list[alt ? 1 : 0] || list[0] || null; };
const AUD = new Audio(); AUD.preload = 'auto';
W.audioIndex = () => window.WOLF_AUDIO || {};
W.audioFile = (text, lang, voice) => { const idx = W.audioIndex(); const k = W.hash(lang + '|' + (voice || '') + '|' + text); return idx[k] ? 'audio/' + idx[k] : null; };
let speakToken = 0;
W.stopSpeak = () => { speakToken++; try { speechSynthesis.cancel(); } catch (e) {} try { AUD.pause(); } catch (e) {} };
/* say(text, 'de'|'ar', {rate, alt:true für zweite Stimme}) -> Promise */
W.say = (text, lang, o) => new Promise(res => {
  o = o || {}; const tok = speakToken; if (!text) return res();
  const voiceKey = o.alt ? 'B' : 'A';
  const f = W.audioFile(text, lang, voiceKey) || (o.alt ? W.audioFile(text, lang, 'A') : null);
  const rate = o.rate || (lang === 'de' ? S.settings.rate : S.settings.rateAr) || 1;
  if (f) { AUD.src = f; AUD.playbackRate = rate; AUD.onended = AUD.onerror = () => res(); AUD.play().catch(() => res()); return; }
  if (!window.speechSynthesis) return res();
  const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\/\s*/g, ', '));
  u.lang = lang === 'de' ? 'de-DE' : 'ar-SA'; const v = pickVoice(lang, o.alt); if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = rate; u.onend = u.onerror = () => res(); if (tok !== speakToken) return res(); speechSynthesis.speak(u);
  const guard = setTimeout(res, 2500 + String(text).length * 140); u.onend = u.onerror = () => { clearTimeout(guard); res(); };
});
W.wait = ms => new Promise(r => setTimeout(r, ms));
W.speakToken = () => speakToken;
/* Arabisch für Sprache säubern (erste Bedeutung) */
W.cleanAr = a => { const src = String(a || '').split('|')[0]; const alts = src.split(/\s*[\/؛;]\s*/); const ar = x => (x.replace(/\(.*?\)/g, '').replace(/ـ/g, '').match(/[ء-ي]/g) || []).length;
  let t = alts.find(x => ar(x) >= 2) || alts[0] || '';
  t = t.replace(/\(.*?\)/g, ' ').replace(/[()«»ـ…!?؟.,:"'„“”]/g, ' ').replace(/[A-Za-z][A-Za-z0-9\-]*/g, ' ').replace(/\s+/g, ' ').trim();
  return t || src.trim() || String(a || ''); };
W.cleanDe = w => String(w || '').replace(/\(.*?\)/g, '').replace(/…/g, '').trim();

/* ---------- Mikrofon: Spracherkennung + Aufnahme ---------- */
W.canListen = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
W.listen = (o) => new Promise((res) => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return res({ ok: false, err: 'nosupport', text: '' }); const r = new SR(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = !!(o && o.long);
  let out = []; let done = false; const fin = (x) => { if (done) return; done = true; res(x); };
  r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const alts = Array.from(e.results[i]).map(a => a.transcript); out.push(alts); } if (!(o && o.long)) { try { r.stop(); } catch (er) {} } };
  r.onerror = e => fin({ ok: false, err: e.error, text: '' });
  r.onend = () => fin({ ok: out.length > 0, text: out.map(a => a[0]).join(' '), alts: out.length ? out[out.length - 1] : [] });
  try { r.start(); } catch (e) { fin({ ok: false, err: 'start', text: '' }); }
  W._rec = r; if (o && o.maxMs) setTimeout(() => { try { r.stop(); } catch (e) {} }, o.maxMs); });
W.stopListen = () => { try { W._rec && W._rec.stop(); } catch (e) {} };
W.score = (target, heard) => { const alts = Array.isArray(heard) ? heard : [heard]; let best = 0; for (const h of alts) best = Math.max(best, W.sim(target, h)); return Math.round(best * 100); };
/* Aufnahme (Shadowing, Sprechminute) in IndexedDB */
let db = null;
const idb = () => db ? Promise.resolve(db) : new Promise((res, rej) => { const q = indexedDB.open('wolfsweg', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('recs', { keyPath: 'id' }); q.onsuccess = () => { db = q.result; res(db); }; q.onerror = () => rej(q.error); });
W.recSave = (rec) => idb().then(d => new Promise(r => { const t = d.transaction('recs', 'readwrite'); t.objectStore('recs').put(rec); t.oncomplete = r; }));
W.recList = () => idb().then(d => new Promise(r => { const out = []; const c = d.transaction('recs').objectStore('recs').openCursor();
  c.onsuccess = e => { const cur = e.target.result; if (cur) { out.push(cur.value); cur.continue(); } else r(out); }; }));
W.recDel = (id) => idb().then(d => new Promise(r => { const t = d.transaction('recs', 'readwrite'); t.objectStore('recs').delete(id); t.oncomplete = r; }));
W.recorder = async () => { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); const mr = new MediaRecorder(st); const ch = [];
  mr.ondataavailable = e => ch.push(e.data); const stopped = new Promise(r => mr.onstop = () => { st.getTracks().forEach(t => t.stop()); r(new Blob(ch, { type: mr.mimeType || 'audio/webm' })); });
  mr.start(); return { stop: () => { mr.stop(); return stopped; } }; };

/* ---------- Karten (SRS, wie Anki) ---------- */
/* Karte: id "w:<liste>:<i>:<typ>" typ: r=verstehen, p=sagen, l=hören, c=Lücke; "s:<satzId>:<typ>" für Sätze; "e:<n>" Fehlerheft */
W.card = id => S.srs[id];
W.addCard = (id, due) => { if (!S.srs[id]) { S.srs[id] = { due: due || W.todayKey(), ivl: 0, ease: 2.5, reps: 0, lapses: 0, seen: 0 }; W.save(); } };
const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
W.addDays = addDays;
W.preview = (id, g) => { const c = S.srs[id] || { ivl: 0, ease: 2.5, reps: 0 }; if (g === 1) return '10 د';
  let ivl = c.reps === 0 ? (g === 2 ? 1 : g === 3 ? 3 : 6) : Math.round(c.ivl * (g === 2 ? 1.2 : g === 3 ? c.ease : c.ease * 1.4)); ivl = Math.max(1, ivl);
  return ivl === 1 ? 'يوم' : ivl + ' أيام'; };
W.rate = (id, g) => { const c = S.srs[id] || (S.srs[id] = { due: W.todayKey(), ivl: 0, ease: 2.5, reps: 0, lapses: 0, seen: 0 }); c.seen++;
  if (g === 1) { c.lapses++; c.reps = 0; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = W.todayKey(); c.again = Date.now() + 10 * 60e3; }
  else { c.ivl = c.reps === 0 ? (g === 2 ? 1 : g === 3 ? 3 : 6) : Math.round(c.ivl * (g === 2 ? 1.2 : g === 3 ? c.ease : c.ease * 1.4)); c.ivl = Math.min(90, Math.max(1, c.ivl));   /* v1.3: spaetestens nach 3 Monaten wieder */
    c.ease = Math.max(1.3, c.ease + (g === 2 ? -0.15 : g === 4 ? 0.15 : 0)); c.reps++; c.due = addDays(W.todayKey(), c.ivl); delete c.again; }
  W.log('cards', 1); W.save(); return c; };
W.dueCards = () => { const t = W.todayKey(), now = Date.now(); return Object.keys(S.srs).filter(id => { const c = S.srs[id]; return c.due <= t && (!c.again || c.again <= now); })
  .sort((a, b) => (S.srs[a].due < S.srs[b].due ? -1 : 1)); };

/* ---------- Wörter ---------- */
W.words = () => (W.D.words || {});
W.word = (list, i) => ((W.words()[list] || [])[i]);
W.wid = (list, i) => list + ':' + i;
W.isKnown = (list, i) => !!S.known[W.wid(list, i)];
W.toggleKnown = (list, i) => { const k = W.wid(list, i); if (S.known[k]) delete S.known[k]; else S.known[k] = 1; W.save(); };
W.isHard = (list, i) => !!S.hard[W.wid(list, i)];
W.toggleHard = (list, i) => { const k = W.wid(list, i); if (S.hard[k]) delete S.hard[k]; else { S.hard[k] = 1; W.addCard('w:' + k + ':r'); } W.save(); };
const NOSUF = new Set('rose hose sport gehalt ring bank ball ente hase post test reis eier erde stift kunst karte wagen licht suche impfung probe flug kraft wahl leute liebe'.split(' ')); let EK = null;   /* v1.3: auch zusammengesetzte Nomen (Hauptbahnhof -> bahnhof) */
W.isHardP = (id) => !!(S.hardP || {})[id];
W.toggleHardP = (id) => { S.hardP = S.hardP || {}; if (S.hardP[id]) delete S.hardP[id]; else { S.hardP[id] = 1; W.addCard('s:' + id + ':r'); } W.save(); };
W.emoji = (de) => { const E = W.D.emoji || {}; const raw = W.cleanDe(de); const art = /^(der|die|das)\s+/i.test(raw); const base = raw.replace(/^(der|die|das)\s+/i, '').toLowerCase(); if (E[base]) return E[base];
  if (!art) return ''; if (!EK) EK = Object.keys(E).filter(k => k.length >= 4 && k.indexOf(' ') < 0 && !NOSUF.has(k)).sort((a, b) => b.length - a.length);
  for (const k of EK) if (base.length >= k.length + 3 && base.endsWith(k)) return E[k]; return ''; };

/* ---------- Einheitliche Hoer-Leiste (v1.3): Modus + Runden + Auswahl ---------- */
W.MODES = [['fast', '⚡ سريع'], ['normal', '▶ عادي'], ['slow', '🐢 بطيء'], ['auto', '✨ تلقائي'], ['think', '🧠 تفكير']];
W.ROUNDS = [1, 2, 3, 5, 0];   /* 0 = ∞ bis Stopp */
/* kind: 'new' | 'hard' | 'known' (true = new). تلقائي: neu = عادي, schwer = بطيء, bekannt = سريع */
W.modeFor = (kind) => { if (kind === true) kind = 'new'; if (kind === false || kind == null) kind = 'known'; const m = S.settings.mode || 'fast'; return m === 'auto' ? (kind === 'hard' ? 'slow' : kind === 'new' ? 'normal' : 'fast') : m; };
W.reps = (kind) => { const m = W.modeFor(kind); return m === 'slow' ? 3 : m === 'normal' ? 2 : 1; };
const modeLbl = () => (W.MODES.find(x => x[0] === (S.settings.mode || 'fast')) || W.MODES[0])[1];
const rndLbl = () => { const r = S.settings.rounds == null ? 1 : S.settings.rounds; return '🔁 ' + (r ? r : '∞'); };
W.playbar = (extra) => '<div class="pbar"><button class="btn gold" data-pb="play">▶ استمع</button><button class="btn" data-pb="stop" aria-label="إيقاف">⏸</button>'
  + '<button class="pill" data-pb="mode" title="طريقة التكرار">' + modeLbl() + '</button><button class="pill" data-pb="rounds" title="عدد الدورات">' + rndLbl() + '</button>'
  + (extra || '') + '<button class="pill gold" data-pb="sel" hidden>▶ المختار (<b>0</b>)</button></div>';
/* Runden-Schleife: fn(round) gibt false zurueck, wenn gestoppt */
W.loopRounds = async (fn) => { const tok = W.speakToken(); const R = S.settings.rounds == null ? 1 : S.settings.rounds;
  for (let r = 0; R === 0 || r < R; r++) { if (W.speakToken() !== tok) return false; const ok = await fn(r); if (ok === false || W.speakToken() !== tok) return false; await W.wait(600); }
  return true; };
/* bindet eine Leiste; opt.play(selectedOnly) startet, opt.sel() liefert Anzahl ausgewaehlt */
W.bindPlaybar = (el, opt) => { const bar = W.$('.pbar', el); if (!bar) return {};
  const upd = () => { const n = opt.sel ? opt.sel() : 0; const b = W.$('[data-pb="sel"]', bar); if (b) { b.hidden = !n; W.$('b', b).textContent = n; } };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-pb]'); if (!b) return; const a = b.dataset.pb;
    if (a === 'play') { W.stopSpeak(); setTimeout(() => opt.play(false), 120); }
    if (a === 'sel') { W.stopSpeak(); setTimeout(() => opt.play(true), 120); }
    if (a === 'stop') { W.stopSpeak(); opt.stop && opt.stop(); }
    if (a === 'mode') { const i = W.MODES.findIndex(x => x[0] === (S.settings.mode || 'fast')); S.settings.mode = W.MODES[(i + 1) % W.MODES.length][0]; b.textContent = modeLbl(); W.save(); W.toast((opt.help || modeHelp)[S.settings.mode]); }
    if (a === 'rounds') { const r = S.settings.rounds == null ? 1 : S.settings.rounds; const i = W.ROUNDS.indexOf(r); S.settings.rounds = W.ROUNDS[(i + 1) % W.ROUNDS.length]; b.textContent = rndLbl(); W.save(); W.toast(S.settings.rounds ? 'تُعاد القائمة ' + S.settings.rounds + ' مرات' : 'تُعاد بلا توقف حتى تضغط ⏸'); } });
  upd(); return { upd }; };
const modeHelp = { fast: '⚡ سريع: ألماني ← عربي ← ألماني', normal: '▶ عادي: ألماني ×2 ← عربي ← توقف قصير (قلها) ← ألماني', slow: '🐢 بطيء: ألماني ×3 ← عربي ← توقف (قلها) ← ألماني', auto: '✨ تلقائي: الجديد عادي، الصعب ⭐ بطيء، المعروف سريع', think: '🧠 تفكير: عربي ← توقف (قلها أنت) ← ألماني ×2' };
W.modeHelp = modeHelp;
/* ein Eintrag nach Modus: DE×n → AR → DE */
W.sayItem = async (de, ar, kind, o) => { const tok = W.speakToken(); let m = W.modeFor(kind); if (m === 'think' && !ar) m = 'normal'; const ok = () => W.speakToken() === tok;
  if (m === 'think') { await W.say(ar, 'ar'); await W.wait(2500); if (!ok()) return false; await W.say(de, 'de', o); await W.wait(400); if (!ok()) return false; await W.say(de, 'de', o); await W.wait(500); return ok(); }
  const n = m === 'slow' ? 3 : m === 'normal' ? 2 : 1;
  for (let k = 0; k < n; k++) { await W.say(de, 'de', o); await W.wait(250); if (!ok()) return false; }
  if (ar) { await W.say(ar, 'ar'); await W.wait(m === 'fast' ? 200 : 1500); if (!ok()) return false; await W.say(de, 'de', o); }   /* عادي/بطيء: 2 s Pause zum Selbst-Sagen */
  await W.wait(450); return ok(); };

/* ---------- Router ---------- */
W.screen = (name, fn) => { W.screens[name] = fn; };
W.go = (h) => { location.hash = h; };
W.route = () => { W.stopSpeak(); W.stopListen(); const h = location.hash.replace(/^#\/?/, '') || 'home'; const parts = h.split('/');
  let name = parts[0]; const args = parts.slice(1).map(decodeURIComponent);
  if (!S.started && name !== 'settings' && name !== 'account') name = 'welcome';
  const fn = W.screens[name] || W.screens.home; const main = W.$('#main'); main.innerHTML = '';
  const wrap = document.createElement('div'); wrap.className = 'wrap'; main.appendChild(wrap); W.active = true;
  W.$$('#nav a,#side a').forEach(a => a.classList.toggle('on', a.dataset.tab === (W.TAB[name] || name)));
  try { fn(wrap, ...args); } catch (e) { console.error(e); wrap.innerHTML = '<div class="card">حدث خطأ في هذه الشاشة: ' + esc(e.message) + '</div>'; }
  window.scrollTo(0, 0); };
W.TAB = { help: 'me', home: 'home', task: 'home', journey: 'journey', lib: 'lib', words: 'lib', review: 'lib', cards: 'lib', story: 'lib', stories: 'lib', phrases: 'lib', sounds: 'lib', numbers: 'lib', grammar: 'lib', speak: 'lib', reading: 'lib', writing: 'lib', partner: 'lib', search: 'lib', sim: 'lib', quick: 'lib', minute: 'lib', interview: 'job', me: 'me', settings: 'me', errors: 'me', report: 'me', test: 'me' };
W.back = (label, to) => '<div class="row" style="margin-bottom:10px"><a class="icon-btn" href="#/' + (to || 'home') + '" aria-label="رجوع">' + W.ICONS.back + '</a><div class="big">' + esc(label) + '</div></div>';
W.modal = (html) => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="sheet">' + html + '</div>';
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }); document.body.appendChild(m); return m; };
W.ring = (pct, size, label) => { const r = 42, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, pct)) * c;
  return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" role="img" aria-label="' + Math.round(pct * 100) + '%"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="#F2B134" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + d.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">' + (label || Math.round(pct * 100) + '%') + '</text></svg>'; };

/* ---------- Start ---------- */
W.start = () => { W.load(); W.applyTheme();
  const nav = [['home', 'اليوم', 'home'], ['journey', 'الرحلة', 'path'], ['lib', 'المكتبة', 'lib'], ['interview', 'المقابلة', 'job'], ['me', 'أنا', 'me']];
  const links = nav.map(n => '<a href="#/' + n[0] + '" data-tab="' + n[0] + '">' + W.ICONS[n[2]] + '<span>' + n[1] + '</span></a>').join('');
  document.body.innerHTML = '<div class="flag" aria-hidden="true"><i></i><i></i><i></i></div><div id="app"><aside id="side"><div class="brand"><span style="width:38px;height:38px;display:inline-block">' + W.ICONS.wolf + '</span><div><div class="de">Wolfsweg</div><div class="tiny mut">طريق الذئب</div></div></div>' + links + '</aside><main id="main"></main></div><nav id="nav">' + links + '</nav>';
  window.addEventListener('hashchange', W.route); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { W.saveNow(true); if (W.sync) W.sync.flush(); } else if (W.sync) W.sync.pull(); });
  if (W.coach && S.started) W.coach.advance();
  W.route(); if (W.sync) W.sync.pull();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {}); };
})();
