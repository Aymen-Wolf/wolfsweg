/* رياض الفتح – تطبيق مكتبة الإمام */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V = $('#view');
const CAT = { tafsir: 'التفسير وأحكام القرآن', hadith: 'الحديث', sharh: 'شروح الحديث', fiqh: 'الفقه المالكي' };
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let BOOKS = [], QURAN = null, ADHKAR = null, worker = null;

/* ---------- Speicher ---------- */
const SYNCK = ['docs', 'notes', 'fav'], kid = x => x.id || (x.b + '_' + x.i);
const S = {
  get(k, d) { try { const v = localStorage.getItem('riyad_' + k); return v ? JSON.parse(v) : d } catch (e) { return d } },
  raw(k, v) { try { localStorage.setItem('riyad_' + k, JSON.stringify(v)) } catch (e) { toast('تعذّر الحفظ: المساحة ممتلئة') } },
  set(k, v) {
    if (SYNCK.includes(k)) { // Änderungszeit pro Eintrag + gelöschte merken (für die Synchronisierung)
      const old = new Map(S.get(k, []).map(x => [kid(x), x])), now = Date.now(), del = S.get('del', {}); let ch = false;
      v.forEach(x => { const o = old.get(kid(x)); if (!o || JSON.stringify(Object.assign({}, o, { up: 0 })) !== JSON.stringify(Object.assign({}, x, { up: 0 }))) { x.up = now; ch = true } old.delete(kid(x)) });
      old.forEach((x, id) => { del[k + ':' + id] = now; ch = true });
      if (ch) { S.raw('del', del); window.Cloud && Cloud.dirty() }
    }
    S.raw(k, v);
  }
};
const cfg = Object.assign({ fs: 19, theme: 'auto', riwaya: 'w', reciter: 'warsh/warsh_yassin_al_jazaery_64kbps', lat: 35.1899, lng: -0.6309, tz: 1, city: 'سيدي بلعباس', off: [0, 0, 0, 0, 0, 0], scope: null }, S.get('cfg', {}));
const saveCfg = () => S.set('cfg', cfg);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Hilfen ---------- */
function toast(t, ms = 2200) { const el = $('#toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms) }
function sheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').classList.remove('hidden') }
function closeSheet() { $('#sheet').classList.add('hidden') }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet() });
function applyTheme() {
  let t = cfg.theme; if (t === 'auto') { const h = new Date().getHours(); t = (h >= 7 && h < 19) ? 'day' : 'night' }
  document.documentElement.dataset.theme = t; document.documentElement.style.setProperty('--fs', cfg.fs + 'px');
}
$('#themeBtn').onclick = () => { cfg.theme = document.documentElement.dataset.theme === 'night' ? 'day' : 'night'; saveCfg(); applyTheme() };
const normAr = s => s.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
function hlRe(terms) {
  const D = '[\\u064B-\\u065F\\u0670\\u0640\\u06D6-\\u06ED]*';
  const map = { 'ا': '[اأإآٱ]', 'ه': '[هة]', 'ي': '[يىئ]', 'و': '[وؤ]' };
  const parts = terms.filter(Boolean).map(t => [...t].map(c => (map[c] || c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) + D).join(''));
  return parts.length ? new RegExp('(' + parts.join('|') + ')', 'g') : null;
}
const hl = (text, re) => re ? E(text).replace(re, '<mark>$1</mark>') : E(text);
function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('نُسخ ✓')).catch(() => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); toast('نُسخ ✓') }) }
const bookById = id => BOOKS.find(b => b.id === id);
const srcText = (b, v, p) => `${b.title} – ${b.author}${b.vols > 1 ? ` – ج${AR(v)}` : ''} – ص${AR(p)}`;

/* ---------- Bücher laden (Cache) ---------- */
const bookCache = new Map();
async function getBook(id) {
  if (bookCache.has(id)) return bookCache.get(id);
  const r = await fetch('books/' + id + '.json'); if (!r.ok) throw new Error('offline');
  const d = await r.json(); bookCache.clear(); bookCache.set(id, d); return d;
}
async function isCached(id) { try { const c = await caches.open('riyad-books'); return !!(await c.match('books/' + id + '.json')) } catch (e) { return false } }
async function downloadBook(id, bar) {
  const c = await caches.open('riyad-books'); const r = await fetch('books/' + id + '.json', { cache: 'reload' });
  if (!r.ok) throw new Error('net'); await c.put('books/' + id + '.json', r.clone()); if (bar) bar.style.width = '100%'; return true;
}


/* ---------- Speicherung im Google-Konto (Firebase, gleiches Projekt wie Wolfsweg) ---------- */
const Cloud = (() => {
  const C = () => window.WOLF_FIREBASE || {}, ON = () => !!(C().apiKey && C().projectId), SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', PART = 300000;
  let fbP = null, busy = false, t = null, again = false;
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.appendChild(s) });
  const fb = () => fbP || (fbP = (async () => {
    if (!window.firebase) { await add(SDK + 'firebase-app-compat.js'); await add(SDK + 'firebase-auth-compat.js') }
    if (!firebase.apps.length) firebase.initializeApp({ apiKey: C().apiKey, authDomain: C().authDomain || C().projectId + '.firebaseapp.com', projectId: C().projectId });
    const auth = firebase.auth(); await new Promise(ok => { const off = auth.onAuthStateChanged(() => { off(); ok() }) }); return auth;
  })().catch(e => { fbP = null; throw e }));
  const user = () => S.get('user', null);
  async function tok() { const u = (await fb()).currentUser; if (!u) { S.raw('user', null); throw new Error('nologin') } return { uid: u.uid, id: await u.getIdToken() } }
  const url = (a, d) => `https://firestore.googleapis.com/v1/projects/${C().projectId}/databases/(default)/documents/users/${a.uid}/riyad/${d}`;
  async function req(m, u, a, body) { const r = await fetch(u, { method: m, headers: { Authorization: 'Bearer ' + a.id, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); if (r.status === 404) return null; const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'http ' + r.status); return j }
  async function down(a) { const m = await req('GET', url(a, 'meta'), a); if (!m) return null; const n = +m.fields.n.integerValue; let s = ''; for (let i = 0; i < n; i++) s += (await req('GET', url(a, 'p' + i), a)).fields.d.stringValue; return JSON.parse(s) }
  async function up(a, st) { const s = JSON.stringify(st), n = Math.max(1, Math.ceil(s.length / PART)); for (let i = 0; i < n; i++) await req('PATCH', url(a, 'p' + i), a, { fields: { d: { stringValue: s.slice(i * PART, (i + 1) * PART) } } }); await req('PATCH', url(a, 'meta'), a, { fields: { n: { integerValue: String(n) }, at: { integerValue: String(Date.now()) } } }) }
  const localSt = () => ({ docs: S.get('docs', []), notes: S.get('notes', []), fav: S.get('fav', []), del: S.get('del', {}) });
  function merge(L, R) {
    const del = Object.assign({}, R.del || {}); Object.entries(L.del || {}).forEach(([k, v]) => { if (!(del[k] >= v)) del[k] = v });
    const out = { del };
    SYNCK.forEach(k => { const m = new Map(); [...(R[k] || []), ...(L[k] || [])].forEach(x => { const id = kid(x), o = m.get(id); if (!o || (x.up || 0) >= (o.up || 0)) m.set(id, x) }); out[k] = [...m.values()].filter(x => !(del[k + ':' + kid(x)] > (x.up || 0))).sort((x, y) => (y.up || 0) - (x.up || 0)) });
    return out;
  }
  async function sync(quiet) {
    if (!ON() || !user() || !navigator.onLine) return false; if (busy) { again = true; return false } busy = true;
    try { const a = await tok(), R = await down(a), L = localSt(), M = R ? merge(L, R) : L; const same = R && JSON.stringify(M) === JSON.stringify(R);
      const changedLocal = JSON.stringify(M) !== JSON.stringify(L);
      if (changedLocal) { SYNCK.forEach(k => S.raw(k, M[k])); S.raw('del', M.del) }
      if (!same) await up(a, M); S.raw('synced', Date.now());
      if (changedLocal && !quiet) { const h = location.hash.split('/')[0]; if (!/#doc|#note/.test(h)) route() }
      return true;
    } catch (e) { console.warn('sync', e.message); return false } finally { busy = false; if (again) { again = false; setTimeout(() => sync(true), 1000) } }
  }
  return {
    on: ON, user, sync,
    dirty() { if (!ON() || !user()) return; clearTimeout(t); t = setTimeout(() => sync(true), 4000) },
    async login() {
      const auth = await fb(), p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); let r;
      try { r = await auth.signInWithPopup(p) } catch (e) { if (/popup-blocked|operation-not-supported|web-storage/.test(e.code || '')) { sessionStorage.setItem('riyad_redirect', '1'); await auth.signInWithRedirect(p); return } throw e }
      S.raw('user', { email: r.user.email, name: r.user.displayName || '' }); await sync();
    },
    async back() { if (!ON() || !sessionStorage.getItem('riyad_redirect')) return; sessionStorage.removeItem('riyad_redirect'); try { const auth = await fb(), r = await auth.getRedirectResult(); if (r && r.user) { S.raw('user', { email: r.user.email, name: r.user.displayName || '' }); await sync(); toast('✓ رُبط الحساب') } } catch (e) { toast('تعذّر الدخول') } },
    async logout() { await sync(true); try { await (await fb()).signOut() } catch (e) { } S.raw('user', null) },
    err(e) { const c = (e && (e.code || e.message)) || ''; return /popup-closed|cancelled/.test(c) ? 'لم يُختر حساب' : c === 'offline' ? 'لا يوجد إنترنت' : /unauthorized-domain/.test(c) ? 'الرابط غير مسموح في Firebase' : 'تعذّر الدخول: ' + c }
  };
})();
window.Cloud = Cloud;
function cloudCard() {
  if (!Cloud.on()) return `<div class="card"><b>☁️ الحفظ الدائم</b><div class="mut">غير مُعدّ بعد.</div></div>`;
  const u = Cloud.user(), s = S.get('synced', 0);
  return u ? `<div class="card"><b>☁️ الحفظ الدائم: مربوط ✓</b><div class="mut">${E(u.email)} · تُحفظ خطبك ودروسك ومسائلك في حسابك تلقائياً${s ? ' · آخر حفظ: ' + E(new Date(s).toLocaleString('ar-DZ', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })) : ''}</div><div class="row" style="margin-top:8px"><button class="btn s" id="csy">مزامنة الآن</button><button class="btn s o" id="clo">خروج من الحساب</button></div></div>`
    : `<div class="card"><b>☁️ الحفظ الدائم</b><div class="mut">اربط التطبيق بحساب Google مرة واحدة، فتُحفظ خطبك ودروسك ومسائلك في حسابك وتبقى ولو حُذف التطبيق أو تغيّر الهاتف.</div><button class="btn gold" id="cli" style="margin-top:8px">ربط بحساب Google</button></div>`;
}
function bindCloud(after) {
  const l = $('#cli'), y = $('#csy'), o = $('#clo');
  l && (l.onclick = async () => { l.disabled = true; l.textContent = 'جارٍ…'; try { await Cloud.login(); toast('✓ رُبط الحساب وحُفظت بياناتك'); } catch (e) { toast(Cloud.err(e), 4000) } after() });
  y && (y.onclick = async () => { y.textContent = 'جارٍ…'; toast(await Cloud.sync() ? 'حُفظ ✓' : 'تعذّر: تحقّق من الإنترنت'); after() });
  o && (o.onclick = async () => { if (!confirm('الخروج من الحساب؟ تبقى بياناتك في الجهاز وفي الحساب.')) return; await Cloud.logout(); after() });
}

/* ---------- Navigation ---------- */
const NAV = [['home', '🏠', 'الرئيسية'], ['search', '🔎', 'البحث'], ['lib', '📚', 'المكتبة'], ['quran', '📖', 'القرآن'], ['work', '🕌', 'خطبي ودروسي'], ['more', '☰', 'المزيد']];
function navHtml() { const h = location.hash.split('/')[0].slice(1) || 'home'; return NAV.map(([k, i, t]) => `<a href="#${k}" class="${h === k ? 'on' : ''}"><i>${i}</i>${t}</a>`).join('') }
function route() {
  $('#tabs').innerHTML = navHtml(); $('#side').innerHTML = navHtml(); window.speechSynthesis && speechSynthesis.cancel();
  const [r, ...a] = location.hash.slice(1).split('/').map(decodeURIComponent);
  const f = { home, search: viewSearch, lib: viewLib, book: viewBook, read: viewRead, quran: viewQuran, sura: viewSura, work: viewWork, doc: viewDoc, adhkar: viewAdhkar, zikr: viewZikr, notes: viewNotes, note: viewNote, fav: viewFav, settings: viewSettings, about: viewAbout, more: viewMore, prayer: viewPrayer }[r || 'home'] || home;
  window.scrollTo(0, 0); f(...a);
}
window.addEventListener('hashchange', route);

/* ---------- Gebetszeiten ---------- */
const WIL=[['أدرار',27.87,-0.29],['الشلف',36.165,1.334],['الأغواط',33.80,2.865],['أم البواقي',35.877,7.113],['باتنة',35.556,6.174],['بجاية',36.755,5.084],['بسكرة',34.85,5.728],['بشار',31.617,-2.215],['البليدة',36.47,2.83],['البويرة',36.375,3.902],['تمنراست',22.785,5.523],['تبسة',35.404,8.124],['تلمسان',34.878,-1.315],['تيارت',35.371,1.317],['تيزي وزو',36.712,4.046],['الجزائر',36.754,3.059],['الجلفة',34.673,3.263],['جيجل',36.82,5.766],['سطيف',36.19,5.41],['سعيدة',34.83,0.151],['سكيكدة',36.876,6.909],['سيدي بلعباس',35.1899,-0.6309],['عنابة',36.9,7.766],['قالمة',36.462,7.426],['قسنطينة',36.365,6.615],['المدية',36.264,2.753],['مستغانم',35.931,0.089],['المسيلة',35.706,4.542],['معسكر',35.398,0.14],['ورقلة',31.949,5.325],['وهران',35.697,-0.633],['البيض',33.683,1.02],['إليزي',26.483,8.467],['برج بوعريريج',36.073,4.761],['بومرداس',36.766,3.477],['الطارف',36.767,8.313],['تندوف',27.674,-8.147],['تيسمسيلت',35.607,1.811],['الوادي',33.368,6.867],['خنشلة',35.436,7.143],['سوق أهراس',36.286,7.951],['تيبازة',36.589,2.447],['ميلة',36.45,6.264],['عين الدفلى',36.265,1.968],['النعامة',33.267,-0.317],['عين تموشنت',35.297,-1.14],['غرداية',32.49,3.673],['غليزان',35.737,0.556],['تيميمون',29.263,0.231],['برج باجي مختار',21.328,0.95],['أولاد جلال',34.42,5.06],['بني عباس',30.13,-2.17],['عين صالح',27.197,2.483],['عين قزام',19.567,5.767],['تقرت',33.1,6.067],['جانت',24.554,9.484],['المغير',33.95,5.92],['المنيعة',30.583,2.883]];
function nearWil(lat,lng){let best=0,bd=1e9;WIL.forEach((w,k)=>{const d=(w[1]-lat)**2+((w[2]-lng)*Math.cos(lat*Math.PI/180))**2;if(d<bd){bd=d;best=k}});return WIL[best][0]}
function autoLoc(force){if(!cfg.auto&&!force)return;if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(p=>{cfg.lat=p.coords.latitude;cfg.lng=p.coords.longitude;cfg.tz=-new Date().getTimezoneOffset()/60;cfg.city=nearWil(cfg.lat,cfg.lng)+' (موقعي)';saveCfg();const h=location.hash.slice(1).split('/')[0];if(!h||h==='home'||h==='prayer')route();else if(h==='settings')viewSettings()},()=>{force&&toast('لم يُسمح بالموقع. فعّله من إعدادات المتصفح')},{maximumAge:3600000,timeout:15000})}

const PN = ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء'], PK = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
function prayerToday(d = new Date()) {
  const t = Prayer.times(d, cfg.lat, cfg.lng, cfg.tz); return PK.map((k, i) => t[k] + (cfg.off[i] || 0) / 60);
}
function prayerHtml() {
  const t = prayerToday(), now = new Date(), h = now.getHours() + now.getMinutes() / 60; let nx = t.findIndex((x, i) => i !== 1 && x > h); if (nx < 0) nx = 0;
  return `<div class="pt">${t.map((x, i) => `<div class="${i === nx ? 'next' : ''}"><span>${PN[i]}</span><b>${Prayer.fmt(x)}</b></div>`).join('')}</div>`;
}

/* ---------- Startseite ---------- */
function home() {
  const last = S.get('last', null), d = new Date();
  const hij = (() => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d) } catch (e) { return '' } })();
  V.innerHTML = `
  <div class="card"><div class="row"><div class="grow"><h3 style="margin:0">مواقيت الصلاة – ${E(cfg.city)}</h3><div class="mut">${E(d.toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long' }))} · ${E(hij)}</div></div><a class="btn s o" href="#prayer">المزيد</a></div><div style="margin-top:10px">${prayerHtml()}</div></div>
  <div class="card"><form class="search" onsubmit="event.preventDefault();location.hash='#search/'+encodeURIComponent(this.q.value)"><input name="q" type="search" placeholder="ابحث عن مسألة في كل الكتب… مثلاً: المسح على الخفين"><button class="btn">بحث</button></form></div>
  ${last ? `<div class="card"><div class="mut">تابع القراءة</div><a class="item" href="#read/${last.b}/${last.i}"><b>${E(last.t)}</b><div class="mut">${E(last.s)}</div></a></div>` : ''}
  ${Cloud.on() && !Cloud.user() && !S.get('cloudHint', 0) ? cloudCard() : ''}
  <div class="tiles">
    <div class="tile" onclick="location.hash='#work/k'"><i>🕌</i><b>خطبي</b></div>
    <div class="tile" onclick="location.hash='#work/d'"><i>📝</i><b>دروسي</b></div>
    <div class="tile" onclick="location.hash='#quran'"><i>📖</i><b>المصحف</b></div>
    <div class="tile" onclick="location.hash='#adhkar'"><i>📿</i><b>الأذكار</b></div>
    <div class="tile" onclick="location.hash='#lib'"><i>📚</i><b>المكتبة</b></div>
    <div class="tile" onclick="location.hash='#notes'"><i>🗂️</i><b>دفتر المسائل</b></div>
    <div class="tile" onclick="location.hash='#fav'"><i>⭐</i><b>المفضّلة</b></div>
    <div class="tile" onclick="location.hash='#settings'"><i>⚙️</i><b>الإعدادات</b></div>
  </div>
  <div class="orn"></div><p class="mut" style="text-align:center">«من يرد الله به خيرًا يفقّهه في الدين» – متفق عليه</p>`;
  bindCloud(home); setupHint();
}
async function setupHint() {
  const core = BOOKS.filter(b => b.core); let miss = [];
  for (const b of core) if (!(await isCached(b.id))) miss.push(b);
  if (!miss.length || !navigator.onLine) return;
  const el = document.createElement('div'); el.className = 'card';
  el.innerHTML = `<b>تجهيز المكتبة للعمل بدون إنترنت</b><div class="mut">يُحمَّل الآن ${AR(miss.length)} من الكتب الأساسية مرة واحدة فقط.</div><div class="prog" style="margin-top:8px"><i></i></div><div class="mut" id="dlt"></div>`;
  V.prepend(el); const bar = $('i', el);
  for (let k = 0; k < miss.length; k++) { $('#dlt') && ($('#dlt').textContent = miss[k].title); try { await downloadBook(miss[k].id) } catch (e) { } bar.style.width = ((k + 1) / miss.length * 100) + '%' }
  el.innerHTML = '<b>✓ الكتب الأساسية جاهزة بدون إنترنت</b>';
}

/* ---------- Suche ---------- */
let lastSearch = { q: '', res: {}, terms: [] };
function scopeIds() { return cfg.scope && cfg.scope.length ? cfg.scope : BOOKS.filter(b => b.core).map(b => b.id) }
function viewSearch(q = '', only = '') {
  const ids = only ? only.split(',') : scopeIds();
  V.innerHTML = `<h2>البحث في الكتب</h2>
  <form class="search" id="sf"><input id="q" type="search" value="${E(q)}" placeholder="اكتب المسألة أو كلمات منها"><button class="btn">بحث</button></form>
  <div class="mut" style="margin-top:6px">نصيحة: اكتب كلمتين أو ثلاثاً من المسألة. ولعبارة كما هي ضعها بين «» مثل: «لا صلاة لمن لم يقرأ»</div>
  <div class="row" style="margin-top:8px"><span class="mut grow">البحث في: ${AR(ids.length)} كتاب</span><button class="btn s o" id="scopeBtn">اختيار الكتب</button></div>
  <div id="sres"></div>`;
  $('#sf').onsubmit = e => { e.preventDefault(); const v = $('#q').value.trim(); if (v) location.hash = '#search/' + encodeURIComponent(v) + (only ? '/' + only : '') };
  $('#scopeBtn').onclick = scopeSheet;
  if (q) runSearch(q, ids);
}
function scopeSheet() {
  const cur = new Set(scopeIds());
  sheet(`<h3>اختر الكتب التي يبحث فيها</h3><div class="row"><button class="btn s o" data-a="core">الأساسية</button><button class="btn s o" data-a="all">الكل</button><button class="btn s o" data-a="none">لا شيء</button></div>
  ${Object.keys(CAT).map(c => `<h3 style="margin-top:12px">${CAT[c]}</h3>` + BOOKS.filter(b => b.cat === c).map(b => `<label class="item row"><input type="checkbox" value="${b.id}" ${cur.has(b.id) ? 'checked' : ''}><span class="grow"><b>${E(b.title)}</b><div class="mut">${E(b.author)}</div></span></label>`).join('')).join('')}
  <button class="btn" style="width:100%;margin-top:10px" id="scOk">حفظ</button><div class="mut" style="margin-top:6px">البحث في الكتب الكبيرة كلها قد يأخذ دقيقة على الهاتف.</div>`);
  $$('[data-a]').forEach(b => b.onclick = () => $$('#sheetBody input[type=checkbox]').forEach(x => x.checked = b.dataset.a === 'all' || (b.dataset.a === 'core' && bookById(x.value).core)));
  $('#scOk').onclick = () => { cfg.scope = $$('#sheetBody input:checked').map(x => x.value); saveCfg(); closeSheet(); route() };
}
function runSearch(q, ids) {
  if (!worker) worker = new Worker('search.worker.js');
  const box = $('#sres'), sid = uid(); lastSearch = { q, res: {}, terms: [], ids };
  box.innerHTML = `<div class="card"><div class="mut" id="sst">جارٍ البحث…</div><div class="prog"><i id="sbar"></i></div></div><div id="sgroups"></div>`;
  let n = 0;
  worker.onmessage = e => {
    const m = e.data; if (m.id !== sid) return;
    if (m.done) { lastSearch.terms = m.terms || []; const t = m.total || 0; $('#sst') && ($('#sst').innerHTML = t ? `وُجدت ${AR(t)} نتيجة في ${AR(Object.keys(lastSearch.res).length)} كتاب` : 'لا نتائج. جرّب كلمات أقلّ أو صيغة أخرى للكلمة.'); $('#sbar') && ($('#sbar').style.width = '100%'); renderGroups(); $('#sres') && $('#sres').insertAdjacentHTML('beforeend', webBox(q, !t)); return }
    n++; $('#sbar') && ($('#sbar').style.width = (n / ids.length * 100) + '%');
    if (m.missing) { lastSearch.res[m.book] = { missing: true }; renderGroups(); return }
    if (m.count) { lastSearch.res[m.book] = m; renderGroups() }
  };
  worker.postMessage({ q, books: ids, id: sid, max: 400 });
}
function renderGroups() {
  const g = $('#sgroups'); if (!g) return; const re = hlRe(lastSearch.terms.length ? lastSearch.terms : normAr(lastSearch.q).split(/\s+/));
  g.innerHTML = Object.entries(lastSearch.res).sort((x, y) => (y[1].best || 0) - (x[1].best || 0) || (y[1].count || 0) - (x[1].count || 0)).map(([id, m]) => {
    const b = bookById(id); if (m.missing) return `<div class="card"><b>${E(b.title)}</b><div class="mut">هذا الكتاب لم يُحمَّل بعد ولا يوجد إنترنت. حمّله من المكتبة.</div></div>`;
    return `<div class="card"><div class="row"><div class="grow"><b style="font-family:var(--f);font-size:18px">${E(b.title)}</b><div class="mut">${E(b.author)}</div></div><span class="badge">${AR(m.count)}${m.more ? '+' : ''}</span></div>
    ${m.hits.map(h => `<div class="res"><div class="src">${b.vols > 1 ? 'ج' + AR(h.v) + ' · ' : ''}ص${AR(h.p)}${h.sc === 3 ? ' · <span class="badge">مطابقة تامة</span>' : h.sc === 2 ? ' · <span class="badge">قريبة</span>' : ''}</div><div class="tx">${hl(h.snip, re)}</div><div class="row"><a class="btn s o" href="#read/${id}/${h.i}/${encodeURIComponent(lastSearch.q)}">افتح الصفحة</a><button class="btn s o" onclick="addToDocSheet('${id}',${h.i})">➕ إلى خطبة/درس</button><button class="btn s o" onclick="favPage('${id}',${h.i})">⭐</button></div></div>`).join('')}
    ${m.count > 60 ? `<div class="mut" style="padding-top:8px">تظهر أول ٦٠ نتيجة. للمزيد اجعل البحث أدقّ.</div>` : ''}</div>`;
  }).join('');
}


/* ---------- Suche im Internet ---------- */
function webBox(q, empty) {
  const e = encodeURIComponent, g = s => 'https://www.google.com/search?q=' + e(q + ' ' + s);
  const ask = 'أجب على المذهب المالكي أولاً ثم اذكر الخلاف إن وُجد، واذكر لكل قول مصدره (الكتاب والمؤلف والجزء والصفحة)، ولا تذكر حديثاً إلا مع تخريجه ودرجته، وقل «لا أعلم» إن لم تتأكد. المسألة: ' + q;
  return `<div class="card"><b>${empty ? 'لم تجد المسألة؟' : 'تريد المزيد؟'} ابحث في الإنترنت</b><div class="row" style="margin-top:8px">
  <a class="btn s o" target="_blank" rel="noopener" href="${g('site:shamela.ws')}">📚 المكتبة الشاملة</a>
  <a class="btn s o" target="_blank" rel="noopener" href="https://dorar.net/hadith/search?q=${e(q)}">📜 الدرر السنية (الأحاديث)</a>
  <a class="btn s o" target="_blank" rel="noopener" href="${g('(site:shamela.ws OR site:dorar.net OR site:islamweb.net OR site:binbaz.org.sa OR site:marw.dz)')}">🔎 Google في مواقع العلم</a>
  <a class="btn s o" target="_blank" rel="noopener" href="https://chatgpt.com/?q=${e(ask)}">💬 ChatGPT</a></div>
  <div class="mut" style="margin-top:6px">تنبيه: ChatGPT قد يخطئ في العزو والأحاديث. تحقّق من كل نقل في الكتب قبل أن تنقله في خطبة أو درس.</div></div>`;
}

/* ---------- Bibliothek ---------- */
async function viewLib() {
  V.innerHTML = `<h2>المكتبة</h2><div class="mut">اضغط على كتاب لفتحه. الكتب التي عليها ✓ تعمل بدون إنترنت.</div>` + Object.keys(CAT).map(c => `<h3 style="margin-top:16px">${CAT[c]}</h3><div class="card list">` + BOOKS.filter(b => b.cat === c).map(b => `<a class="item" href="#book/${b.id}"><div class="row"><div class="grow"><b>${E(b.title)}</b>${b.core ? '<span class="badge">أساسي</span>' : ''}<div class="mut">${E(b.author)} · ${b.vols > 1 ? AR(b.vols) + ' أجزاء · ' : ''}${AR(Math.round(b.size / 1e6))} م.ب</div></div><span id="c_${b.id}" class="mut"></span></div></a>`).join('') + '</div>').join('') + `<div class="card"><b>📁 كتبي الخاصة</b><div class="mut">«الفقه المالكي وأدلّته» و«عارضة الأحوذي»: تُضاف قريباً في مكان خاص بك.</div></div>`;
  for (const b of BOOKS) { const el = $('#c_' + b.id); if (el && await isCached(b.id)) el.textContent = '✓' }
}
async function viewBook(id) {
  const b = bookById(id); if (!b) return home();
  V.innerHTML = `<h2>${E(b.title)}</h2><div class="mut">${E(b.author)}${b.pub ? ' · ' + E(b.pub) : ''}</div><div class="card" id="bk">جارٍ الفتح…<div class="prog"><i style="width:40%"></i></div></div>`;
  let d; try { d = await getBook(id); await downloadBook(id).catch(() => { }) } catch (e) { $('#bk').innerHTML = 'يحتاج هذا الكتاب إنترنت لأول مرة فقط.'; return }
  const vols = [...new Set(d.pages.map(p => p[0]))];
  $('#bk').outerHTML = `<div class="card"><form class="search" onsubmit="event.preventDefault();location.hash='#search/'+encodeURIComponent(this.q.value)+'/${id}'"><input name="q" type="search" placeholder="ابحث في هذا الكتاب فقط"><button class="btn">بحث</button></form>
  <div class="row" style="margin-top:10px"><a class="btn s" href="#read/${id}/0">ابدأ القراءة</a>${vols.length > 1 ? `<select id="vj" style="width:auto">${vols.map(v => `<option value="${v}">الجزء ${AR(v)}</option>`).join('')}</select>` : ''}<input id="pj" type="number" placeholder="رقم الصفحة" style="width:130px"><button class="btn s o" id="go">اذهب</button></div></div>
  <div class="card toc"><h3>الفهرس</h3>${d.toc.length ? d.toc.filter(t => t[0] <= 2).slice(0, 1500).map(t => `<a href="#read/${id}/${t[2]}" style="padding-inline-start:${(t[0] - 1) * 18 + 4}px">${E(t[1])}</a>`).join('') : '<div class="mut">لا يوجد فهرس مفصّل لهذا الكتاب. استعمل الجزء والصفحة أو البحث.</div>'}</div>`;
  $('#go').onclick = () => { const v = +($('#vj')?.value || vols[0]), p = +$('#pj').value; let i = d.pages.findIndex(x => x[0] === v && x[1] >= p); if (i < 0) i = d.pages.findIndex(x => x[0] === v); location.hash = `#read/${id}/${Math.max(0, i)}` };
}
async function viewRead(id, i, q) {
  i = +i || 0; const b = bookById(id); let d;
  try { d = await getBook(id) } catch (e) { V.innerHTML = '<div class="card">يحتاج هذا الكتاب إنترنت لأول مرة فقط.</div>'; return }
  i = Math.min(Math.max(0, i), d.pages.length - 1); const [v, p, t] = d.pages[i];
  const re = q ? hlRe(normAr(q.replace(/[«»"]/g, '')).split(/\s+/).filter(w => w.length > 1)) : null;
  const src = srcText(b, v, p);
  S.set('last', { b: id, i, t: b.title, s: src });
  let head = ''; for (const x of d.toc) { if (x[2] > i) break; head = x[1] }
  V.innerHTML = `<div class="reader-bar"><div class="row"><a href="#book/${id}" class="grow" style="color:inherit;text-decoration:none"><b style="font-family:var(--f)">${E(b.title)}</b><div class="mut">${b.vols > 1 ? 'الجزء ' + AR(v) + ' · ' : ''}الصفحة ${AR(p)}${head ? ' · ' + E(head.slice(0, 50)) : ''}</div></a>
  <button class="btn s o" id="ttsB">🔊 استمع</button><button class="btn s o" id="mB">⋯</button></div></div>
  <div class="page card" id="pg">${t.split('\n').map((x, k) => x.startsWith('§') ? `<p class="hd" data-k="${k}">${hl(x.slice(1), re)}</p>` : `<p data-k="${k}">${hl(x, re)}</p>`).join('')}</div>
  <div class="pager"><a class="btn o" href="#read/${id}/${i + 1}${q ? '/' + encodeURIComponent(q) : ''}" ${i + 1 >= d.pages.length ? 'style="visibility:hidden"' : ''}>→ التالية</a><span class="mut">${AR(i + 1)} / ${AR(d.pages.length)}</span><a class="btn o" href="#read/${id}/${i - 1}${q ? '/' + encodeURIComponent(q) : ''}" ${i ? '' : 'style="visibility:hidden"'}>السابقة ←</a></div>
  <div class="mut" style="text-align:center">المصدر: ${E(src)}${b.pub ? ' · ' + E(b.pub) : ''}</div>`;
  const pg = $('#pg'); let sel = null;
  pg.onclick = e => { const el = e.target.closest('p'); if (!el) return; $$('p.sel', pg).forEach(x => x.classList.remove('sel')); if (sel === el) { sel = null; return } sel = el; el.classList.add('sel'); toast('اختير المقطع: اضغط ⋯ للنسخ أو الإضافة') };
  const txtSel = () => sel ? sel.textContent : (window.getSelection().toString() || pg.innerText);
  $('#mB').onclick = () => sheet(`<h3>${E(b.title)}</h3><div class="mut">${E(src)}</div>
    <div class="list" style="margin-top:8px">
    <a class="item" id="m1">📋 نسخ النص مع المصدر</a><a class="item" id="m2">➕ إضافة إلى خطبة أو درس</a><a class="item" id="m3">🗂️ إضافة إلى دفتر المسائل</a><a class="item" id="m4">⭐ إضافة الصفحة إلى المفضّلة</a>
    <a class="item" id="m5">🔠 تكبير الخط</a><a class="item" id="m6">🔡 تصغير الخط</a></div><div class="mut">لتحديد مقطع واحد: اضغط على الفقرة قبل فتح هذه القائمة.</div>`) || bindM();
  function bindM() {
    $('#m1').onclick = () => { copy(txtSel().trim() + '\n[' + src + ']'); closeSheet() };
    $('#m2').onclick = () => { addToDocSheet(id, i, txtSel()) };
    $('#m3').onclick = () => { const n = { id: uid(), title: head || 'مسألة', sum: '', refs: [{ b: id, i, s: src, t: txtSel().trim().slice(0, 1500) }], tags: '', at: Date.now() }; const ns = S.get('notes', []); ns.unshift(n); S.set('notes', ns); closeSheet(); location.hash = '#note/' + n.id };
    $('#m4').onclick = () => { favPage(id, i); closeSheet() };
    $('#m5').onclick = () => { cfg.fs = Math.min(34, cfg.fs + 2); saveCfg(); applyTheme() };
    $('#m6').onclick = () => { cfg.fs = Math.max(14, cfg.fs - 2); saveCfg(); applyTheme() };
  }
  $('#ttsB').onclick = () => speak(sel ? [sel.textContent] : $$('p', pg).map(x => x.textContent), $('#ttsB'));
}
function favPage(id, i) {
  getBook(id).then(d => { const b = bookById(id), [v, p, t] = d.pages[i]; const f = S.get('fav', []); if (f.some(x => x.b === id && x.i === i)) return toast('موجودة في المفضّلة'); f.unshift({ b: id, i, s: srcText(b, v, p), t: t.replace(/§/g, '').slice(0, 200), at: Date.now() }); S.set('fav', f); toast('أُضيفت إلى المفضّلة ⭐') });
}

/* ---------- Vorlesen (Stimme des Telefons) ---------- */
function speak(parts, btn) {
  const ss = window.speechSynthesis; if (!ss) return toast('القراءة الصوتية غير متوفّرة في هذا المتصفح');
  if (ss.speaking) { ss.cancel(); btn && (btn.textContent = '🔊 استمع'); return }
  const vs = ss.getVoices().filter(v => /^ar/i.test(v.lang));
  if (!vs.length) toast('إن لم تسمع شيئاً: ثبّت صوت العربية من إعدادات الهاتف ← اللغة ← تحويل النص إلى كلام', 5000);
  const chunks = []; parts.forEach(p => { p = p.trim(); while (p.length > 220) { let k = p.lastIndexOf('،', 220); if (k < 80) k = p.lastIndexOf(' ', 220); chunks.push(p.slice(0, k + 1)); p = p.slice(k + 1) } if (p) chunks.push(p) });
  btn && (btn.textContent = '⏹ إيقاف');
  chunks.forEach((c, k) => { const u = new SpeechSynthesisUtterance(c); u.lang = 'ar'; if (vs[0]) u.voice = vs.find(v => /SA|EG|DZ|MA/.test(v.lang)) || vs[0]; u.rate = 0.95; if (k === chunks.length - 1) u.onend = () => btn && (btn.textContent = '🔊 استمع'); ss.speak(u) });
}

/* ---------- Quran ---------- */
async function loadQuran() { if (!QURAN) QURAN = await (await fetch('data/quran.json')).json(); return QURAN }
async function viewQuran() {
  const Q = await loadQuran();
  V.innerHTML = `<h2>المصحف الشريف</h2><div class="row"><span class="mut grow">الرواية: ${cfg.riwaya === 'w' ? 'ورش عن نافع' : 'حفص عن عاصم'}</span><button class="btn s o" onclick="cfg.riwaya=cfg.riwaya==='w'?'h':'w';saveCfg();route()">تغيير الرواية</button></div>
  <div class="card" style="margin-top:10px"><form class="search" id="qf"><input id="qq" type="search" placeholder="ابحث عن آية بكلمات منها"><button class="btn">بحث</button></form><div id="qres"></div></div>
  <div class="card list">${Q.map(s => `<a class="item" href="#sura/${s.n}"><div class="row"><span class="badge">${AR(s.n)}</span><b class="grow">سورة ${E(s.name)}</b><span class="mut">${s.type} · ${AR(s.h.length)} آية</span></div></a>`).join('')}</div>`;
  $('#qf').onsubmit = e => {
    e.preventDefault(); const w = normAr($('#qq').value.trim()).split(/\s+/).filter(Boolean); if (!w.length) return; const out = [];
    Q.forEach(s => s.c.forEach((a, k) => { const n = normAr(a); if (w.every(x => n.includes(x))) out.push([s, k]) }));
    const re = hlRe(w); $('#qres').innerHTML = `<div class="mut" style="margin:8px 0">${AR(out.length)} آية</div>` + out.slice(0, 80).map(([s, k]) => `<a class="item" href="#sura/${s.n}/${k + 1}"><div class="ayah" style="border:0;padding:0">${hl(s.h[k], re)}</div><div class="mut">سورة ${E(s.name)} · الآية ${AR(k + 1)} (حفص)</div></a>`).join('');
  };
}
let audio = null;
async function viewSura(n, a) {
  const Q = await loadQuran(), s = Q[n - 1]; if (!s) return viewQuran(); const w = cfg.riwaya === 'w' && s.w.length;
  const ay = w ? s.w.map(x => [x[0], x[1]]) : s.h.map((x, k) => [x, [k + 1]]);
  V.innerHTML = `<div class="reader-bar row"><b class="grow" style="font-family:var(--f);font-size:20px">سورة ${E(s.name)}</b><button class="btn s o" id="playAll">▶ تلاوة</button><a class="btn s o" href="#sura/${n > 1 ? n - 1 : 1}">→</a><a class="btn s o" href="#sura/${n < 114 ? n + 1 : 114}">←</a></div>
  <div class="mut">${w ? 'رواية ورش عن نافع' : 'رواية حفص عن عاصم'} · اضغط على آية لخياراتها</div>
  ${n != 1 && n != 9 ? '<div class="ayah" style="text-align:center;border:0">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' : ''}
  <div class="card">${ay.map((x, k) => `<div class="ayah" id="a${k + 1}" data-k="${k}">${E(x[0])}<span class="num">${AR(k + 1)}</span></div>`).join('')}</div>`;
  $$('.ayah[data-k]').forEach(el => el.onclick = () => ayahMenu(s, +el.dataset.k, ay));
  $('#playAll').onclick = () => playSeq(s, ay, 0);
  if (a) setTimeout(() => { const el = $('#a' + a); el && el.scrollIntoView({ block: 'center' }); el && el.classList.add('play') }, 80);
}
function ayahUrl(sn, hn) { return `https://everyayah.com/data/${cfg.reciter}/${String(sn).padStart(3, '0')}${String(hn).padStart(3, '0')}.mp3` }
function playSeq(s, ay, k) {
  if (audio) { audio.pause(); audio = null; $$('.ayah.play').forEach(x => x.classList.remove('play')); if (k === 0 && $('#playAll').textContent.includes('⏹')) { $('#playAll').textContent = '▶ تلاوة'; return } }
  $('#playAll') && ($('#playAll').textContent = '⏹ إيقاف');
  const list = []; ay.slice(k).forEach((x, j) => (x[1].length ? x[1] : [k + j + 1]).forEach(h => list.push([k + j, h])));
  let q = 0; const next = () => { if (q >= list.length) { $('#playAll') && ($('#playAll').textContent = '▶ تلاوة'); return } const [idx, h] = list[q++]; $$('.ayah.play').forEach(x => x.classList.remove('play')); const el = $('#a' + (idx + 1)); el && (el.classList.add('play'), el.scrollIntoView({ block: 'center', behavior: 'smooth' })); audio = new Audio(ayahUrl(s.n, h)); audio.onended = next; audio.onerror = () => { toast('التلاوة تحتاج إنترنت'); }; audio.play().catch(() => toast('التلاوة تحتاج إنترنت')) };
  next();
}
function ayahMenu(s, k, ay) {
  const txt = ay[k][0], ref = `[${s.name}: ${k + 1}]`;
  const hn = (ay[k][1] && ay[k][1][0]) || k + 1;
  sheet(`<div class="ayah" style="border:0">${E(txt)}</div><div class="mut">سورة ${E(s.name)} · الآية ${AR(k + 1)}</div><div class="list" style="margin-top:8px">
  <a class="item" id="q1">📚 ماذا قال عنها العلماء (التفسير وأحكام القرآن)</a><a class="item" id="q2">▶ استمع لهذه الآية</a><a class="item" id="q3">📋 نسخ مع المرجع</a><a class="item" id="q4">➕ إلى خطبة أو درس</a></div>`);
  $('#q1').onclick = () => { closeSheet(); const tb = BOOKS.filter(b => b.cat === 'tafsir').map(b => b.id); location.hash = '#search/' + encodeURIComponent('«' + s.name + ': ' + hn + ']»') + '/' + tb.join(',') };
  $('#q2').onclick = () => { closeSheet(); playSeq(s, [ay[k]], 0) };
  $('#q3').onclick = () => { copy(`﴿${txt}﴾ ${ref}`); closeSheet() };
  $('#q4').onclick = () => addToDocSheet(null, null, `﴿${txt}﴾`, `سورة ${s.name}، الآية ${k + 1}`);
}

/* ---------- Khutab & Durus ---------- */
const docs = () => S.get('docs', []), saveDocs = d => S.set('docs', d);
function viewWork(kind = 'k') {
  const all = docs().filter(d => d.kind === kind).sort((a, b) => b.up - a.up);
  const isK = kind === 'k';
  V.innerHTML = `<div class="chips"><a class="chip ${isK ? 'on' : ''}" href="#work/k">🕌 الخطب</a><a class="chip ${!isK ? 'on' : ''}" href="#work/d">📝 الدروس</a></div>
  <div class="row"><h2 class="grow">${isK ? 'خطبي' : 'دروسي'}</h2><button class="btn gold" id="nw">＋ ${isK ? 'خطبة جديدة' : 'درس جديد'}</button></div>
  ${isK ? sec('مسوّدات', all.filter(d => !d.done)) + sec('خطب أُلقيت', all.filter(d => d.done)) : seriesHtml(all)}
  ${!all.length ? `<div class="card mut">لا يوجد شيء بعد. اضغط «${isK ? 'خطبة جديدة' : 'درس جديد'}» وابدأ الكتابة. يمكنك البحث في الكتب وأنت تكتب، وإضافة النصوص مع مصادرها.</div>` : ''}`;
  $('#nw').onclick = () => { const d = { id: uid(), kind, title: '', series: '', no: '', text: isK ? 'الخطبة الأولى\n\n\nالخطبة الثانية\n\n\nالدعاء\n' : '', refs: [], done: false, date: '', up: Date.now(), cr: Date.now() }; const a = docs(); a.unshift(d); saveDocs(a); location.hash = '#doc/' + d.id };
  function sec(t, l) { return l.length ? `<h3>${t}</h3><div class="card list">${l.map(row).join('')}</div>` : '' }
  function row(d) { return `<a class="item" href="#doc/${d.id}"><b>${E(d.title || 'بدون عنوان')}</b><div class="mut">${d.done && d.date ? 'أُلقيت ' + E(d.date) + ' · ' : ''}${d.series ? E(d.series) + (d.no ? ' – ' + AR(d.no) : '') + ' · ' : ''}${AR((d.text || '').split(/\s+/).filter(Boolean).length)} كلمة · ${AR(d.refs.length)} مصدر</div></a>` }
  function seriesHtml(l) { const g = {}; l.forEach(d => (g[d.series || 'دروس متفرّقة'] = g[d.series || 'دروس متفرّقة'] || []).push(d)); return Object.entries(g).map(([s, x]) => `<h3>📖 ${E(s)}</h3><div class="card list">${x.sort((a, b) => (+a.no || 0) - (+b.no || 0)).map(row).join('')}</div>`).join('') }
}
function viewDoc(id) {
  const all = docs(), d = all.find(x => x.id === id); if (!d) return viewWork();
  const isK = d.kind === 'k';
  V.innerHTML = `<div class="row"><a class="btn s o" href="#work/${d.kind}">→ رجوع</a><span class="grow mut" id="svd">محفوظ ✓</span><button class="btn s o" id="prB">📢 وضع الإلقاء</button><button class="btn s o" id="dmB">⋯</button></div>
  <div class="split" style="margin-top:10px"><div>
   <input type="text" id="dt" placeholder="${isK ? 'عنوان الخطبة' : 'عنوان الدرس'}" value="${E(d.title)}" style="font-family:var(--f);font-size:20px;font-weight:700">
   ${!isK ? `<div class="row" style="margin-top:8px"><input type="text" id="ds" class="grow" placeholder="السلسلة (مثلاً: شرح الرسالة)" value="${E(d.series)}" style="flex:3"><input type="number" id="dn" placeholder="رقم الدرس" value="${E(d.no)}" style="flex:1"></div>` : ''}
   <textarea class="ed" id="dx" style="margin-top:8px" placeholder="اكتب هنا…">${E(d.text)}</textarea>
   <div class="row mut" style="margin-top:4px"><span id="wc"></span><span class="grow"></span><span>للتراجع: Ctrl+Z أو زرّ التراجع في لوحة المفاتيح</span></div>
   <h3>المصادر المضافة</h3><div id="refs">${refsHtml(d)}</div>
  </div><div>
   <div class="card"><h3 style="margin-top:0">🔎 ابحث وأنت تكتب</h3><form class="search" id="wsf"><input id="wq" type="search" placeholder="ابحث في الكتب أو القرآن"><button class="btn">بحث</button></form><div class="chips"><span class="chip on" data-m="b">الكتب</span><span class="chip" data-m="q">القرآن</span></div><div id="wres" class="mut">النتيجة تظهر هنا، واضغط «أدرج» لتضاف في مكان المؤشّر مع المصدر.</div></div>
  </div></div>`;
  const dx = $('#dx'); let tmr; let mode = 'b';
  const wc = () => $('#wc').textContent = AR(dx.value.split(/\s+/).filter(Boolean).length) + ' كلمة';
  wc();
  const save = () => { const a = docs(), x = a.find(z => z.id === id); x.title = $('#dt').value; x.text = dx.value; if (!isK) { x.series = $('#ds').value; x.no = $('#dn').value } x.up = Date.now(); saveDocs(a); $('#svd').textContent = 'محفوظ ✓' };
  [$('#dt'), dx, $('#ds'), $('#dn')].filter(Boolean).forEach(el => el.addEventListener('input', () => { $('#svd').textContent = '…'; wc(); clearTimeout(tmr); tmr = setTimeout(save, 600) }));
  $$('[data-m]').forEach(c => c.onclick = () => { mode = c.dataset.m; $$('[data-m]').forEach(z => z.classList.toggle('on', z === c)) });
  $('#wsf').onsubmit = async e => {
    e.preventDefault(); const q = $('#wq').value.trim(); if (!q) return; const box = $('#wres');
    if (mode === 'q') {
      const Q = await loadQuran(), w = normAr(q).split(/\s+/); const out = []; Q.forEach(s => s.c.forEach((a, k) => { if (w.every(x => normAr(a).includes(x))) out.push([s, k]) }));
      box.innerHTML = out.slice(0, 40).map(([s, k]) => `<div class="res"><div class="tx">${E(s.h[k])}</div><div class="src">سورة ${E(s.name)} · ${AR(k + 1)}</div><button class="btn s gold" data-ins="${E('﴿' + s.h[k] + '﴾ [' + s.name + ': ' + (k + 1) + ']')}" data-src="${E('سورة ' + s.name + '، الآية ' + (k + 1))}">أدرج</button></div>`).join('') || 'لا نتائج';
    } else {
      if (!worker) worker = new Worker('search.worker.js'); const sid = uid(); box.innerHTML = 'جارٍ البحث…'; const acc = [];
      worker.onmessage = ev => { const m = ev.data; if (m.id !== sid) return; if (m.count) { const b = bookById(m.book); m.hits.slice(0, 8).forEach(h => acc.push(`<div class="res"><div class="src">${E(srcText(b, h.v, h.p))}</div><div class="tx">${E(h.snip)}</div><div class="row"><button class="btn s gold" data-bk="${m.book}" data-i="${h.i}">أدرج</button><a class="btn s o" href="#read/${m.book}/${h.i}" target="_blank">افتح</a></div></div>`)); box.innerHTML = acc.join('') } if (m.done) { if (!acc.length) box.innerHTML = 'لا نتائج في الكتب.'; box.insertAdjacentHTML('beforeend', webBox(q, !acc.length)) } };
      worker.postMessage({ q, books: scopeIds(), id: sid, max: 50 });
    }
  };
  $('#wres').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; let text, src, ref;
    if (b.dataset.ins) { text = b.dataset.ins; src = b.dataset.src; ref = { s: src, t: text } }
    else { const dd = await getBook(b.dataset.bk), p = dd.pages[+b.dataset.i], bk = bookById(b.dataset.bk); src = srcText(bk, p[0], p[1]); text = b.closest('.res').querySelector('.tx').textContent.replace(/^… |…$/g, '').trim(); ref = { b: b.dataset.bk, i: +b.dataset.i, s: src, t: text } }
    insertAt(dx, `\n«${text}»\n[${src}]\n`); addRef(id, ref); toast('أُدرج مع المصدر ✓');
  };
  $('#refs').onclick = e => { const x = e.target.closest('[data-del]'); if (!x) return; const a = docs(), z = a.find(q => q.id === id); z.refs.splice(+x.dataset.del, 1); saveDocs(a); $('#refs').innerHTML = refsHtml(z) };
  $('#prB').onclick = () => preach($('#dt').value, dx.value);
  $('#dmB').onclick = () => {
    sheet(`<h3>${E(d.title || '')}</h3><div class="list"><a class="item" id="d1">${d.done ? '↩️ أرجعها إلى المسوّدات' : '✅ عُلّم: أُلقيت اليوم'}</a><a class="item" id="d2">📋 نسخ النص كاملاً</a><a class="item" id="d3">📤 مشاركة</a><a class="item" id="d4">📄 نسخة منها (للبناء عليها)</a><a class="item" id="d5" style="color:var(--red)">🗑️ حذف</a></div>`);
    $('#d1').onclick = () => { save(); const a = docs(), x = a.find(z => z.id === id); x.done = !x.done; x.date = x.done ? new Date().toLocaleDateString('ar-DZ') : ''; saveDocs(a); closeSheet(); route() };
    $('#d2').onclick = () => { copy($('#dt').value + '\n\n' + dx.value); closeSheet() };
    $('#d3').onclick = () => { navigator.share ? navigator.share({ title: $('#dt').value, text: $('#dt').value + '\n\n' + dx.value }).catch(() => { }) : copy(dx.value); closeSheet() };
    $('#d4').onclick = () => { save(); const a = docs(), x = a.find(z => z.id === id), c = Object.assign({}, x, { id: uid(), title: x.title + ' (نسخة)', done: false, date: '', up: Date.now() }); a.unshift(c); saveDocs(a); closeSheet(); location.hash = '#doc/' + c.id };
    $('#d5').onclick = () => { if (confirm('حذف نهائياً؟')) { saveDocs(docs().filter(z => z.id !== id)); closeSheet(); location.hash = '#work/' + d.kind } };
  };
}
function refsHtml(d) { return d.refs.length ? d.refs.map((r, k) => `<div class="ref"><b>${E(r.s)}</b>${r.b ? ` · <a href="#read/${r.b}/${r.i}">افتح</a>` : ''} · <a data-del="${k}" style="color:var(--red);cursor:pointer">حذف</a><div class="mut">${E((r.t || '').slice(0, 160))}</div></div>`).join('') : '<div class="mut">ما تضيفه من البحث يُسجَّل هنا مع مصدره، لترجع إليه.</div>' }
function insertAt(ta, s) { const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a; ta.focus(); if (document.execCommand && document.execCommand('insertText', false, s)) { } else { ta.value = ta.value.slice(0, a) + s + ta.value.slice(b) } ta.dispatchEvent(new Event('input')) }
function addRef(id, r) { const a = docs(), x = a.find(z => z.id === id); if (x) { x.refs.push(r); x.up = Date.now(); saveDocs(a); const el = $('#refs'); el && (el.innerHTML = refsHtml(x)) } }
function addToDocSheet(bk, i, text, srcOverride) {
  const go = async () => {
    let src = srcOverride, ref;
    if (bk) { const d = await getBook(bk), p = d.pages[i]; src = srcText(bookById(bk), p[0], p[1]); text = (text || p[2].replace(/§/g, '')).trim().slice(0, 1500); ref = { b: bk, i, s: src, t: text } } else ref = { s: src, t: text };
    const list = docs().sort((a, b) => b.up - a.up);
    sheet(`<h3>أضف إلى…</h3><div class="mut">${E(src)}</div><div class="list" style="margin-top:6px">${list.map(d => `<a class="item" data-id="${d.id}">${d.kind === 'k' ? '🕌' : '📝'} ${E(d.title || 'بدون عنوان')}</a>`).join('')}
    <a class="item" data-new="k">＋ خطبة جديدة</a><a class="item" data-new="d">＋ درس جديد</a></div>`);
    $('#sheetBody').onclick = e => {
      const a = e.target.closest('[data-id],[data-new]'); if (!a) return; let id = a.dataset.id; const all = docs();
      if (a.dataset.new) { const d = { id: uid(), kind: a.dataset.new, title: '', series: '', no: '', text: '', refs: [], done: false, date: '', up: Date.now(), cr: Date.now() }; all.unshift(d); id = d.id }
      const x = all.find(z => z.id === id); x.text = (x.text || '') + `\n«${text}»\n[${src}]\n`; x.refs.push(ref); x.up = Date.now(); saveDocs(all); closeSheet(); toast('أُضيف مع المصدر ✓');
    };
  }; go();
}
async function preach(title, text) {
  const el = document.createElement('div'); el.className = 'preach'; el.style.fontSize = (cfg.fs + 8) + 'px';
  el.innerHTML = `<button class="btn x">✕ خروج</button><div class="row" style="position:fixed;top:12px;right:12px"><button class="btn s o" id="pz1">A+</button><button class="btn s o" id="pz2">A-</button></div><h2 style="text-align:center;margin-top:40px">${E(title)}</h2>${E(text)}`;
  document.body.appendChild(el); let lock = null; try { lock = await navigator.wakeLock.request('screen') } catch (e) { }
  let fs = cfg.fs + 8; $('#pz1', el).onclick = () => el.style.fontSize = (fs += 3) + 'px'; $('#pz2', el).onclick = () => el.style.fontSize = (fs -= 3) + 'px';
  $('.x', el).onclick = () => { el.remove(); lock && lock.release() };
}

/* ---------- Adhkar ---------- */
async function viewAdhkar() {
  if (!ADHKAR) ADHKAR = await (await fetch('data/adhkar.json')).json();
  V.innerHTML = `<h2>الأذكار</h2><div class="card list">${ADHKAR.map((c, k) => `<a class="item" href="#zikr/${k}"><b>📿 ${E(c.cat)}</b><div class="mut">${AR(c.items.length)} ذكر</div></a>`).join('')}</div>
  <div class="card"><h3 style="margin-top:0">عدّاد التسبيح</h3><div class="row"><button class="cnt" id="tsb">${AR(S.get('tasbih', 0))}</button><button class="btn s o" id="tr">تصفير</button></div></div>
  <div class="mut">المصدر: حصن المسلم وأدعية من القرآن والسنة (مجموعة مفتوحة).</div>`;
  $('#tsb').onclick = () => { const n = S.get('tasbih', 0) + 1; S.set('tasbih', n); $('#tsb').textContent = AR(n); navigator.vibrate && navigator.vibrate(15) };
  $('#tr').onclick = () => { S.set('tasbih', 0); $('#tsb').textContent = AR(0) };
}
async function viewZikr(k) {
  if (!ADHKAR) ADHKAR = await (await fetch('data/adhkar.json')).json(); const c = ADHKAR[+k]; if (!c) return viewAdhkar();
  V.innerHTML = `<div class="row"><a class="btn s o" href="#adhkar">→</a><h2 class="grow">${E(c.cat)}</h2></div>` + c.items.map((z, j) => `<div class="card"><div class="zikr">${E(z.t)}</div>${z.d ? `<div class="mut" style="margin-top:6px">${E(z.d)}</div>` : ''}${z.r ? `<div class="mut">المصدر: ${E(z.r)}</div>` : ''}<div class="row" style="margin-top:8px"><button class="cnt" data-j="${j}" data-n="${z.n}">${AR(z.n)}</button><span class="mut grow">اضغط مع كل مرّة</span><button class="btn s o" data-s="${j}">🔊</button></div></div>`).join('');
  V.onclick = e => {
    const b = e.target.closest('.cnt[data-j]'); if (b) { let n = +b.dataset.n - 1; if (n < 0) return; b.dataset.n = n; b.textContent = n ? AR(n) : '✓'; if (!n) b.classList.add('done'); navigator.vibrate && navigator.vibrate(15) }
    const s = e.target.closest('[data-s]'); if (s) speak([c.items[+s.dataset.s].t], null);
  };
}

/* ---------- Mas'ail & Favoriten ---------- */
function viewNotes() {
  const ns = S.get('notes', []);
  V.innerHTML = `<div class="row"><h2 class="grow">دفتر المسائل</h2><button class="btn gold" id="nn">＋ مسألة</button></div><input type="search" id="nf" placeholder="ابحث في مسائلك"><div class="card list" id="nl" style="margin-top:10px"></div>`;
  const draw = f => { const w = normAr(f || ''); $('#nl').innerHTML = ns.filter(n => !w || normAr(n.title + ' ' + n.sum + ' ' + n.tags).includes(w)).map(n => `<a class="item" href="#note/${n.id}"><b>${E(n.title || 'مسألة')}</b><div class="mut">${E((n.sum || '').slice(0, 90))} · ${AR(n.refs.length)} مرجع${n.tags ? ' · ' + E(n.tags) : ''}</div></a>`).join('') || '<div class="item mut">لا توجد مسائل بعد. يمكنك إضافة مسألة من أي صفحة في الكتب (⋯ ← دفتر المسائل).</div>' };
  draw(); $('#nf').oninput = e => draw(e.target.value);
  $('#nn').onclick = () => { const n = { id: uid(), title: '', sum: '', refs: [], tags: '', at: Date.now() }; ns.unshift(n); S.set('notes', ns); location.hash = '#note/' + n.id };
}
function viewNote(id) {
  const ns = S.get('notes', []), n = ns.find(x => x.id === id); if (!n) return viewNotes();
  V.innerHTML = `<div class="row"><a class="btn s o" href="#notes">→</a><span class="grow mut" id="ns">محفوظ ✓</span><button class="btn s red" id="nd">حذف</button></div>
  <input type="text" id="nt" placeholder="عنوان المسألة" value="${E(n.title)}" style="margin-top:10px;font-family:var(--f);font-size:20px;font-weight:700">
  <input type="text" id="ng" placeholder="الباب / وسوم (مثلاً: الطهارة، الخفّان)" value="${E(n.tags)}" style="margin-top:8px">
  <textarea class="ed" id="nx" style="margin-top:8px;min-height:30vh" placeholder="الخلاصة: الحكم، والأقوال، والأدلّة، والراجح…">${E(n.sum)}</textarea>
  <h3>المراجع</h3><div id="refs">${refsHtml(n)}</div><div class="mut">أضف مراجع من أي صفحة في الكتب: ⋯ ← «إضافة إلى دفتر المسائل».</div>`;
  let t; const save = () => { const a = S.get('notes', []), x = a.find(z => z.id === id); x.title = $('#nt').value; x.tags = $('#ng').value; x.sum = $('#nx').value; S.set('notes', a); $('#ns').textContent = 'محفوظ ✓' };
  ['#nt', '#ng', '#nx'].forEach(s => $(s).oninput = () => { $('#ns').textContent = '…'; clearTimeout(t); t = setTimeout(save, 500) });
  $('#refs').onclick = e => { const x = e.target.closest('[data-del]'); if (!x) return; const a = S.get('notes', []), z = a.find(q => q.id === id); z.refs.splice(+x.dataset.del, 1); S.set('notes', a); $('#refs').innerHTML = refsHtml(z) };
  $('#nd').onclick = () => { if (confirm('حذف المسألة؟')) { S.set('notes', S.get('notes', []).filter(z => z.id !== id)); location.hash = '#notes' } };
}
function viewFav() {
  const f = S.get('fav', []);
  V.innerHTML = `<h2>المفضّلة</h2><div class="card list">${f.map((x, k) => `<div class="item"><a href="#read/${x.b}/${x.i}" style="color:inherit;text-decoration:none"><b>${E(x.s)}</b><div class="mut">${E(x.t)}</div></a><a data-k="${k}" style="color:var(--red);cursor:pointer;font-size:13px">حذف</a></div>`).join('') || '<div class="item mut">لا شيء بعد. اضغط ⭐ في نتائج البحث أو من قائمة الصفحة.</div>'}</div>`;
  V.onclick = e => { const a = e.target.closest('[data-k]'); if (!a) return; f.splice(+a.dataset.k, 1); S.set('fav', f); viewFav() };
}

/* ---------- Gebetszeiten-Seite ---------- */
function viewPrayer() {
  const days = []; for (let k = 0; k < 7; k++) { const d = new Date(); d.setDate(d.getDate() + k); days.push([d, prayerToday(d)]) }
  V.innerHTML = `<h2>مواقيت الصلاة</h2><div class="card">${prayerHtml()}</div>
  <div class="card" style="overflow:auto"><table style="width:100%;border-collapse:collapse;text-align:center"><tr>${['اليوم', ...PN].map(x => `<th class="mut sm" style="padding:6px">${x}</th>`).join('')}</tr>${days.map(([d, t]) => `<tr>${[d.toLocaleDateString('ar-DZ', { weekday: 'short', day: 'numeric' }), ...t.map(x => Prayer.fmt(x))].map(x => `<td style="padding:6px;border-top:1px solid var(--line)">${x}</td>`).join('')}</tr>`).join('')}</table></div>
  <div class="card mut">الحساب فلكي داخل الهاتف: الفجر ١٨°، والعشاء ١٧°، والعصر عند صيرورة ظل الشيء مثله. قد تختلف دقيقة أو دقيقتين عن رزنامة وزارة الشؤون الدينية؛ يمكن ضبط كل صلاة في الإعدادات.</div>`;
}

/* ---------- Mehr, Einstellungen, Quellen ---------- */
function viewMore() {
  V.innerHTML = `<h2>المزيد</h2><div class="card list">
  <a class="item" href="#adhkar"><b>📿 الأذكار وعدّاد التسبيح</b></a><a class="item" href="#notes"><b>🗂️ دفتر المسائل</b></a><a class="item" href="#fav"><b>⭐ المفضّلة</b></a><a class="item" href="#prayer"><b>🕐 مواقيت الصلاة</b></a>
  <a class="item" href="#settings"><b>⚙️ الإعدادات والنسخة الاحتياطية</b></a><a class="item" href="#about"><b>ℹ️ مصادر الكتب وطبعاتها</b></a></div>`;
}
function viewSettings() {
  const reciters = [['warsh/warsh_yassin_al_jazaery_64kbps', 'ياسين الجزائري (ورش)'], ['warsh/warsh_ibrahim_aldosary_128kbps', 'إبراهيم الدوسري (ورش)'], ['warsh/warsh_Abdul_Basit_128kbps', 'عبد الباسط (ورش)'], ['Husary_128kbps', 'الحصري (حفص)'], ['Minshawy_Murattal_128kbps', 'المنشاوي (حفص)'], ['Alafasy_128kbps', 'العفاسي (حفص)']];
  V.innerHTML = `<h2>الإعدادات</h2>${cloudCard()}
  <div class="card"><b>حجم الخط</b><div class="row" style="margin-top:8px"><button class="btn s o" id="f1">أصغر</button><span class="grow" style="text-align:center;font-family:var(--f);font-size:var(--fs)">بسم الله</span><button class="btn s o" id="f2">أكبر</button></div></div>
  <div class="card"><b>المظهر</b><div class="chips">${[['auto', 'تلقائي'], ['day', '☀️ نهار'], ['night', '🌙 ليل']].map(([k, t]) => `<span class="chip ${cfg.theme === k ? 'on' : ''}" data-th="${k}">${t}</span>`).join('')}</div></div>
  <div class="card"><b>القرآن</b><div class="chips">${[['w', 'ورش عن نافع'], ['h', 'حفص عن عاصم']].map(([k, t]) => `<span class="chip ${cfg.riwaya === k ? 'on' : ''}" data-rw="${k}">${t}</span>`).join('')}</div><div class="mut">القارئ (التلاوة تحتاج إنترنت):</div><select id="rc">${reciters.map(([k, t]) => `<option value="${k}" ${cfg.reciter === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="card"><b>مواقيت الصلاة</b><div class="mut">المدينة الحالية: ${E(cfg.city)}</div>
  <label class="row" style="margin-top:8px"><input type="checkbox" id="aut" ${cfg.auto ? 'checked' : ''} style="width:auto"><span class="grow">تلقائي حسب موقعي (GPS) – يتغيّر وحده إذا سافر</span></label>
  <div class="mut" style="margin-top:8px">أو اختر الولاية:</div><select id="wil"><option value="">—</option>${WIL.map((w, k) => `<option value="${k}" ${cfg.city === w[0] ? 'selected' : ''}>${String(k + 1).padStart(2, '0')} – ${w[0]}</option>`).join('')}</select>
  <div class="mut" style="margin-top:8px">ضبط بالدقائق (+ أو -) ليوافق رزنامة المسجد:</div><div class="row">${PN.map((n, i) => `<label class="sm" style="width:30%">${n}<input type="number" data-off="${i}" value="${cfg.off[i] || 0}"></label>`).join('')}</div></div>
  <div class="card"><b>النسخة الاحتياطية</b><div class="mut">خطبك ودروسك ومسائلك محفوظة في هذا الجهاز. احفظ نسخة في ملف من حين لآخر، ولنقلها إلى جهاز آخر.</div><div class="row" style="margin-top:8px"><button class="btn s" id="bk1">⬇️ حفظ نسخة</button><label class="btn s o">⬆️ استرجاع نسخة<input type="file" id="bk2" accept=".json" hidden></label></div></div>`;
  bindCloud(viewSettings);
  $('#f1').onclick = () => { cfg.fs = Math.max(14, cfg.fs - 1); saveCfg(); applyTheme() }; $('#f2').onclick = () => { cfg.fs = Math.min(34, cfg.fs + 1); saveCfg(); applyTheme() };
  $$('[data-th]').forEach(c => c.onclick = () => { cfg.theme = c.dataset.th; saveCfg(); applyTheme(); viewSettings() });
  $$('[data-rw]').forEach(c => c.onclick = () => { cfg.riwaya = c.dataset.rw; saveCfg(); viewSettings() });
  $('#rc').onchange = e => { cfg.reciter = e.target.value; saveCfg(); toast('حُفظ ✓') };
  $('#aut').onchange = e => { cfg.auto = e.target.checked; saveCfg(); if (cfg.auto) { toast('جارٍ تحديد الموقع…'); autoLoc(true) } };
  $('#wil').onchange = e => { const w = WIL[+e.target.value]; if (!w) return; cfg.auto = false; cfg.lat = w[1]; cfg.lng = w[2]; cfg.tz = 1; cfg.city = w[0]; saveCfg(); toast('حُفظ: ' + w[0]); viewSettings() };
  $$('[data-off]').forEach(x => x.onchange = () => { cfg.off[+x.dataset.off] = +x.value || 0; saveCfg(); toast('حُفظ ✓') });
  $('#bk1').onclick = () => { const data = { v: 1, at: new Date().toISOString(), docs: docs(), notes: S.get('notes', []), fav: S.get('fav', []), cfg }; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'riyad_alfath_nuskha_' + new Date().toISOString().slice(0, 10) + '.json'; a.click() };
  $('#bk2').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const d = JSON.parse(t); if (!confirm('سيتمّ دمج النسخة مع ما في الجهاز. متابعة؟')) return; const ids = new Set(docs().map(x => x.id)); saveDocs(docs().concat((d.docs || []).filter(x => !ids.has(x.id)))); const nids = new Set(S.get('notes', []).map(x => x.id)); S.set('notes', S.get('notes', []).concat((d.notes || []).filter(x => !nids.has(x.id)))); toast('استُرجعت ✓') }).catch(() => toast('الملف غير صالح')) };
}
function viewAbout() {
  V.innerHTML = `<h2>مصادر الكتب</h2><div class="card list">${BOOKS.map(b => `<div class="item"><b>${E(b.title)}</b><div class="mut">${E(b.author)}${b.pub ? ' · الطبعة: ' + E(b.pub) : ''}${b.ed ? ' · ' + E(b.ed) : ''} · ${b.vols > 1 ? AR(b.vols) + ' أجزاء' : 'جزء واحد'}</div></div>`).join('')}</div>
  <div class="card mut">نصوص الكتب من مشروع OpenITI (نصوص التراث العربي المفتوحة، رخصة CC BY-NC-SA 4.0)، وأصلها من المكتبة الشاملة، وأرقام الأجزاء والصفحات حسب الطبعة المذكورة.<br>نص القرآن الكريم (حفص): Tanzil Quran Text، Copyright (C) 2007-2024 Tanzil Project، رخصة CC BY 3.0. ونص ورش من مجمّع الملك فهد عبر Quranpedia. البيانات مجمّعة في مشروع quran-json.<br>التلاوات: everyayah.com. الأذكار: مجموعة azkar-api المفتوحة (من حصن المسلم).<br>قد يقع في النصوص المرقونة خطأ يسير؛ ويُرجع عند الحاجة إلى النسخة المطبوعة.</div>`;
}

/* ---------- Start ---------- */
(async function init() {
  applyTheme(); setInterval(applyTheme, 600000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  try { BOOKS = await (await fetch('books/index.json')).json() } catch (e) { BOOKS = [] }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  route(); autoLoc();
  Cloud.back().then(() => Cloud.sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Cloud.sync(); else Cloud.user() && Cloud.sync(true) });
})();
