/* Wolfsweg Sync: Anmeldung mit Google (Firebase Auth, Konto-Auswahl, kein Passwort) + Speicherung in Firestore (REST). */
(function () {
const W = window.W, esc = W.esc;
const CFG = () => window.WOLF_FIREBASE || {};
const ON = () => !!(CFG().apiKey && CFG().projectId);
const UKEY = 'wolfsweg_user', SKEY = 'wolfsweg_v1', PART = 300000, SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const U = { get: () => { try { return JSON.parse(localStorage.getItem(UKEY) || 'null'); } catch (e) { return null; } }, set: u => u ? localStorage.setItem(UKEY, JSON.stringify(u)) : localStorage.removeItem(UKEY) };
/* Firebase nur laden, wenn eingerichtet (App bleibt offline nutzbar) */
let fbP = null;
const addScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.appendChild(s); });
const fb = () => fbP || (fbP = (async () => {
  if (!window.firebase) { await addScript(SDK + 'firebase-app-compat.js'); await addScript(SDK + 'firebase-auth-compat.js'); }
  if (!firebase.apps.length) firebase.initializeApp({ apiKey: CFG().apiKey, authDomain: CFG().authDomain || (CFG().projectId + '.firebaseapp.com'), projectId: CFG().projectId });
  const auth = firebase.auth();
  await new Promise(ok => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });
  return auth; })().catch(e => { fbP = null; throw e; }));
async function current() { const auth = await fb(); const u = auth.currentUser; if (!u) { U.set(null); throw new Error('nologin'); } return { uid: u.uid, id: await u.getIdToken() }; }
const base = a => 'https://firestore.googleapis.com/v1/projects/' + CFG().projectId + '/databases/(default)/documents/users/' + a.uid;
async function fs(method, url, a, body) { const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + a.id, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 404) return null; const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || ('http ' + r.status)); return j; }
async function remoteMeta(a) { const d = await fs('GET', base(a), a); if (!d || !d.fields) return null; const f = d.fields; return { upd: +(f.upd && f.upd.integerValue || 0), n: +(f.n && f.n.integerValue || 0), day: +(f.day && f.day.integerValue || 0) }; }
async function download(a, m) { let t = ''; for (let i = 0; i < m.n; i++) { const d = await fs('GET', base(a) + '/parts/p' + i, a); if (!d) throw new Error('part'); t += d.fields.d.stringValue; } return JSON.parse(t); }
async function upload(a, st) { const t = JSON.stringify(st); const n = Math.max(1, Math.ceil(t.length / PART));
  for (let i = 0; i < n; i++) await fs('PATCH', base(a) + '/parts/p' + i, a, { fields: { d: { stringValue: t.slice(i * PART, (i + 1) * PART) } } });
  await fs('PATCH', base(a), a, { fields: { upd: { integerValue: String(st._upd || Date.now()) }, n: { integerValue: String(n) }, day: { integerValue: String(st.dayPtr || 1) } } }); }
const local = () => JSON.parse(localStorage.getItem(SKEY) || '{}');
const apply = st => { localStorage.setItem(SKEY, JSON.stringify(st)); W.load(); W.applyTheme(); if (W.coach && W.S().started) W.coach.advance(); W.route(); };
let busy = false, dirtyT = null, lastPush = 0;
const Sync = {
  on: ON, user: () => U.get(),
  dirty() { if (!ON() || !U.get()) return; clearTimeout(dirtyT); dirtyT = setTimeout(() => Sync.push(), Math.max(20000, 60000 - (Date.now() - lastPush))); },
  flush() { if (!ON() || !U.get()) return; clearTimeout(dirtyT); Sync.push(); },
  async push(force) { const s = W.S(); if (busy || !navigator.onLine || !s.started) return; if (!force && s._synced && s._synced >= (s._upd || 0)) return; busy = true;
    try { const a = await current(); const st = local(); await upload(a, st); s._synced = st._upd || Date.now(); lastPush = Date.now(); W.saveNow(true); return true; }
    catch (e) { console.warn('sync push', e.message); return false; } finally { busy = false; } },
  async pull() { if (busy || !ON() || !U.get() || !navigator.onLine) return; busy = true; let st = null, needPush = false;
    try { const a = await current(); const m = await remoteMeta(a); const s = W.S();
      if (m && m.upd > (s._upd || 0)) { st = await download(a, m); st._synced = m.upd; } else if (!m || (s._upd || 0) > m.upd) needPush = true; }
    catch (e) { console.warn('sync pull', e.message); } finally { busy = false; }
    if (st) { apply(st); W.toast('☁️ تم تحميل تقدمك من حسابك (اليوم ' + (st.dayPtr || 1) + ')', 'gold'); } else if (needPush) await Sync.push(); },
  async login() { const auth = await fb(); const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    let res; try { res = await auth.signInWithPopup(p); } catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { await auth.signInWithRedirect(p); return { kind: 'redirect' }; } throw e; }
    const u = res.user; U.set({ uid: u.uid, email: u.email, name: u.displayName || '', photo: u.photoURL || '' }); return Sync.afterLogin(); },
  async afterLogin() { const a = await current(); const m = await remoteMeta(a); const s = W.S();
    const foreign = s._uid && s._uid !== a.uid;
    if (foreign) { if (m) { const st = await download(a, m); st._synced = m.upd; st._uid = a.uid; apply(st); return { kind: 'loaded', day: st.dayPtr }; }
      localStorage.removeItem(SKEY); W.load(); W.S()._uid = a.uid; W.saveNow(true); return { kind: 'fresh' }; }
    if (!m) { s._uid = a.uid; if (s.started) { s._upd = s._upd || Date.now(); W.saveNow(true); await upload(a, local()); s._synced = s._upd; } W.saveNow(true); return { kind: 'new' }; }
    if (!s.started) { const st = await download(a, m); st._synced = m.upd; st._uid = a.uid; apply(st); return { kind: 'loaded', day: st.dayPtr }; }
    s._uid = a.uid; W.saveNow(true);
    if (m.upd === (s._upd || 0)) return { kind: 'same' };
    return { kind: 'choose', remoteDay: m.day, localDay: s.dayPtr, meta: m }; },
  async useRemote(m) { const a = await current(); const st = await download(a, m); st._synced = m.upd; st._uid = a.uid; apply(st); },
  async useLocal() { const a = await current(); const s = W.S(); s._upd = Date.now(); W.saveNow(true); await upload(a, local()); s._synced = s._upd; W.saveNow(true); },
  async wipeRemote() { const a = await current(); const m = await remoteMeta(a); const n = Math.max((m && m.n) || 0, 1) + 2;
    for (let i = 0; i < n; i++) { try { await fs('DELETE', base(a) + '/parts/p' + i, a); } catch (e) {} } await fs('DELETE', base(a), a); const s = W.S(); delete s._synced; return true; },
  async logout(noPush) { if (!noPush) { clearTimeout(dirtyT); await Sync.push(true); } try { const auth = await fb(); await auth.signOut(); } catch (e) {} U.set(null); const s = W.S(); delete s._synced; W.saveNow(true); },
  async loginGoogle() { sessionStorage.setItem('wolf_redirect', '1'); try { const r = await Sync.login(); if (r.kind !== 'redirect') sessionStorage.removeItem('wolf_redirect'); return r; } catch (e) { sessionStorage.removeItem('wolf_redirect'); throw e; } },
  errText(e) { const c = (e && (e.code || e.message)) || ''; return /popup-closed|cancelled/.test(c) ? 'لم يتم اختيار إيميل' : c === 'offline' ? 'تعذر الاتصال' : /unauthorized-domain/.test(c) ? 'الرابط غير مسموح في Firebase' : 'تعذر الدخول'; }
};
W.sync = Sync;
/* Rückkehr nach Redirect-Anmeldung */
if (ON() && !U.get() && sessionStorage.getItem('wolf_redirect')) { sessionStorage.removeItem('wolf_redirect');
  fb().then(auth => auth.getRedirectResult()).then(async r => { if (r && r.user) { U.set({ uid: r.user.uid, email: r.user.email, name: r.user.displayName || '', photo: r.user.photoURL || '' }); const x = await Sync.afterLogin(); W.toast('✅ تم الدخول', 'gold'); W.go(x.kind === 'loaded' || x.kind === 'new' || x.kind === 'same' ? '#/home' : x.kind === 'fresh' ? '#/welcome' : '#/account'); W.route(); } }).catch(e => console.warn(e)); }

/* ---------- Bildschirm: Mein Konto ---------- */
const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
const chips = (arr) => '<div class="row" style="justify-content:center;gap:6px;flex-wrap:wrap;margin-top:14px">' + arr.map(t => '<span class="tag" style="font-size:12px">' + t + '</span>').join('') + '</div>';
const firstName = u => ((u && (u.name || u.email || '')) + '').split(/[\s@]/)[0];
W.screen('account', (el) => {
  const s = W.S(); const back = W.back('حسابي', s.started ? 'me' : 'welcome'); const u = U.get();
  const wolf = '<div style="width:76px;height:76px;margin:0 auto 12px">' + W.ICONS.wolf + '</div>';
  if (!ON()) { el.innerHTML = back + '<div class="card" style="text-align:center;padding:28px 18px">' + wolf + '<div class="big">الحساب غير مفعّل بعد</div><div class="small mut" style="margin-top:6px">تقدمك محفوظ على هذا الجهاز.</div>' + chips(['📱 هاتف', '💻 حاسوب', '📤 نقل بالتقرير']) + '</div>'; return; }
  if (u) { const nm = W.S().name || '';
    const av = '<div style="width:84px;height:84px;border-radius:50%;background:var(--gold);color:var(--gold-fg);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700">' + esc((nm || u.email || '?').charAt(0).toUpperCase()) + '</div>';
    el.innerHTML = back + '<div class="card" style="text-align:center;padding:28px 18px"><div style="display:flex;justify-content:center;margin-bottom:12px">' + av + '</div>'
      + (nm ? '<div class="big">' + esc(nm) + '</div>' : '') + '<div class="small mut de" style="margin-top:2px">' + esc(u.email) + '</div>'
      + '<div class="small" style="margin-top:14px;color:var(--green-fg)">☁️ محفوظ في حسابك ✅</div>' + chips(['📱 هاتف', '💻 حاسوب', '🔄 حفظ تلقائي']) + '</div>'
      + '<button class="btn gold wide" id="now" style="margin-top:12px">احفظ الآن</button>'
      + '<div style="text-align:center;margin-top:14px"><button id="out" style="background:none;border:0;color:var(--mut2);font-size:14px;text-decoration:underline;cursor:pointer">تسجيل الخروج</button></div>';
    W.$('#now', el).onclick = async () => { const b = W.$('#now', el); b.disabled = true; b.textContent = '…'; await Sync.pull(); const ok = await Sync.push(true); W.toast(ok ? '✅ تم الحفظ' : '⚠️ تحقق من الإنترنت', ok ? 'gold' : 'red'); W.route(); };
    W.$('#out', el).onclick = async () => { const b = W.$('#out', el); b.textContent = '…'; await Sync.logout(); W.toast('✅ تم الحفظ والخروج'); W.route(); };
    return; }
  el.innerHTML = back + '<div class="card" style="text-align:center;padding:30px 18px">' + wolf
    + '<div class="big">Wolfsweg</div><div class="small mut" style="margin-top:6px">رحلتك معك على الهاتف والحاسوب</div>'
    + '<button id="g" style="width:100%;max-width:340px;display:flex;align-items:center;justify-content:center;gap:12px;min-height:54px;margin:22px auto 0;border-radius:14px;border:1px solid #DADCE0;background:#fff;color:#1F1F1F;font-size:16px;font-weight:600;cursor:pointer">' + G + '<span>الدخول بحساب Google</span></button>'
    + '<div id="msg" class="small" style="min-height:20px;margin-top:10px"></div>'
    + chips(['🔒 بدون كلمة سر', '🔄 حفظ تلقائي', '📱 هاتف', '💻 حاسوب']) + '</div>';
  const msg = t => { W.$('#msg', el).innerHTML = t; };
  W.$('#g', el).onclick = async () => { if (!navigator.onLine) return msg('<span style="color:var(--red-fg)">لا يوجد اتصال بالإنترنت</span>'); msg('<span class="mut">…</span>');
    try { const r = await Sync.loginGoogle(); if (r.kind === 'redirect') return;
      if (r.kind === 'loaded') { W.toast('✅ أهلاً ' + (W.S().name || '') + '! تكمل من اليوم ' + r.day, 'gold'); W.go('#/home'); return; }
      if (r.kind === 'fresh') { W.go('#/welcome'); W.route(); return; }
      if (r.kind === 'new' || r.kind === 'same') { W.toast('✅ تم الدخول', 'gold'); W.go('#/home'); W.route(); return; }
      const box = W.modal('<div class="big" style="margin-bottom:12px;text-align:center">أي تقدم تكمل به؟</div>'
        + '<button class="btn gold wide" id="rem">☁️ الحساب · اليوم ' + r.remoteDay + '</button><button class="btn wide" id="loc" style="margin-top:8px">📱 هذا الجهاز · اليوم ' + r.localDay + '</button>');
      box.querySelector('#rem').onclick = async () => { await Sync.useRemote(r.meta); box.remove(); W.go('#/home'); };
      box.querySelector('#loc').onclick = async () => { await Sync.useLocal(); box.remove(); W.go('#/home'); }; }
    catch (e) { msg('<span style="color:var(--red-fg)">' + Sync.errText(e) + '</span>'); } };
});
})();
