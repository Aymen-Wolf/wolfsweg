/* Wolfsweg – Hauptbildschirme: Willkommen, Heute, Reise, Bibliothek, Ich, Einstellungen */
(function () {
'use strict';
const W = window.W, C = W.coach, esc = W.esc; const S = () => W.S();
const NAMES_DAY = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

W.screen('welcome', (el) => {
  const on = W.sync && W.sync.on(); const u = on && W.sync.user();
  const sk = [['🎧', 'اسمع'], ['📖', 'اقرأ'], ['✍️', 'اكتب'], ['🗣️', 'تكلّم']];
  el.innerHTML = '<div class="col" style="align-items:center;text-align:center;padding-top:26px;max-width:440px;margin:0 auto">'
    + '<div style="width:104px;height:104px">' + W.ICONS.wolf + '</div>'
    + '<div class="huge">رحلة الذئب</div><div class="de mut" style="font-size:17px">Wolfsweg · Jeden Tag ein Stück weiter.</div>'
    + '<div class="row" style="justify-content:center;gap:6px;flex-wrap:wrap"><span class="tag">📱 هاتف</span><span class="tag">💻 حاسوب</span><span class="tag">🎧 بدون إنترنت</span></div>'
    + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;margin-top:14px">' + sk.map(x => '<div class="card2" style="padding:12px 4px;text-align:center"><div style="font-size:26px">' + x[0] + '</div><div class="small" style="margin-top:4px;font-weight:600">' + x[1] + '</div></div>').join('') + '</div>'
    + '<div class="small mut" style="font-weight:600">رحلة 100 يوم</div>'
    + '<input id="nm" type="text" style="max-width:340px;width:100%;text-align:center;margin-top:8px" placeholder="اكتب اسمك" aria-label="اسمك" value="' + esc(S().name || '') + '">'
    + (u ? '<div class="small" style="color:var(--green-fg)">☁️ ' + esc(u.email) + '</div><button class="btn gold" id="go" style="width:100%;max-width:340px;font-size:18px">🐺 ابدأ رحلتي</button>'
      : on ? '<button class="btn gold" id="gl" style="width:100%;max-width:340px;font-size:17px">☁️ الدخول بـGoogle</button><button class="btn" id="go" style="width:100%;max-width:340px">🐺 ابدأ بدون حساب</button>'
      : '<button class="btn gold" id="go" style="width:100%;max-width:340px;font-size:18px">🐺 ابدأ رحلتي</button>')
    + '<div id="wm" class="small" style="min-height:18px"></div>'
    + '<button class="btn ghost small" id="imp">📂 لدي ملف تقرير: أكمل منه</button><input type="file" id="f" accept=".json" hidden>'
    + '<a class="small" href="#/help" style="color:var(--mut2)">❓ كيف أستعمل التطبيق؟</a></div>';
  const nameOf = () => (W.$('#nm', el).value || '').trim();
  const start = () => { const s = S(); s.started = new Date().toISOString(); s.startKey = W.todayKey(); s.lastAdvance = W.todayKey(); s.dayPtr = 1;
    s.name = nameOf(); if (W.sync && W.sync.user()) s._uid = W.sync.user().uid; C.dayState(1); W.saveNow(); W.go('#/home'); W.route(); };
  W.$('#go', el).onclick = () => { if (!nameOf()) { W.$('#wm', el).textContent = 'اكتب اسمك أولاً'; W.$('#nm', el).focus(); return; } start(); };
  const gl = W.$('#gl', el); if (gl) gl.onclick = async () => { const wm = W.$('#wm', el);
    if (!navigator.onLine) { wm.textContent = 'لا يوجد اتصال بالإنترنت'; return; } wm.textContent = '…';
    try { const r = await W.sync.loginGoogle(); if (r.kind === 'redirect') return;
      if (r.kind === 'loaded') { W.toast('✅ أهلاً ' + (S().name || '') + '! تكمل من اليوم ' + r.day, 'gold'); W.go('#/home'); return; }
      if (nameOf()) start(); else W.route(); }
    catch (e) { wm.textContent = W.sync.errText(e); } };
  W.$('#imp', el).onclick = () => W.$('#f', el).click();
  W.$('#f', el).onchange = async e => { const r = await C.importFile(e.target.files[0]); if (r === 'backup') { W.toast('✅ تم الاسترجاع'); setTimeout(() => location.reload(), 800); } else W.toast('ملف غير صالح', 'red'); };
});

W.screen('home', (el) => {
  C.advance(); if (C._next && Date.now() - C._next.at < 6000) { const ctx = C._next.debt; C._next = null; const n = C.nextHref(ctx) || (ctx ? C.nextHref(false) : null);
    if (n && !C.restToday()) { W.toast('التالي: ' + n.label, 'gold'); setTimeout(() => W.go(n.href), 50); return; } }
  const s = S(); const d = s.dayPtr; const D = C.dayData(d) || {}; const st = C.stage(d); const lv = C.level(d);
  const plan = C.today(); const all = C.tasksFor(d).filter(t => t.kind === 'core'); const doneN = all.filter(t => C.isDone(d, t.id)).length;
  const pct = all.length ? doneN / all.length : 0; const h = new Date().getHours(); const greet = h < 12 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
  const left = plan.now.reduce((a, t) => a + t.min, 0);
  const B = [15, 30, 45, 60, 90, 120, 180];
  let html = '<div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="row"><span style="width:42px;height:42px;display:inline-block">' + W.ICONS.wolf + '</span><div style="display:flex;flex-direction:column;align-items:flex-start"><div class="tiny mut de" style="display:block">Wolfsweg</div><div class="big de" style="display:block">' + greet + ', ' + esc(s.name || '') + '!</div></div></div>'
    + '<div class="row" style="gap:6px"><button class="thbtn" id="thb" aria-label="نهار / ليل">◐</button><div class="card2 row" style="padding:8px 12px;gap:6px;border-radius:999px">' + W.ICONS.fire + '<b>' + C.streak() + '</b><span class="small">يوماً</span></div></div></div>';
  if (C.reportDue()) html += '<button class="btn gold wide" id="rep" style="margin-bottom:12px;text-align:right">📤 مرّت ' + C.daysSinceReport() + ' أيام منذ آخر تقرير! حمّل تقريرك لتعرف حالتك</button>';
  html += '<div class="card row" style="gap:16px;margin-bottom:14px;background:#1B2A41;color:#F4F1EA">' + W.ring(pct, 92) + '<div style="flex:1"><div class="small" style="color:#B9C2D0">اليوم ' + d + ' · المرحلة ' + st.id + ' · ' + esc(lv.n) + '</div>'
    + '<div class="big" style="margin:2px 0">' + esc(D.topicAr || '') + '</div><div class="small de" style="color:#B9C2D0">' + esc(D.topicDe || '') + '</div>'
    + '<div class="small" style="color:#B9C2D0;margin-top:4px">' + doneN + ' من ' + all.length + ' مهام · ' + s.points + ' نقطة</div></div></div>';
  const rest = C.restToday(), restW = (s.rest || {}).wk === C.weekKey() && !rest ? s.rest.day : null;
  html += C.coachHtml(plan);
  html += '<div class="row" style="justify-content:space-between;gap:6px"><div class="h2" style="margin:6px 0">مهام اليوم <span class="tiny mut" style="font-weight:400">~' + plan.used + ' من ' + plan.budget + ' د</span></div><div class="row" style="gap:6px"><button class="restbtn' + (restW ? ' used' : '') + '" id="rest" title="' + (restW ? 'استُعملت عطلة هذا الأسبوع يوم ' + restW : 'عطلة هذا الأسبوع متاحة') + '">🌙</button></div></div>';
  if (rest) { html += '<div class="card" style="text-align:center"><div class="big">🌙 اليوم عطلة</div><div class="small mut" style="margin:6px 0 10px">لا مهام ولا دين اليوم، وسلسلة أيامك لا تنقطع. إن أردت: راجع أو أنهِ ديونك.</div><button class="btn" id="unrest">ألغِ العطلة</button></div>'; }
  { const dd = [...new Set(plan.debts.map(t => t.day))]; const nd = dd.length; const dTxt = nd === 1 ? 'يوم واحد' : nd === 2 ? 'يومان' : nd + ' أيام';
    if (nd) html += '<a class="debtcard" href="#/debts"><span class="dnum">' + nd + '</span><div style="flex:1;min-width:0"><div class="dt">ديوني: ' + dTxt + '</div><div class="tiny mut">' + plan.debts.length + ' مهام · ~' + plan.debts.reduce((a, t) => a + t.min, 0) + ' دقيقة</div></div><span class="chev">‹</span></a>';
    else if (!rest) html += '<div class="debtcard ok"><span class="dnum">✓</span><div style="flex:1;min-width:0"><div class="dt">لا ديون</div><div class="tiny mut">كل الأيام السابقة مكتملة</div></div></div>'; }
  html += '<div class="col"' + (rest ? ' hidden' : '') + '>';
  const fin = C.dayFinished();
  if (fin) html += '<details class="tiny mut" style="margin:4px 0 8px"><summary>✓ ' + plan.done.length + ' مهام منجزة اليوم</summary></details>';
  if (!fin) plan.done.forEach(t => { html += '<a class="task done" href="' + t.href + '" style="text-decoration:none;color:inherit"><div class="chk">' + W.ICONS.check + '</div><div style="flex:1"><div style="font-weight:600;text-decoration:line-through">' + esc(t.label) + '</div></div><span class="tiny">✓</span></a>'; });
  plan.now.concat(plan.ahead).forEach((t, i) => { const cls = i === 0 ? 'next' : '';
    html += '<a class="task ' + cls + '" href="' + t.href + '" style="text-decoration:none;color:inherit"><div class="chk"></div><div style="flex:1"><div style="font-weight:700">' + (t.ahead ? 'متقدّم · اليوم ' + t.day + ': ' : '') + esc(t.label) + '</div>'
      + '<div class="tiny mut">' + t.min + ' دقيقة' + (t.sub ? ' · ' + esc(t.sub) : '') + (t.kind === 'extra' ? ' · إضافي' : '') + (i === 0 ? ' · التالي الآن' : '') + '</div></div>' + (i === 0 ? '<span style="width:20px">' + W.ICONS.back.replace('M9 5l7 7-7 7', 'M15 5l-7 7 7 7') + '</span>' : '') + '</a>'; });
  if (!plan.now.length && !plan.ahead.length && !rest) html += C.dayFinished() ? C.rewardHtml() : '<div class="card" style="text-align:center"><div class="big">✓ مهام اليوم انتهت</div><div class="small mut" style="margin:6px 0">بقيت ديون من أيام سابقة: أنهِها من البطاقة الحمراء.</div><a class="btn" href="#/more" style="display:inline-block;text-decoration:none">📚 أريد أن أدرس أكثر</a></div>';
  if (plan.later.length) html += '<div class="tiny mut" style="margin-top:4px">لم تدخل في وقتك اليوم: ' + plan.later.map(t => esc(t.label)).join('، ') + ' · إضافية، لا تصير ديناً</div>';
  html += '</div>';
  const rv = (s.logs[W.todayKey()] || {}).review || 0; const learned = Object.keys(s.srs).filter(k => k[0] === 'w' && k.endsWith(':r')).length;
  html += '<div class="grid2" style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:8px">'
    + '<a class="card2" href="#/review/learned" style="text-decoration:none;color:inherit"><div style="font-weight:700">🧠 ما تعلّمته</div><div class="tiny mut">' + learned + ' كلمة</div></a>'
    + '<a class="card2" href="#/review" style="text-decoration:none;color:inherit"><div style="font-weight:700">📚 قائمتي الكبيرة</div><div class="tiny mut">' + rv + ' من ' + s.settings.goalWords + ' اليوم</div></a></div>';
  if (d <= 3) html += '<a class="card2" href="#/help" style="display:block;text-decoration:none;color:inherit;margin-top:10px">❓ <b>أول مرة؟</b> اقرأ دليل الاستعمال (دقيقتان) <span class="tiny mut">←</span></a>';
  if (D.think) html += '<div class="card2" style="margin-top:10px"><div class="row" style="justify-content:space-between"><div class="tiny mut">💭 فكّر بالألماني</div><div class="row" style="gap:6px"><button class="icon-btn" id="thS" style="width:34px;height:34px">' + W.ICONS.spk + '</button>' + (W.canListen() ? '<button class="icon-btn" id="thM" style="width:34px;height:34px">' + W.ICONS.mic + '</button>' : '') + '</div></div><div class="de-b" style="font-weight:600;margin-top:4px">' + esc(D.think.de || D.think) + '</div>' + (D.think.ar ? '<div class="tiny mut">' + esc(D.think.ar) + '</div>' : '') + '<div id="thR" class="small"></div><details class="tiny" style="margin-top:4px"><summary>مثال لجواب</summary><div class="de">' + esc(C.thinkExample(D.think.de || D.think)) + '</div></details></div>';
  el.innerHTML = html;
  W.$('#thb', el).onclick = () => W.toggleTheme();
  if (C.dayFinished() && s.celebrated !== W.todayKey()) { s.celebrated = W.todayKey(); W.save(); W.confetti && W.confetti(); }
  W.$('#rest', el).onclick = () => { if (C.restToday()) return; if ((s.rest || {}).wk === C.weekKey()) { W.toast('استعملت عطلة هذا الأسبوع يوم ' + s.rest.day); return; } if (confirm('هل تريد أن يكون اليوم عطلة؟ (مرة واحدة في الأسبوع)')) { C.setRest(true); W.route(); } };
  const ur = W.$('#unrest', el); if (ur) ur.onclick = () => { C.setRest(false); W.route(); };
  const thS = W.$('#thS', el); if (thS) thS.onclick = () => W.say(D.think.de || D.think, 'de');
  const thM = W.$('#thM', el); if (thM) thM.onclick = async () => { thM.disabled = true; W.$('#thR', el).textContent = '🎤 تكلّم…'; const r = await W.listen({ long: true, maxMs: 30000 }); thM.disabled = false; W.$('#thR', el).innerHTML = r.ok ? 'سمعت: <span class="de">' + esc(r.text) + '</span>' : 'لم أسمع شيئاً'; if (r.ok) W.log('tasks', 0); };
  W.$$('[data-coach]', el).forEach(b => b.onclick = () => W.go(b.dataset.coach));
  const nx = W.$('#nx', el); if (nx) nx.onclick = () => { if (C.nextNow()) W.route(); };
  const rp = W.$('#rep', el); if (rp) rp.onclick = () => C.reportDialog();
});

W.screen('more', (el) => { const L = C.bonus();
  el.innerHTML = '<div class="row" style="gap:8px;margin-bottom:10px"><a class="icon-btn" href="#/home" aria-label="رجوع">' + W.ICONS.back + '</a><div class="big">📚 أريد أن أدرس أكثر</div></div>'
    + '<div class="card2 small" style="margin-bottom:12px">هذه إضافات بعد برنامج الـ90 دقيقة. <b>لا تغيّر رحلتك ولا ترتيبها</b>، ولا تتقدّم بها أيام، ولا تصير ديناً إذا تركتها.</div>'
    + '<div class="col">' + L.map(t => '<a class="task" href="' + t.href + '" style="text-decoration:none;color:inherit"><div class="chk" style="border:0;font-size:20px">' + t.ico + '</div><div style="flex:1"><div style="font-weight:700">' + esc(t.label) + '</div><div class="tiny mut">' + esc(t.sub) + ' · إضافي</div></div></a>').join('') + '</div>';
});
W.screen('debts', (el) => { const p = C.today();
  let html = W.back('ديوني', 'home') + '<div class="tiny mut" style="margin-bottom:10px">ابدأ بالأولى، والتطبيق ينقلك إلى التالية.</div><div class="col">';
  if (!p.debts.length) html += '<div class="card" style="text-align:center"><div class="big">✅ لا ديون</div></div>';
  p.debts.forEach((t, i) => { html += '<a class="task' + (i === 0 ? ' next' : ' debt') + '" href="' + t.href + '" style="text-decoration:none;color:inherit"><div class="chk"></div><div style="flex:1"><div style="font-weight:700"><span class="tag red" style="font-size:11px">دين · اليوم ' + t.day + '</span> ' + esc(t.label) + '</div><div class="tiny mut">' + t.min + ' دقيقة' + (t.sub ? ' · ' + esc(t.sub) : '') + '</div></div></a>'; });
  el.innerHTML = html + '</div>'; });

const STAGE_IC = { ear: '<path d="M7 14a5 5 0 1 1 9-3c0 3-3 4-3 7a2 2 0 0 1-4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 7c1 1 2 3 2 5M3 12c0-2 1-4 2-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  track: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  talk: '<path d="M3 5h11v8H8l-3 3v-3H3zM14 9h7v8h-2v3l-3-3h-5v-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  valley: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  peak: '<path d="M3 20l7-13 4 6 2-3 5 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="18" cy="5" r="2" fill="none" stroke="currentColor" stroke-width="2"/>' };
W.screen('journey', (el) => {
  const s = S(); const d = s.dayPtr; const cur = C.stage(d); const lv = C.level(d);
  let html = '<div class="tiny mut">رحلة الذئب · 100 يوم</div><div class="h1">الطريق إلى القمة</div>';
  html += '<div class="hero" style="margin-bottom:14px"><svg viewBox="0 0 350 160" role="img" aria-label="ذئب في طريقه إلى القمة"><circle cx="270" cy="44" r="24" fill="#F2E6C4"/><circle cx="60" cy="28" r="1.4" fill="#fff"/><circle cx="130" cy="18" r="1.2" fill="#fff"/><circle cx="200" cy="38" r="1.4" fill="#fff"/>'
    + '<path d="M0 160 L70 88 L120 122 L190 52 L250 112 L300 80 L350 114 L350 160 Z" fill="#1B2A41"/><path d="M0 160 L50 126 L110 144 L170 106 L240 144 L300 120 L350 140 L350 160 Z" fill="#243858"/>'
    + '<path d="M30 154 C90 146 120 136 150 116 S 176 78 188 58" fill="none" stroke="#F2B134" stroke-width="2" stroke-dasharray="5 6"/>';
  const prog = Math.min(1, (d - 1) / 99); const px = 30 + prog * 158, py = 154 - prog * 96;
  html += '<circle cx="' + px.toFixed(0) + '" cy="' + py.toFixed(0) + '" r="7" fill="#F2B134"/></svg></div><div class="col">';
  C.STAGES.forEach(st => { const isCur = st === cur, past = d > st.to, lock = d < st.from; const p = isCur ? (d - st.from) / (st.to - st.from + 1) : past ? 1 : 0;
    html += '<div class="stage ' + (isCur ? 'cur' : lock ? 'lock' : '') + '"><div class="ic" style="color:' + (isCur || past ? '#F2B134' : 'var(--mut2)') + '"><svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">' + STAGE_IC[st.img] + '</svg></div>'
      + '<div style="flex:1"><div class="row" style="justify-content:space-between"><b>' + st.id + ' · ' + st.name + '</b><span class="tiny" style="color:var(--gold-t)">' + (isCur ? 'الآن' : past ? '✓' : '🔒') + '</span></div>'
      + '<div class="tiny mut" style="margin:2px 0 6px">الأيام ' + st.from + '–' + st.to + ' · ' + st.desc + '</div><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div></div></div>'; });
  const nxt = C.LEVELS.find(l => l.from > d);
  html += '</div><div class="row small mut" style="justify-content:space-between;margin-top:10px"><span>مستواك: <b class="de">' + lv.n + '</b> (' + lv.ar + ')</span>' + (nxt ? '<span>التالي: <span class="de">' + nxt.n + '</span> بعد ' + (nxt.from - d) + ' يوماً</span>' : '') + '</div>';
  html += '<div class="h2">ماذا يأتي ومتى</div><div class="card2 small" style="line-height:1.9">'
    + [['1', 'كل يوم: قصة، 50 كلمة، جمل، كلام قصير، سؤال مقابلة'], ['2', 'تبدأ بطاقات المراجعة (تعيد الكلمات حتى 3 أشهر)'], ['3', 'Shadowing: تتكلم مع الصوت'], ['4', 'الإملاء: تسمع وتكتب'], ['5', 'محاكي المحادثة (كل 3 أيام)'], ['7', 'اختبار الأسبوع (كل 7 أيام، يوم أخف)'], ['8', 'المرحلة B · «قل الجملة صحيحة»'], ['10', 'الرد السريع'], ['15', 'المرحلة C · الكلام التلقائي'], ['22–30', 'أسبوع المحادثة: رد سريع ومحاكي محادثة كل يوم'], ['31', 'المرحلة D · الرأي والنقاش'], ['66', 'المرحلة E · الطلاقة']]
      .map(x => '<div><b style="display:inline-block;min-width:58px">اليوم ' + x[0] + '</b>' + x[1] + '</div>').join('') + '<div class="tiny mut" style="margin-top:6px">في أيام معيّنة: «اقرأ» (رسائل وإعلانات) و«كتابة قصيرة» (WhatsApp وإيميل). عطلة أسبوعية 🌙 تختارها أنت.</div></div>';
  html += '<div class="h2">الأيام</div><div class="grid-l col" style="gap:8px">';
  (W.D.days || []).forEach((D, i) => { const n = i + 1; const comp = C.dayComplete(n); const open = n <= d;
    html += '<div class="card2 row" style="opacity:' + (open ? 1 : .5) + '"><b style="width:34px">' + n + '</b><div style="flex:1"><div class="small" style="font-weight:600">' + esc(D.topicAr) + '</div><div class="tiny mut de">' + esc(D.topicDe) + '</div></div><span class="tiny">' + (comp ? '✅' : n === d ? '🐺' : open ? '🔴' : '') + '</span></div>'; });
  html += '</div>'; el.innerHTML = html;
});

W.screen('lib', (el) => {
  const items = [
    ['review', '📚', 'قائمتي الكبيرة', 'مراجعتي الحرة: بالسمع أو مكتوبة · حسب المواضيع أو الترتيب الأصلي'], ['review/learned', '🧠', 'ما تعلّمته', 'كلمات الرحلة: استماع ومراجعة'], ['words', '📚', 'كل الكلمات', '12,000 كلمة · بحث · ⭐ صعبة · أعرفها'],
    ['cards', '📇', 'البطاقات', 'أفهم · أقول · أسمع · أكمل'], ['stories', '📖', 'القصص', 'استماع ← أسئلة ← نص · بودكاست'],
    ['phrases', '💬', 'جمل كل يوم وجمل الحوار', 'الأكثر استعمالاً'], ['quick', '⚡', 'الرد السريع', '3 ثوانٍ للرد'],
    ['sounds', '👂', 'الأصوات', 'ü ö ch r ei/ie · أزواج متشابهة'], ['numbers', '🔢', 'الأرقام والأوقات', 'الضغط، الأدوية، المواعيد'],
    ['grammar', '🧩', 'قل الجملة صحيحة', 'der/die/das، مكان الفعل، Perfekt'], ['speak', '🗣️', 'حزم الكلام', '30 موضوعاً من الحياة والتمريض'],
    ['minute', '⏱️', 'دقيقة الكلام', 'تكلم وسجّل صوتك'], ['sim', '🎭', 'محاكي المحادثة', 'مواقف حقيقية بالصوت'],
    ['reading', '📰', 'اقرأ', 'رسائل وإعلانات ونصوص حقيقية'], ['writing', '✍️', 'كتابة قصيرة', 'WhatsApp، إيميل، ملاحظات تمريض'],
    ['partner', '🤝', 'بطاقات الشريك', 'تدرّب مع صديقك'], ['search', '🔍', 'البحث', 'ابحث عن أي كلمة']];
  el.innerHTML = '<div class="h1">المكتبة</div><div class="grid2">' + items.map(x => '<a class="card2" href="#/' + x[0] + '" style="text-decoration:none;color:inherit;display:block"><div style="font-size:26px">' + x[1] + '</div><div style="font-weight:700;margin-top:6px">' + x[2] + '</div><div class="tiny mut" style="margin-top:2px">' + x[3] + '</div></a>').join('') + '</div>';
});

W.screen('me', (el) => {
  const s = S(); const d = s.dayPtr; const known = Object.keys(s.known).length; const cards = Object.keys(s.srs).length; const due = W.dueCards().length;
  const week = []; for (let i = 6; i >= 0; i--) { const k = W.addDays(W.todayKey(), -i); week.push([k, Math.round(((s.logs[k] || {}).sec || 0) / 60)]); }
  const mx = Math.max(30, ...week.map(w => w[1]));
  let html = '<div class="h1">أنا</div><div class="grid3">'
    + [[d, 'اليوم'], [C.streak(), 'يوماً متتالياً'], [s.points, 'نقطة'], [cards, 'بطاقة'], [due, 'مستحقة اليوم'], [C.storiesDone(), 'قصة']].map(x => '<div class="card2" style="text-align:center"><div class="big">' + x[0] + '</div><div class="tiny mut">' + x[1] + '</div></div>').join('') + '</div>';
  html += '<div class="h2">دقائقك هذا الأسبوع</div><div class="card"><div class="row" style="align-items:flex-end;height:120px;gap:8px">'
    + week.map(w => '<div style="flex:1;text-align:center"><div style="height:' + Math.round(w[1] / mx * 90) + 'px;background:var(--gold);border-radius:6px 6px 0 0;min-height:3px"></div><div class="tiny mut">' + NAMES_DAY[new Date(w[0] + 'T12:00').getDay()].slice(0, 3) + '</div><div class="tiny">' + w[1] + '</div></div>').join('') + '</div></div>';
  html += '<div class="h2">الشارات</div><div class="chips">' + C.BADGES.map(b => '<span class="tag ' + (s.badges[b[0]] ? 'gold' : '') + '">' + (s.badges[b[0]] ? '🏆 ' : '🔒 ') + b[1] + '</span>').join('') + '</div>';
  html += '<div class="h2">أدواتي</div><div class="col">'
    + '<a class="task" href="#/errors" style="text-decoration:none;color:inherit"><div style="font-size:22px">📕</div><div style="flex:1"><b>دفتر أخطائي</b><div class="tiny mut">' + s.errors.length + ' خطأ محفوظ</div></div></a>'
    + '<a class="task" href="#/test" style="text-decoration:none;color:inherit"><div style="font-size:22px">📝</div><div style="flex:1"><b>اختبارات الأسبوع</b><div class="tiny mut">' + Object.keys(s.tests).length + ' اختبار</div></div></a>'
    + '<button class="task" id="rep"><div style="font-size:22px">📤</div><div style="flex:1"><b>تحميل تقرير</b><div class="tiny mut">لأي مدة تختارها · فيه نسخة احتياطية · آخر مرة: ' + (s.lastReport || 'لم يُحمّل بعد') + '</div></div></button>'
    + '<button class="task" id="imp"><div style="font-size:22px">📥</div><div style="flex:1"><b>استيراد خطة أو نسخة احتياطية</b><div class="tiny mut">ملف json</div></div></button><input type="file" id="f" accept=".json" hidden>'
    + '<a class="task" href="#/account" style="text-decoration:none;color:inherit"><div style="font-size:22px">☁️</div><div style="flex:1"><b>حسابي والمزامنة</b><div class="tiny mut">' + (W.sync && W.sync.user() ? 'مسجّل: ' + esc(W.sync.user().email) : 'ادخل بـGoogle لتكمل على الهاتف والحاسوب') + '</div></div></a>'
    + '<a class="task" href="#/help" style="text-decoration:none;color:inherit"><div style="font-size:22px">❓</div><div style="flex:1"><b>دليل الاستعمال</b><div class="tiny mut">كيف أستعمل التطبيق خطوة بخطوة</div></div></a>'
    + '<a class="task" href="#/settings" style="text-decoration:none;color:inherit"><div style="font-size:22px">⚙️</div><div style="flex:1"><b>الإعدادات</b><div class="tiny mut">الوضع الليلي، الخط، الأصوات، الهدف اليومي</div></div></a></div>';
  if (s.notes.length) html += '<div class="h2">ملاحظات المدرب</div>' + s.notes.slice(-5).reverse().map(n => '<div class="card2" style="margin-bottom:6px"><div class="tiny mut">' + esc(n.at) + ' · ' + esc(n.from || '') + '</div><div class="small">' + esc(n.text) + '</div></div>').join('');
  el.innerHTML = html;
  W.$('#rep', el).onclick = () => C.reportDialog();
  W.$('#imp', el).onclick = () => W.$('#f', el).click();
  W.$('#f', el).onchange = async e => { const r = await C.importFile(e.target.files[0]);
    if (r === 'plan') { W.toast('✅ تم استيراد الخطة', 'gold'); W.route(); } else if (r === 'backup') { W.toast('✅ تم الاسترجاع'); setTimeout(() => location.reload(), 800); } else W.toast('ملف غير صالح', 'red'); };
});

W.screen('errors', (el) => {
  const s = S(); const K = { word: 'كلمة', dict: 'إملاء', pron: 'نطق', gram: 'قواعد', quiz: 'فهم', note: 'ملاحظة' };
  el.innerHTML = W.back('دفتر أخطائي', 'me') + '<div class="tiny mut" style="margin-bottom:8px">كل خطأ يُحفظ هنا وحده، ويعود إليك في البطاقات حتى تتقنه.</div>'
    + (s.errors.length ? s.errors.slice(0, 200).map(e => '<div class="card2" style="margin-bottom:6px"><div class="row" style="justify-content:space-between"><span class="tag red">' + (K[e.kind] || e.kind) + '</span><span class="tiny mut">' + esc(e.at) + '</span></div>'
      + (e.de ? '<div class="de-b" style="margin-top:6px;font-weight:600">' + esc(e.de) + '</div>' : '') + (e.got ? '<div class="de-b tiny" style="color:var(--red-fg)">' + esc(e.got) + '</div>' : '') + (e.ar ? '<div class="tiny mut">' + esc(e.ar) + '</div>' : '') + '</div>').join('') : '<div class="card mut">لا توجد أخطاء بعد 👍</div>');
});


/* ---------- Alle Audiodateien für offline herunterladen ---------- */
const AC = 'wolfsweg-audio'; let dlRun = null;
const audioDL = async (el) => { const st = W.$('#ast', el), bar = W.$('#abar', el), bc = W.$('#adc', el), ba = W.$('#ada', el), bs = W.$('#ads', el);
  const all = Object.values(W.audioIndex()); const coreH = new Set(window.WOLF_AUDIO_CORE || []); const core = all.filter(f => coreH.has(f.replace('.mp3', '')));
  if (!all.length) { st.textContent = 'الأصوات الطبيعية غير مثبتة في هذه النسخة.'; bc.hidden = ba.hidden = true; return; }
  if (!('caches' in window) || location.protocol === 'file:') { st.textContent = '💻 على الحاسوب كل الأصوات موجودة أصلاً في مجلد التطبيق.'; bc.hidden = ba.hidden = true; return; }
  if (!core.length) bc.hidden = true;
  bc.textContent = '📚 القصص والجمل (' + core.length + ')'; ba.textContent = '⬇️ كل الأصوات (' + all.length + ')';
  const have = async () => { const c = await caches.open(AC); return new Set((await c.keys()).map(r => r.url.split('/').pop())); };
  const show = (n, tot, run) => { const e = W.$('#ast') || st, b2 = W.$('#abar') || bar; e.textContent = run ? '⬇️ جارٍ التحميل: ' + n + ' من ' + tot : n >= tot ? '✅ كل الأصوات محمّلة: يعمل كل شيء بدون إنترنت' : 'محمّل: ' + n + ' من ' + tot + (core.length && core.every(f => H.has(f)) ? ' · القصص والجمل ✅' : ''); b2.style.width = Math.round(n / tot * 100) + '%'; };
  let H = await have(); show(all.filter(f => H.has(f)).length, all.length);
  const run = async (list) => { if (dlRun) return; if (!navigator.onLine) return W.toast('لا يوجد اتصال بالإنترنت', 'red');
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    const c = await caches.open(AC); H = await have(); const todo = list.filter(f => !H.has(f)); let done = list.length - todo.length, fail = 0;
    dlRun = { stop: false }; const me = dlRun; bs.hidden = false; bc.disabled = ba.disabled = true; show(done, list.length, 1);
    let i = 0; const worker = async () => { while (!me.stop && i < todo.length) { const f = todo[i++]; const url = new URL('audio/' + f, location.href).href;
        try { const r = await fetch(url); if (r.ok) { await c.put(url, r); done++; } else fail++; } catch (e) { fail++; }
        if (done % 25 === 0 || i >= todo.length) show(done, list.length, 1); } };
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    dlRun = null; H = await have(); if (W.$('#ast')) { show(all.filter(f => H.has(f)).length, all.length); const x = W.$('#ads'), y = W.$('#adc'), z = W.$('#ada'); if (x) x.hidden = true; if (y) y.disabled = false; if (z) z.disabled = false; }
    W.toast(me.stop ? '⏸ توقف التحميل. اضغط مرة أخرى للإكمال.' : fail ? '⚠️ بقي ' + fail + ' ملف. اضغط مرة أخرى للإكمال.' : '✅ تم تحميل كل الأصوات', fail || me.stop ? '' : 'gold'); };
  bc.onclick = () => run(core); ba.onclick = () => run(all); bs.onclick = () => { if (dlRun) dlRun.stop = true; };
  if (dlRun) { bs.hidden = false; bc.disabled = ba.disabled = true; } };
W.screen('settings', (el) => {
  const s = S(), st = s.settings; const dv = W.voices('de'), av = W.voices('ar'); const nAud = Object.keys(W.audioIndex()).length;
  const u = W.sync && W.sync.on() && W.sync.user();
  const opt = (list, cur) => '<option value="">تلقائي</option>' + list.map(v => '<option' + (v.name === cur ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('');
  const pills = (key, arr) => '<div class="chips">' + arr.map(x => '<button class="pill' + (String(st[key]) === String(x[0]) ? ' on' : '') + '" data-k="' + key + '" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  const sec = (t, body) => '<div class="card col"><b>' + t + '</b>' + body + '</div>';
  const sel = (id, arr, cur) => '<select id="' + id + '">' + arr.map(x => '<option value="' + x[0] + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
  el.innerHTML = W.back('الإعدادات', 'me') + '<div class="col">'
    + sec('👤 الحساب', '<label class="small">اسمك<input id="nm" type="text" value="' + esc(s.name || '') + '" placeholder="اكتب اسمك"></label>'
      + '<a class="task" href="#/account" style="text-decoration:none;color:inherit"><div style="font-size:20px">☁️</div><div style="flex:1"><b class="small">حسابي</b><div class="tiny mut">' + (!(W.sync && W.sync.on()) ? 'غير مفعّل' : u ? esc(u.email) + ' · محفوظ ✅' : 'الدخول بـGoogle') + '</div></div></a>')
    + sec('🎨 المظهر', pills('theme', [['auto', 'تلقائي'], ['day', '☀️ نهار'], ['night', '🌙 ليل']]) + '<div class="small">حجم الخط</div>' + pills('fs', [[0.9, 'صغير'], [1, 'عادي'], [1.15, 'كبير'], [1.3, 'كبير جداً']]))
    + sec('🔊 الأصوات', '<label class="small">الصوت الألماني 1<select id="vd">' + opt(dv, st.voiceDe) + '</select></label><label class="small">الصوت الألماني 2 (الحوارات)<select id="vd2">' + opt(dv, st.voiceDe2) + '</select></label>'
      + '<label class="small">الصوت العربي<select id="va">' + opt(av, st.voiceAr) + '</select></label>'
      + '<label class="small">سرعة الألماني: <b id="rv">' + st.rate + '</b><input type="range" min="0.6" max="1.3" step="0.05" id="rt" value="' + st.rate + '"></label>'
      + '<label class="small">سرعة العربي: <b id="rav">' + (st.rateAr || 1) + '</b><input type="range" min="0.6" max="1.4" step="0.05" id="ra" value="' + (st.rateAr || 1) + '"></label>'
      + '<div class="chips"><button class="pill" id="t1">🔊 جرّب الألماني</button><button class="pill" id="t2">🔊 جرّب العربي</button></div>'
      + '<div class="tiny mut">' + (nAud ? '✅ الأصوات الطبيعية: ' + nAud + ' ملف' : 'الأصوات الطبيعية غير مثبتة: يُستعمل صوت الجهاز') + '</div>')
    + sec('⬇️ الأصوات بدون إنترنت', '<div class="small" id="ast">…</div><div style="height:8px;background:var(--card2);border-radius:99px;overflow:hidden"><div id="abar" style="height:100%;width:0;background:var(--gold);transition:width .3s"></div></div>'
      + '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="adc" style="flex:1">📚 القصص والجمل</button><button class="btn gold" id="ada" style="flex:1">⬇️ كل الأصوات</button></div><button class="btn ghost" id="ads" hidden>⏸ إيقاف</button><div class="tiny mut">مرة واحدة وأنت على Wi-Fi. يمكنك الإيقاف والإكمال لاحقاً.</div>')
    + sec('📅 خطتي اليومية', '<div class="small">برنامجك اليومي ثابت: <b>ساعة ونصف (90 دقيقة)</b>. بعدها إن أردت: «أريد أن أدرس أكثر».</div>'
      + '<label class="small">بطاقات جديدة في اليوم' + sel('nc', [[10, '10'], [20, '20'], [30, '30'], [40, '40'], [60, '60'], [80, '80']], st.newCards) + '</label>'
      + '<label class="small">هدف المراجعة الحرة' + sel('gw', [[100, '100 كلمة'], [200, '200 كلمة'], [300, '300 كلمة'], [400, '400 كلمة'], [500, '500 كلمة']], st.goalWords) + '</label>'
      + '<div class="small">طريقة التكرار (الكلمات والجمل والقصص)</div>' + pills('mode', W.MODES.map(x => [x[0], x[1]])) + '<div class="tiny mut">' + esc(W.modeHelp[st.mode || 'fast']) + '</div>'
      + '<div class="small">عدد الدورات</div>' + pills('rounds', W.ROUNDS.map(r => [String(r), r ? '🔁 ' + r : '🔁 ∞'])))
    + sec('🎤 الميكروفون', '<button class="btn" id="mic">🎤 جرّب الميكروفون</button><div id="micr" class="small mut"></div>')
    + sec('📤 التقرير والنسخ الاحتياطي', '<label class="small">التذكير بتحميل التقرير كل' + sel('re', [[3, '3 أيام'], [5, '5 أيام'], [7, '7 أيام'], [10, '10 أيام'], [14, '14 يوماً']], st.reportEvery || 7) + '</label>'
      + '<div class="row" style="gap:8px"><button class="btn gold" id="rep" style="flex:1">📤 تحميل تقرير</button><button class="btn" id="imp" style="flex:1">📥 استيراد</button></div><input type="file" id="f" accept=".json" hidden>')
    + sec('🗂️ البيانات', '<button class="btn" id="dr">🎙️ حذف تسجيلاتي الصوتية</button><button class="btn" id="rs">مسح التقدم من هذا الجهاز فقط</button><div class="tiny mut">تقدمك في الحساب لا يُمسح.</div><button class="btn red" id="fresh">🔄 ابدأ من جديد: امسح كل شيء</button><div class="tiny mut">بعد التجربة: يمسح كل التقدم من هذا الجهاز' + (W.sync && W.sync.user() ? ' ومن حسابك' : '') + '، وتبدأ اليوم 1 نظيفاً. تبقى داخلاً بحسابك. أصوات التطبيق لا تُمسح.</div>')
    + sec('ℹ️ عن التطبيق', '<div class="small">Wolfsweg ' + W.VERSION + (s.startKey ? ' · بدأت: ' + esc(s.startKey) : '') + '</div><a class="small" href="#/help">❓ دليل الاستعمال</a>')
    + '</div>';
  W.$$('[data-k]', el).forEach(b => b.onclick = () => { const k = b.dataset.k; st[k] = (k === 'fs' || k === 'rounds') ? +b.dataset.v : b.dataset.v; W.saveNow(); W.applyTheme(); W.route(); });
  W.$('#nm', el).onchange = e => { const v = e.target.value.trim(); if (v) { s.name = v; W.saveNow(); W.toast('✅ تم حفظ الاسم'); } };
  W.$('#rt', el).oninput = e => { st.rate = +e.target.value; W.$('#rv', el).textContent = st.rate; W.save(); };
  W.$('#ra', el).oninput = e => { st.rateAr = +e.target.value; W.$('#rav', el).textContent = st.rateAr; W.save(); };
  W.$('#vd', el).onchange = e => { st.voiceDe = e.target.value; W.save(); }; W.$('#vd2', el).onchange = e => { st.voiceDe2 = e.target.value; W.save(); }; W.$('#va', el).onchange = e => { st.voiceAr = e.target.value; W.save(); };
  W.$('#nc', el).onchange = e => { st.newCards = +e.target.value; W.save(); };
  W.$('#gw', el).onchange = e => { st.goalWords = +e.target.value; W.save(); };
  W.$('#re', el).onchange = e => { st.reportEvery = +e.target.value || 7; W.save(); };
  W.$('#t1', el).onclick = () => W.say('Hallo! Ich lerne jeden Tag Deutsch.', 'de');
  W.$('#t2', el).onclick = () => W.say('مرحباً، هذا هو الصوت العربي.', 'ar');
  W.$('#mic', el).onclick = async () => { const r = W.$('#micr', el); if (!W.canListen || !W.canListen()) { r.textContent = 'التعرف على الكلام غير متاح هنا. افتح التطبيق في Chrome من رابط https.'; return; }
    r.textContent = '🎤 قل: Guten Morgen, wie geht es Ihnen?'; const x = await W.listen({ maxMs: 6000 }); r.textContent = x.text ? '✅ سمعت: «' + x.text + '»' : '⚠️ لم أسمع شيئاً. اسمح للميكروفون وأعد.'; };
  audioDL(el);
  W.$('#rep', el).onclick = () => C.reportDialog();
  W.$('#imp', el).onclick = () => W.$('#f', el).click();
  W.$('#f', el).onchange = async e => { const r = await C.importFile(e.target.files[0]); if (r === 'plan') { W.toast('✅ تم استيراد الخطة', 'gold'); W.route(); } else if (r === 'backup') { W.toast('✅ تم الاسترجاع'); setTimeout(() => location.reload(), 800); } else W.toast('ملف غير صالح', 'red'); };
  W.$('#dr', el).onclick = async () => { const L = await W.recList(); if (!L.length) return W.toast('لا توجد تسجيلات'); if (!confirm('حذف ' + L.length + ' تسجيل صوتي من هذا الجهاز؟')) return; for (const x of L) await W.recDel(x.id); W.toast('✅ تم الحذف'); };
  W.$('#fresh', el).onclick = async () => { const acc = W.sync && W.sync.user(); if (!confirm('مسح كل التقدم' + (acc ? ' من هذا الجهاز ومن حسابك' : '') + ' والبدء من جديد؟')) return; if (!confirm('متأكد؟ لا يمكن التراجع.')) return;
    if (acc) { if (!navigator.onLine) { W.toast('تحتاج إنترنت لمسح تقدمك من الحساب'); return; } try { await W.sync.wipeRemote(); } catch (e) { W.toast('تعذر مسح الحساب: ' + (e.message || '')); return; } }
    const keep = W.S()._uid; try { const k = Object.keys(localStorage).filter(x => /^wolfsweg/.test(x) && !/user/i.test(x)); k.forEach(x => localStorage.removeItem(x)); } catch (e) {}
    W.load(); if (keep) { W.S()._uid = keep; W.saveNow(true); } W.toast('✅ تم المسح. ابدأ من جديد', 'gold'); setTimeout(() => { location.href = location.pathname; }, 600); };
  W.$('#rs', el).onclick = async () => { if (!confirm('مسح كل التقدم من هذا الجهاز؟')) return; if (!confirm('متأكد؟ لا يمكن التراجع على هذا الجهاز.')) return; if (W.sync && W.sync.user()) await W.sync.logout(true); W.reset(); };
});

/* ---------- Hilfe ---------- */
W.screen('help', (el) => {
  const sec = (t, items) => '<div class="card" style="margin-bottom:10px"><div class="h2" style="margin-top:0">' + t + '</div><div class="col small">' + items.map(x => '<div>' + x + '</div>').join('') + '</div></div>';
  el.innerHTML = W.back('دليل الاستعمال', 'me')
    + sec('🐺 الفكرة باختصار', ['100 يوم، كل يوم موضوع واحد. كل شيء في اليوم يدور حول هذا الموضوع: الكلمات، الجمل، القصة، والكلام.', 'الهدف: أن <b>تسمع وتفهم وتتكلم</b> بدون أن تترجم في رأسك.'])
    + sec('📅 يومك خطوة بخطوة', ['1) افتح <b>اليوم</b> واختر كم عندك من الوقت.', '2) اضغط المهمة المضيئة بالذهبي: هي <b>التالية الآن</b>. افعل المهام بالترتيب.', '3) في آخر كل مهمة اضغط <b>تم</b> لتُحسب.', '4) ما لم تنهه يبقى <span style="color:var(--red-fg)">ديناً</span> للغد (يومان كحد أقصى)، ثم لا يتقدم اليوم الجديد حتى تخفف الديون.'])
    + sec('🎯 هدفك: الكلام خلال 30 يوماً', ['تتكلم من اليوم الأول: قل كل جملة بصوت عالٍ، حتى لو لم يُطلب منك.', 'الأيام 1–7: الأذن · 8–14: الفهم والتكرار · 15–30: الكلام التلقائي · الأسبوع 4: أسبوع المحادثة.', 'في «الرحلة» ترى «ماذا يأتي ومتى».'])
    + sec('🔁 طرق التكرار (الزر فوق القوائم)', ['⚡ <b>سريع</b>: ألماني ← عربي ← ألماني.', '▶ <b>عادي</b>: ألماني ×2 ← عربي ← توقف قصير تقولها أنت ← ألماني.', '🐢 <b>بطيء</b>: ألماني ×3 ← عربي ← توقف ← ألماني.', '✨ <b>تلقائي</b>: الجديدة عادي، الصعبة ⭐ بطيء، المعروفة سريع. مناسب في البداية.', '🧠 <b>تفكير</b>: عربي ← توقف تقولها أنت ← ألماني ×2. للمراجعة.', '🔁 <b>الدورات</b>: كم مرة تُعاد القائمة (1، 2، 3، 5، ∞ حتى تضغط ⏸).', '☐ علّم كلمات أو جملاً، ثم «▶ المختار» تسمع هذه فقط.', 'القصص بلا تكرار للجمل حتى تبقى طبيعية: فقط السرعة والدورات.'])
    + sec('🐺 المدرب، الديون والعطلة', ['سطر المدرب في الأعلى: اضغطه لترى النصائح.', '📌 الدين: فقط من يوم بدأته ولم تكمله (حتى 3 أيام). الرقم الأحمر = عدد أيام الدين، والأخضر ✓ = لا ديون. يوم لا تفتح فيه التطبيق لا يصبح ديناً.', '🌙 عطلة مرة في الأسبوع، تختار اليوم بنفسك.', 'بعد كل مهمة ينقلك التطبيق إلى التالية.'])
    + sec('📚 المراجعتان', ['🧠 <b>ما تعلّمته</b>: كلمات الرحلة (بعد «تم» في كلمات اليوم). البطاقات تعيدها حتى 3 أشهر.', '📚 <b>قائمتي الكبيرة</b>: كل الـ12,000 كلمة، مراجعتك الحرة. تختار الهدف (100–500) في الشاشة نفسها. لا تُحسب من وقتك ولا تصبح ديناً.'])
    + sec('🎧 القصة (أهم مهمة)', ['استمع مرتين <b>بدون نص</b>. لا بأس إن لم تفهم كل شيء.', 'ثم 3 أسئلة، ثم النص، والترجمة في الأخير فقط (اضغط على الجملة لتراها).', 'غيّر السرعة من الأزرار ×0.8 … ×1.2. ابدأ بطيئاً، ثم أسرع كل أسبوع.'])
    + sec('🃏 البطاقات', ['الكلمات التي لا تعرفها تدخل البطاقات تلقائياً عند الضغط على «تم» في كلمات اليوم.', 'قيّم نفسك بصدق: <b>نسيت</b> تعود بعد دقائق، <b>صعبة</b> و<b>جيدة</b> بعد أيام، <b>سهلة</b> بعد أيام طويلة.'])
    + sec('🗣️ الكلام', ['اضغط 🎤 وتكلم بصوت عالٍ. التطبيق يكتب ما سمعه ويعطيك نسبة.', 'إذا لم يعمل الميكروفون: افتح التطبيق من رابط GitHub (https) واسمح للميكروفون.', 'سجّل صوتك في «دقيقة الكلام» واسمعه بعد أسبوع: ستسمع الفرق.'])
    + sec('🔁 المراجعة الحرة', ['من «📚 قائمتي الكبيرة»: كلمات تعرفها يومياً، بالسماع أو بالكتابة.', 'وقتها لا يُحسب من خطة اليوم. ⭐ = الكلمات الصعبة فقط.'])
    + sec('💼 المقابلة', ['سؤال واحد كل يوم في المهام. ومن تبويب «المقابلة»: الأسلوب، قصتك، كل الأسئلة، ومقابلة تجريبية.', 'قبل مقابلة حقيقية: املأ «مقابلة حقيقية» باسم المؤسسة والمحاورين.'])
    + sec('☁️ الحساب (الأساسي)', ['ادخل بـGoogle: تضغط الزر وتختار إيميلك، بدون كلمة سر.', 'يُحفظ تقدمك في حسابك تلقائياً. على أي جهاز آخر ادخل بنفس الإيميل فتكمل من حيث توقفت.', 'تبقى داخلاً حتى تضغط «تسجيل الخروج» (يحفظ ثم يخرج).'])
    + sec('📤 التقرير والنسخ الاحتياطي', ['يُحفظ كل شيء تلقائياً في الجهاز أيضاً.', '«أنا ← تحميل تقرير»: اختر المدة (يوم، 3 أيام، أسبوع…). الملف فيه ملخص يفهمه أي مساعد ذكي، وهو أيضاً نسختك الاحتياطية.', 'زر «نسخ الملخص» ينسخ التقرير كنص لتلصقه مباشرة في أي شات.', 'بعد كل أسبوع (أو المدة التي تختارها في الإعدادات) تظهر بطاقة ذهبية تذكّرك بتحميل التقرير.', 'بدون حساب؟ على جهاز جديد: «📂 لدي ملف تقرير: أكمل منه» واختر آخر ملف تقرير.'])
    + sec('⬇️ بدون إنترنت', ['على الهاتف: «الإعدادات ← الأصوات بدون إنترنت ← كل الأصوات» مرة واحدة على Wi-Fi، فيعمل كل شيء فوراً حتى بدون إنترنت.'])
    + sec('💡 نصائح', ['15 دقيقة كل يوم أفضل من 3 ساعات مرة في الأسبوع.', 'استمع للقصص القديمة في «البودكاست» وأنت تمشي أو تطبخ.', 'تكلم مع صديقك ببطاقات الشريك على WhatsApp: قاعدة واحدة — الألمانية فقط 😄']);
});
})();
