/* Wolfsweg – Geschichten: Liste, Hören ×2 → Fragen → Text → Übersetzung, Diktat, Shadowing, Nacherzählen, Podcast */
(function () {
'use strict';
const W = window.W, C = W.coach, esc = W.esc; const S = () => W.S();
const story = id => (W.D.stories || []).find(s => s.id === id);
const SCN = window.WOLF_SCENES || {};
const scene = st => '<div class="hero" style="margin-bottom:12px">' + (SCN[st.scene] || SCN.default || '') + '</div>';
const isAlt = (st, ln) => ln.v ? ln.v === 'B' : (ln.sp === 'B' || ln.sp === 'C');
const lineRate = (d) => 1; const lineRateAlt = (d) => { const s = S(); const base = C.stage(d || s.dayPtr).rate; const q = []; Object.values(s.logs).forEach(l => (l.q || []).forEach(x => q.push(x.score)));
  const last = q.slice(-3); if (last.length === 3 && last.reduce((a, b) => a + b, 0) / 3 < 67) return Math.max(0.75, base - 0.1); return base; };

/* ---------- Liste ---------- */
W.screen('stories', (el) => {
  const s = S(); const done = new Set(); Object.values(s.logs).forEach(l => (l.stories || []).forEach(x => done.add(x.id)));
  const L = W.D.stories || [];
  el.innerHTML = W.back('القصص', 'lib') + '<button class="btn gold wide" id="pod" style="margin-bottom:12px">🎧 وضع البودكاست: القصص التي أنهيتها وراء بعضها</button><div class="col">'
    + L.map((st, i) => (i === 0 || L[i - 1].level !== st.level ? '<div class="h2">' + ({ A: '🅰 المستوى A · سهل', B: '🅱 المستوى B', C: '© المستوى C', D: '🅳 المستوى D', E: '🅴 المستوى E · صعب' }[st.level] || st.level) + ' <span class="tiny mut">(' + L.filter(x => x.level === st.level && done.has(x.id)).length + '/' + L.filter(x => x.level === st.level).length + ')</span></div>' : '') + '<a class="task' + (done.has(st.id) ? ' done' : '') + '" href="#/story/' + st.id + '" style="text-decoration:none;color:inherit"><div class="chk">' + (done.has(st.id) ? W.ICONS.check : '') + '</div><div style="flex:1"><div style="font-weight:700">' + esc(st.titleAr) + '</div><div class="tiny mut"><span class="de">' + esc(st.titleDe) + '</span> · اليوم ' + st.day + ' · ' + esc(st.level) + ' · ' + (st.cat === 'pflege' ? '🏥' : '🌍') + '</div></div></a>').join('') + '</div>';
  W.$('#pod', el).onclick = () => W.go('#/podcast');
});

/* ---------- Spieler ---------- */
const playLines = async (st, from, opt) => { const tok = W.speakToken(); const n = opt.reps || 1; for (let k = from; k < st.lines.length; k++) { if (W.speakToken() !== tok) return false;
    opt.onLine && opt.onLine(k); for (let r = 0; r < n; r++) { await W.say(st.lines[k].de, 'de', { rate: opt.rate, alt: isAlt(st, st.lines[k]) }); await W.wait(r < n - 1 ? 500 : (opt.gap || 350)); if (W.speakToken() !== tok) return false; } }
  return W.speakToken() === tok; };
/* v1.3: Wiederholung je Satz nach Modus (تلقائي: Hoeren 1 = 1×, Hoeren 2 = 2×) */
const storyReps = () => 1;   /* Geschichten laufen natuerlich, ohne Satz-Wiederholung (Aymen 25.12) */
const pbStory = (play) => '<div class="pbar" style="justify-content:center">' + (play ? '<button class="btn gold" data-pb="play">▶ استمع</button><button class="btn" data-pb="stop" aria-label="إيقاف">⏸</button>' : '') + '<button class="pill" data-pb="rounds" title="عدد مرات القصة">🔁 ' + ((S().settings.rounds == null ? 1 : S().settings.rounds) || '∞') + '</button></div>';

W.screen('story', (el, id, mode, d) => {
  const st = story(id); if (!st) { el.innerHTML = W.back('القصة', 'stories') + '<div class="card">القصة غير موجودة</div>'; return; }
  if (mode === 'diktat') return diktat(el, st, +d);
  if (mode === 'shadow') return shadow(el, st, +d);
  if (mode === 'retell') return retell(el, st, +d);
  d = mode === 'day' ? +d : 0; let rate = lineRate(d);
  const steps = [['l1', 'استماع 1'], ['l2', 'استماع 2'], ['q', 'أسئلة'], ['t', 'النص'], ['tr', 'ترجمة'], ['v', 'كلمات']]; let step = 0, qi = 0, qscore = 0;
  const head = () => W.back(st.titleAr, d ? 'home' : 'stories') + '<div class="tiny mut" style="margin:-4px 0 8px"><span class="de">' + esc(st.titleDe) + '</span> · ' + esc(st.level) + '</div>' + scene(st)
    + '<div class="row" style="gap:6px;margin-bottom:10px">' + steps.map((x, k) => '<div style="flex:1;text-align:center"><div class="bar"><i style="width:' + (k <= step ? 100 : 0) + '%"></i></div><div class="tiny" style="color:' + (k === step ? 'var(--gold-t)' : 'var(--mut2)') + ';margin-top:3px">' + x[1] + '</div></div>').join('') + '</div>';
  const speeds = () => '<div class="chips" style="justify-content:center">' + [0.8, 0.9, 1, 1.1, 1.2].map(r => '<button class="pill' + (Math.abs(r - rate) < .01 ? ' on' : '') + '" data-r="' + r + '">' + r + '×</button>').join('') + '</div>';
  const bindSpeeds = () => W.$$('[data-r]', el).forEach(b => b.onclick = () => { rate = +b.dataset.r; W.stopSpeak(); render(); });
  const render = () => { W.stopSpeak(); const k = steps[step][0];
    if (k === 'l1' || k === 'l2') {
      el.innerHTML = head() + '<div class="card" style="text-align:center"><div style="font-weight:700">' + (k === 'l1' ? 'الاستماع 1 من 2' : 'الاستماع 2 من 2') + ' · بدون نص</div><div class="small mut" style="margin:6px 0 12px">افهم الفكرة العامة فقط.</div>'
        + '<div class="row" style="justify-content:center;gap:8px;margin-bottom:10px">' + Object.entries(st.speakers || {}).filter(([kk]) => kk !== 'N').map(([kk, n]) => '<span class="tag ' + (kk === 'A' ? 'gold' : '') + '">' + esc(n) + '</span>').join('') + '</div>'
        + '<div class="bar" style="margin:10px 0"><i id="pg" style="width:0%"></i></div><div class="row" style="justify-content:center;gap:14px"><button class="icon-btn" id="rw" aria-label="من البداية">' + W.ICONS.repeat + '</button><button class="icon-btn gold" id="pp" style="width:72px;height:72px" aria-label="تشغيل">' + W.ICONS.play + '</button></div>'
        + '<div style="margin-top:12px">' + speeds() + '</div><div style="margin-top:8px">' + pbStory() + '</div></div><button class="btn wide" id="nx" style="margin-top:12px">' + (k === 'l1' ? 'التالي: الاستماع 2' : 'التالي: الأسئلة') + '</button>';
      let playing = false, pos = 0;
      const pp = W.$('#pp', el);
      const run = async () => { playing = true; pp.innerHTML = W.ICONS.pause; let first = true;
        const ok = await W.loopRounds(async () => { const r = await playLines(st, first ? pos : 0, { rate, reps: storyReps(k), onLine: n => { pos = n; const g = W.$('#pg', el); if (g) g.style.width = Math.round(n / st.lines.length * 100) + '%'; } }); first = false; return r; });
        playing = false; pp.innerHTML = W.ICONS.play; if (ok) { pos = 0; const g = W.$('#pg', el), x = W.$('#nx', el); if (g) g.style.width = '100%'; if (x) { x.classList.add('gold'); x.scrollIntoView({ block: 'nearest' }); } } };
      pp.onclick = () => { if (playing) { W.stopSpeak(); playing = false; pp.innerHTML = W.ICONS.play; } else run(); };
      W.$('#rw', el).onclick = () => { W.stopSpeak(); pos = 0; setTimeout(run, 200); };
      W.$('#nx', el).onclick = () => { step++; render(); }; bindSpeeds(); W.bindPlaybar(el, { play: () => {} }); setTimeout(run, 500);
    }
    if (k === 'q') { const Q = st.q || []; if (qi >= Q.length) { const sc = Q.length ? Math.round(qscore / Q.length * 100) : 100; W.logPush('q', { id: st.id, score: sc });
        el.innerHTML = head() + '<div class="flash"><div class="emo">' + (sc >= 67 ? '🏆' : '💪') + '</div><div class="big">فهمت ' + qscore + ' من ' + Q.length + '</div><div class="mut small">' + (sc >= 67 ? 'ممتاز! أذنك تتقدم.' : 'لا بأس. ستسمعها الآن مع النص.') + '</div><button class="btn gold" id="nx">التالي: النص</button></div>';
        W.$('#nx', el).onclick = () => { step++; render(); }; return; }
      const q = Q[qi]; el.innerHTML = head() + '<div class="card"><div class="tiny mut">السؤال ' + (qi + 1) + ' من ' + Q.length + '</div><div class="de-b big" style="margin:8px 0">' + esc(q.q) + '</div><div class="tiny mut">' + esc(q.qAr || '') + '</div>'
        + '<button class="icon-btn" id="sq" style="margin-top:6px">' + W.ICONS.spk + '</button></div><div class="col" style="margin-top:10px">' + q.opts.map((o, j) => '<button class="task" data-o="' + j + '"><div class="chk">' + (j + 1) + '</div><div class="de-b" style="flex:1">' + esc(o) + '</div></button>').join('') + '</div>';
      W.$('#sq', el).onclick = () => W.say(q.q, 'de');
      W.$$('[data-o]', el).forEach(b => b.onclick = () => { const j = +b.dataset.o; const ok = j === q.a; if (ok) qscore++; else W.addError('quiz', { de: q.q + ' → ' + q.opts[q.a], ar: q.qAr });
        W.$$('[data-o]', el).forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.style.background = 'var(--green-bg)'; }); if (!ok) b.style.background = 'var(--red-bg)';
        setTimeout(() => { qi++; render(); }, 1100); }); }
    if (k === 't' || k === 'tr') { const tr = k === 'tr';
      el.innerHTML = head() + '<div class="card2 small mut" style="margin-bottom:8px">' + (tr ? 'اضغط على أي جملة لترى ترجمتها. الترجمة آخر خطوة، فلا تعتمد عليها.' : 'استمع مرة ثالثة مع النص. اضغط على أي جملة لتسمعها وحدها.') + '</div>'
        + pbStory(true).replace('</div>', (tr ? '<button class="pill" id="all">أظهر كل الترجمة</button>' : '') + '</div>') + '<div>' + '</div>' + speeds()
        + '<div style="margin-top:8px">' + st.lines.map((ln, j) => '<div class="line" id="ln' + j + '" data-j="' + j + '"><div class="de-b">' + (ln.sp !== 'N' ? '<span class="spk">' + esc((st.speakers || {})[ln.sp] || ln.sp) + '</span>' : '') + esc(ln.de) + '</div>' + (tr ? '<div class="ar" hidden>' + esc(ln.ar) + '</div>' : '') + '</div>').join('') + '</div>'
        + '<button class="btn gold wide" id="nx" style="margin-top:12px">' + (tr ? 'التالي: كلمات القصة' : 'التالي: الترجمة') + '</button>';
      const hl = n => { W.$$('.line.on', el).forEach(x => x.classList.remove('on')); const L = W.$('#ln' + n, el); if (L) { L.classList.add('on'); L.scrollIntoView({ block: 'nearest' }); } };
      W.bindPlaybar(el, { play: () => W.loopRounds(() => playLines(st, 0, { rate, reps: 1, onLine: hl })) });
      W.$$('.line', el).forEach(L => L.onclick = () => { const j = +L.dataset.j; W.stopSpeak(); hl(j); const a = W.$('.ar', L); if (a) a.hidden = false; W.say(st.lines[j].de, 'de', { rate, alt: isAlt(st, st.lines[j]) }); });
      const all = W.$('#all', el); if (all) all.onclick = () => W.$$('.ar', el).forEach(a => a.hidden = false);
      W.$('#nx', el).onclick = () => { step++; render(); }; bindSpeeds(); }
    if (k === 'v') { const V = st.vocab || [];
      el.innerHTML = head() + '<div class="h2" style="margin-top:0">كلمات القصة المهمة</div><div class="col">' + V.map((v, j) => '<div class="card2 row"><div style="flex:1">' + W.deHtml(v[0]) + '<div class="tiny mut">' + esc(v[1]) + '</div></div><button class="icon-btn" data-s="' + j + '">' + W.ICONS.spk + '</button><button class="pill" data-a="' + j + '">+ للمراجعة</button></div>').join('') + '</div>'
        + '<button class="btn gold wide" id="fin" style="margin-top:14px">أنهيت القصة ✓</button>';
      W.$$('[data-s]', el).forEach(b => b.onclick = () => W.say(W.cleanDe(V[+b.dataset.s][0]), 'de'));
      W.$$('[data-a]', el).forEach(b => b.onclick = () => { W.addCard('s:' + st.id + 'v' + b.dataset.a + ':r'); b.textContent = '✓'; b.disabled = true; });
      W.$('#fin', el).onclick = () => { W.logPush('stories', { id: st.id }); (st.vocab || []).forEach((v, j) => W.addCard('s:' + st.id + 'v' + j + ':r', W.addDays(W.todayKey(), 1)));
        if (d) C.done(d, 'story'); W.addPoints(30, 'قصة'); C.badges(); W.go(d ? '#/home' : '#/stories'); }; }
  };
  render();
});

/* ---------- Diktat ---------- */
const align = (target, got) => { const a = W.norm(target).split(' '), b = W.norm(got).split(' ').filter(Boolean); const T = W.cleanDe(target).split(/\s+/);
  const m = a.length, n = b.length; const L = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = (a[i] === b[j] || W.lev(a[i], b[j]) <= (a[i].length > 6 ? 1 : 0)) ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, ok = 0; while (i < m && j < n) { if (a[i] === b[j] || W.lev(a[i], b[j]) <= (a[i].length > 6 ? 1 : 0)) { out.push(['ok', T[i] || a[i]]); ok++; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { out.push(['miss', T[i] || a[i]]); i++; } else { out.push(['bad', b[j]]); j++; } }
  while (i < m) { out.push(['miss', T[i] || a[i]]); i++; } while (j < n) { out.push(['bad', b[j]]); j++; }
  return { parts: out, score: Math.round(ok / Math.max(1, m) * 100) }; };
W.align = align;
function diktat(el, st, d) {
  const cand = st.lines.filter(l => { const n = l.de.split(/\s+/).length; return n >= 4 && n <= 14; }); const lines = cand.length >= 6 ? cand.slice(0, 12).filter((_, k) => k % 2 === 0).slice(0, 6) : st.lines.slice(0, 6);
  let k = 0; const scores = [];
  const render = () => { if (k >= lines.length) { const avg = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length));
      el.innerHTML = W.back('الإملاء', d ? 'home' : 'stories') + '<div class="flash"><div class="emo">' + (avg >= 85 ? '🏆' : '✍️') + '</div><div class="big">نتيجتك: ' + avg + '%</div><div class="mut small">الكلمات التي أخطأت فيها دخلت دفتر أخطائك.</div><button class="btn gold" id="ok">تم ✓</button></div>';
      W.$('#ok', el).onclick = () => { if (d) C.done(d, 'diktat'); if (avg >= 85) W.addPoints(20, 'إملاء'); W.go(d ? '#/home' : '#/stories'); }; return; }
    const ln = lines[k];
    el.innerHTML = W.back('الإملاء · ' + (k + 1) + ' من ' + lines.length, d ? 'home' : 'stories') + '<div class="card col"><div class="small mut">استمع واكتب الجملة كما سمعتها</div><div class="row" style="gap:8px"><button class="btn gold" id="p1">▶ استمع</button><button class="btn" id="p2">🐢 بطيء</button></div>'
      + '<input type="text" id="in" class="de-b" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Schreib hier…"><button class="btn gold" id="ck">تحقق</button><div id="res"></div></div>';
    const play = r => W.say(ln.de, 'de', { rate: r, alt: isAlt(null, ln) }); W.$('#p1', el).onclick = () => play(lineRate(d)); W.$('#p2', el).onclick = () => play(0.7); setTimeout(() => play(lineRate(d)), 400);
    W.$('#ck', el).onclick = () => { const got = W.$('#in', el).value; const r = align(ln.de, got); scores.push(r.score); W.logPush('dict', { id: st.id, score: r.score });
      r.parts.filter(p => p[0] === 'miss').slice(0, 3).forEach(p => W.addError('dict', { de: ln.de, got, ar: 'كلمة فاتتك: ' + p[1] }));
      W.$('#res', el).innerHTML = '<div class="de-b" style="line-height:2">' + r.parts.map(p => '<span class="diff-' + p[0] + '">' + esc(p[1]) + '</span>').join(' ') + '</div><div class="de-b small" style="margin-top:6px">✔ ' + esc(ln.de) + '</div><div class="tiny mut">' + esc(ln.ar) + '</div>'
        + '<div class="row" style="justify-content:space-between;margin-top:8px"><b>' + r.score + '%</b><button class="btn gold" id="nx">التالي</button></div>';
      W.$('#ck', el).disabled = true; W.$('#nx', el).onclick = () => { k++; render(); }; };
    W.$('#in', el).onkeydown = e => { if (e.key === 'Enter') W.$('#ck', el).click(); };
  };
  render();
}

/* ---------- Shadowing ---------- */
function shadow(el, st, d) {
  const lines = st.lines.filter(l => l.de.split(/\s+/).length <= 16).slice(0, 8); let k = 0; let mine = null; const scores = [];
  const render = () => { if (k >= lines.length) { el.innerHTML = W.back('Shadowing', d ? 'home' : 'stories') + '<div class="flash"><div class="emo">🗣️</div><div class="big">أحسنت!</div><div class="mut small">أعدت ' + lines.length + ' جمل بصوتك.' + (scores.length ? ' متوسط النطق: ' + Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + '%' : '') + '</div><button class="btn gold" id="ok">تم ✓</button></div>';
      W.$('#ok', el).onclick = () => { if (d) C.done(d, 'shadow'); W.go(d ? '#/home' : '#/stories'); }; return; }
    const ln = lines[k];
    el.innerHTML = W.back('Shadowing · ' + (k + 1) + ' من ' + lines.length, d ? 'home' : 'stories') + '<div class="card col"><div class="tiny mut">1) استمع. 2) أعد الجملة فوراً بنفس السرعة والإيقاع. 3) قارن.</div><div class="de-b big">' + esc(ln.de) + '</div><div class="tiny mut">' + esc(ln.ar) + '</div>'
      + '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn gold" id="p1">▶ الأصل</button><button class="btn" id="p2">🐢 بطيء</button>' + (W.canListen() ? '<button class="btn" id="mic">🎤 قل وقيّمني</button>' : '') + '<button class="btn" id="rec">⏺ سجّل صوتي</button><button class="btn" id="mine" ' + (mine ? '' : 'disabled') + '>▶ صوتي</button></div><div id="res" class="small"></div></div>'
      + '<button class="btn gold wide" id="nx" style="margin-top:12px">التالي</button>';
    const play = r => W.say(ln.de, 'de', { rate: r, alt: isAlt(null, ln) }); W.$('#p1', el).onclick = () => play(lineRate(d)); W.$('#p2', el).onclick = () => play(0.75); setTimeout(() => play(lineRate(d)), 400);
    const mic = W.$('#mic', el); if (mic) mic.onclick = async () => { W.q('#res', el).textContent = '🎤 تكلّم الآن…'; const r = await W.listen({ maxMs: 9000 }); const sc = r.ok ? W.score(ln.de, r.alts && r.alts.length ? r.alts : r.text) : 0; scores.push(sc); W.logPush('pron', { de: ln.de, score: sc });
      if (sc && sc < 70) W.addError('pron', { de: ln.de, got: r.text, ar: ln.ar }); W.$('#res', el).innerHTML = r.ok ? 'سمعت: <span class="de">' + esc(r.text) + '</span> · <b style="color:' + (sc >= 80 ? 'var(--green)' : 'var(--red)') + '">' + sc + '%</b>' : 'لم أسمع شيئاً'; };
    let recObj = null; const rb = W.$('#rec', el);
    rb.onclick = async () => { if (!recObj) { try { recObj = await W.recorder(); rb.textContent = '⏹ أوقف'; } catch (er) { W.toast('لا يمكن استعمال الميكروفون', 'red'); } }
      else { mine = await recObj.stop(); recObj = null; rb.textContent = '⏺ سجّل مرة أخرى'; W.q('#mine', el).disabled = false; } };
    W.$('#mine', el).onclick = () => { if (mine) new Audio(URL.createObjectURL(mine)).play(); };
    W.$('#nx', el).onclick = () => { k++; mine = null; render(); };
  };
  render();
}

/* ---------- Nacherzählen ---------- */
function retell(el, st, d) {
  const keys = st.retell || (st.vocab || []).slice(0, 5).map(v => W.cleanDe(v[0]).replace(/^(der|die|das)\s+/i, ''));
  const render = (heard) => { const toks = W.norm(heard || '').split(' ');
    const hit = keys.map(k => { const b = W.norm(k).split(' ')[0]; return !!heard && toks.some(t => t.startsWith(b.slice(0, Math.max(4, b.length - 2)))); });
    el.innerHTML = W.back('أعد حكي القصة', d ? 'home' : 'stories') + '<div class="card"><div class="small mut">احكِ القصة "' + esc(st.titleAr) + '" بكلامك في دقيقة، واستعمل الكلمات المفتاحية:</div><div class="chips" style="margin-top:8px">' + keys.map((k, j) => '<span class="tag ' + (hit[j] ? 'green' : '') + ' de">' + (hit[j] ? '✓ ' : '') + esc(k) + '</span>').join('') + '</div>'
      + '<div class="tiny mut" style="margin-top:8px">ابدأ هكذا: <span class="de">In der Geschichte geht es um …</span></div></div>'
      + (heard ? '<div class="card2" style="margin-top:10px"><div class="tiny mut">ما سمعته:</div><div class="de-b">' + esc(heard) + '</div><div class="small" style="margin-top:6px">استعملت ' + hit.filter(Boolean).length + ' من ' + keys.length + ' كلمات</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' + (W.canListen() ? '<button class="btn gold" id="go">🎤 ابدأ الكلام</button><button class="btn" id="st">أنهيت</button>' : '') + '<a class="btn" href="#/story/' + st.id + '">اسمع القصة مرة أخرى</a><button class="btn green" id="ok">تم ✓</button></div>';
    const go = W.$('#go', el); if (go) { go.onclick = async () => { go.disabled = true; go.textContent = '🎤 أسمعك…'; const r = await W.listen({ long: true, maxMs: 90000 }); render(r.text || ''); }; W.$('#st', el).onclick = () => W.stopListen(); }
    W.$('#ok', el).onclick = () => { if (d) C.done(d, 'speak'); if (hit.filter(Boolean).length >= 4) W.addPoints(20, 'إعادة الحكي'); W.go(d ? '#/home' : '#/stories'); }; };
  render('');
}

/* ---------- Podcast (Audiodateien laufen auch bei ausgeschaltetem Bildschirm) ---------- */
W.screen('podcast', (el) => {
  const s = S(); const ids = []; Object.values(s.logs).forEach(l => (l.stories || []).forEach(x => { if (!ids.includes(x.id)) ids.push(x.id); }));
  const L = ids.map(story).filter(Boolean); const hasAudio = Object.keys(W.audioIndex()).length > 0;
  el.innerHTML = W.back('وضع البودكاست', 'stories') + (L.length ? '' : '<div class="card mut">أنهِ قصة واحدة على الأقل لتظهر هنا.</div>')
    + (hasAudio ? '' : '<div class="card2 tiny mut" style="margin-bottom:10px">ملاحظة: بدون الأصوات الطبيعية يتوقف الصوت إذا أطفأت الشاشة. بعد تشغيل برنامج الأصوات يعمل والشاشة مطفأة.</div>')
    + '<div class="row" style="gap:8px;margin-bottom:10px"><button class="btn gold" id="pl">▶ شغّل الكل</button><button class="btn" id="ps">⏸</button><label class="small row" style="gap:6px"><input type="checkbox" id="lp" checked> تكرار</label></div><div id="now" class="small mut"></div>'
    + '<div class="col" style="margin-top:8px">' + L.map(st => '<div class="card2" id="pc_' + st.id + '"><b>' + esc(st.titleAr) + '</b><div class="tiny mut de">' + esc(st.titleDe) + '</div></div>').join('') + '</div>';
  const run = async () => { if (!L.length) { W.toast('أنهِ قصة أولاً'); return; } W.stopSpeak(); await W.wait(150); const tok = W.speakToken();
    do { for (const st of L) { if (W.speakToken() !== tok) return; W.$$('.card2', el).forEach(x => x.style.outline = ''); const c = W.$('#pc_' + st.id, el); if (c) c.style.outline = '2px solid var(--gold)';
        W.q('#now', el).textContent = '🎧 ' + st.titleAr; await playLines(st, 0, { rate: lineRate() }); await W.wait(1200); } await W.wait(50); } while (W.$('#lp', el) && W.$('#lp', el).checked && W.speakToken() === tok); };
  const pl = W.$('#pl', el); pl.onclick = run; W.$('#ps', el).onclick = () => W.stopSpeak();
});
})();
