/* Wolfsweg – Interview (Stil, Geschichte, 30 Fragen, Brücke, echte Einladung) und Wochentest */
(function () {
'use strict';
const W = window.W, C = W.coach, esc = W.esc; const S = () => W.S();
const IV = () => W.D.interview || { style: [], questions: [], own: [], bridge: [], story: null };
const qState = id => (S().interview[id] = S().interview[id] || { reps: 0, due: W.todayKey(), last: null, best: 0 });
const mastered = () => IV().questions.filter(q => (S().interview[q.id] || {}).reps >= 2).length;

W.screen('interview', (el, sub, id, mode, d) => {
  if (sub === 'q') return question(el, id, mode === 'day' ? +d : 0);
  if (sub === 'style') return style(el, +id || 0);
  if (sub === 'story') return mystory(el);
  if (sub === 'list') return list(el, id);
  if (sub === 'mock') return mock(el);
  if (sub === 'real') return real(el);
  const I = IV(); const m = mastered(); const pct = I.questions.length ? m / I.questions.length : 0;
  const due = I.questions.filter(q => qState(q.id).due <= W.todayKey()).slice(0, 2);
  const stg = [['style', '1', 'أسلوب المقابلة', 'البداية · التفكير · الوسط · المشاكل · النهاية · Zoom', I.style.length], ['story', '2', 'قصتك', 'الجمعية ← والدك ← قرار التمريض'],
    ['list/base', '3', 'الأسئلة الأساسية', 'تقديم نفسك، الدافع، الشخصية، الإجراءات'], ['list/pflege', '4', 'أسئلة التمريض', 'المناوبات، المريض الصعب، النظافة، الضغط'], ['mock', '5', 'مقابلة تجريبية كاملة', 'من التحية إلى الوداع، بالصوت'], ['real', '+', 'مقابلة حقيقية', 'تحضير خاص: من هم؟ أسماء المحاورين، أسئلتك']];
  el.innerHTML = '<div class="tiny mut">جاهزيتك للمقابلة</div><div class="h1">المقابلة</div><div class="card row" style="gap:16px;background:#1B2A41;color:#F4F1EA">' + W.ring(pct, 84) + '<div style="flex:1"><b>' + m + ' من ' + I.questions.length + ' سؤالاً تتقنها</b><div class="small" style="color:#B9C2D0;margin-top:4px">' + (due.length ? 'سؤال اليوم: ' + due.map(q => esc(q.ar)).join(' · ') : 'لا أسئلة مستحقة اليوم 👍') + '</div></div></div>'
    + '<div class="h2">المراحل</div><div class="col">' + stg.map(x => '<a class="task' + (x[1] === '+' ? ' debt' : '') + '" href="#/interview/' + x[0] + '" style="text-decoration:none;color:inherit"><div class="chk" style="border-radius:10px;font-weight:700">' + x[1] + '</div><div style="flex:1"><b>' + x[2] + '</b><div class="tiny mut">' + x[3] + '</div></div></a>').join('') + '</div>'
    + (due.length ? '<a class="btn gold wide" href="#/interview/q/' + due[0].id + '" style="display:block;text-align:center;margin-top:12px;text-decoration:none">تدرّب على سؤال اليوم</a>' : '');
});

function style(el, k) { const I = IV(); const sec = I.style[k]; if (!sec) return W.go('#/interview');
  el.innerHTML = W.back('أسلوب المقابلة', 'interview') + '<div class="chips" style="margin-bottom:10px">' + I.style.map((s, j) => '<a class="pill' + (j === k ? ' on' : '') + '" href="#/interview/style/' + j + '" style="text-decoration:none;color:inherit">' + esc(s.titleAr) + '</a>').join('') + '</div>'
    + '<div class="card"><div class="big">' + esc(sec.titleAr) + '</div><div class="small mut" style="margin-top:6px">' + esc(sec.tipAr) + '</div></div>'
    + sec.items.map((x, j) => '<div class="card2 row" style="margin-top:6px"><div style="flex:1"><div class="de-b" style="font-weight:600">' + esc(x.de) + '</div><div class="tiny mut">' + esc(x.ar) + '</div></div><button class="icon-btn" data-s="' + j + '">' + W.ICONS.spk + '</button></div>').join('')
    + (k < I.style.length - 1 ? '<a class="btn gold wide" href="#/interview/style/' + (k + 1) + '" style="display:block;text-align:center;margin-top:12px;text-decoration:none">التالي: ' + esc(I.style[k + 1].titleAr) + '</a>' : '');
  W.$$('[data-s]', el).forEach(b => b.onclick = () => W.say(sec.items[+b.dataset.s].de, 'de')); }

function mystory(el) { const st = IV().story; if (!st) return W.go('#/interview');
  el.innerHTML = W.back('قصتك', 'interview') + '<div class="card2 small" style="margin-bottom:10px">هذه قصتك الحقيقية بالألماني، مبنية على سيرتك الجديدة. احفظها جيداً: هي أساس أجوبة كثيرة.</div>'
    + st.parts.map((p, j) => '<div class="card" style="margin-bottom:8px"><div class="tag gold">' + esc(p.titleAr) + '</div><div class="de-b" style="margin-top:8px;line-height:1.7">' + esc(p.de) + '</div><div class="tiny mut" style="margin-top:6px">' + esc(p.ar) + '</div><button class="icon-btn" data-s="' + j + '" style="margin-top:6px">' + W.ICONS.spk + '</button></div>').join('');
  W.$$('[data-s]', el).forEach(b => b.onclick = () => W.say(st.parts[+b.dataset.s].de, 'de')); }

function list(el, cat) { const Q = IV().questions.filter(q => cat === 'pflege' ? q.cat === 'pflege' : q.cat !== 'pflege');
  el.innerHTML = W.back(cat === 'pflege' ? 'أسئلة التمريض' : 'الأسئلة الأساسية', 'interview') + '<div class="col">' + Q.map(q => { const s = S().interview[q.id] || {};
    return '<a class="task' + (s.reps >= 2 ? ' done' : '') + '" href="#/interview/q/' + q.id + '" style="text-decoration:none;color:inherit"><div class="chk">' + (s.reps >= 2 ? W.ICONS.check : '') + '</div><div style="flex:1"><div class="de-b" style="font-weight:600">' + esc(q.de) + '</div><div class="tiny mut">' + esc(q.ar) + '</div></div></a>'; }).join('') + '</div>'; }

function question(el, id, d) { const I = IV(); const q = I.questions.find(x => x.id === id) || I.questions[0]; if (!q) return;
  const render = (heard, phase) => { const toks = W.norm(heard || '').split(' '); const keys = q.keys || []; const hit = keys.map(k => !!heard && toks.some(t => t.startsWith(W.norm(k).slice(0, Math.max(3, W.norm(k).length - 2)))));
    el.innerHTML = W.back('سؤال المقابلة', d ? 'home' : 'interview') + '<div class="card"><div class="tiny mut">المحاور يسأل:</div><div class="de-b big" style="margin:6px 0">' + esc(q.de) + '</div><div class="tiny mut">' + esc(q.ar) + '</div><button class="icon-btn" id="sq" style="margin-top:8px">' + W.ICONS.spk + '</button></div>'
      + '<div class="card2" style="margin-top:8px"><div class="tiny">💡 ' + esc(q.tipAr || '') + '</div><div class="tiny mut" style="margin-top:4px">للتفكير: <span class="de">' + esc(((I.style[2] || { items: [] }).items[(I.questions.indexOf(q) + 0) % Math.max(1, (I.style[2] || { items: [1] }).items.length)] || {}).de || 'Das ist eine gute Frage …') + '</span></div></div>'
      + (heard ? '<div class="card2" style="margin-top:8px"><div class="tiny mut">جوابك:</div><div class="de-b">' + esc(heard) + '</div><div class="chips" style="margin-top:6px">' + keys.map((k, j) => '<span class="tag ' + (hit[j] ? 'green' : 'red') + ' de">' + (hit[j] ? '✓ ' : '✗ ') + esc(k) + '</span>').join('') + '</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' + (W.canListen() ? '<button class="btn gold" id="go">🎤 أجب (حتى 90 ث)</button><button class="btn" id="st">أنهيت</button>' : '') + '<button class="btn" id="md">الجواب النموذجي</button></div><div id="mod"></div>'
      + '<div class="h2">كيف كان جوابك؟</div><div class="grid3"><button class="btn red" data-g="1">ضعيف</button><button class="btn" data-g="2">متوسط</button><button class="btn green" data-g="3">جيد</button></div>';
    W.$('#sq', el).onclick = () => W.say(q.de, 'de', { alt: true }); if (!phase) setTimeout(() => W.say(q.de, 'de', { alt: true }), 300);
    const go = W.$('#go', el); if (go) { go.onclick = async () => { go.disabled = true; go.textContent = '🎤 أسمعك…'; const r = await W.listen({ long: true, maxMs: 90000 }); render(r.text || '', 1); }; W.$('#st', el).onclick = () => W.stopListen(); }
    W.$('#md', el).onclick = () => { W.$('#mod', el).innerHTML = '<div class="card2" style="margin-top:8px"><div class="tiny mut">جواب نموذجي (من سيرتك الجديدة)</div><div class="de-b" style="margin-top:6px;line-height:1.7">' + esc(q.model.de) + '</div><div class="tiny mut" style="margin-top:6px">' + esc(q.model.ar) + '</div><button class="icon-btn" id="sm" style="margin-top:6px">' + W.ICONS.spk + '</button></div>';
      W.$('#sm', el).onclick = () => W.say(q.model.de, 'de'); W.say(q.model.de, 'de'); };
    W.$$('[data-g]', el).forEach(b => b.onclick = () => { const g = +b.dataset.g; const s = qState(q.id); s.last = W.todayKey(); if (g === 1) { s.reps = 0; s.due = W.addDays(W.todayKey(), 1); } else { s.reps++; s.due = W.addDays(W.todayKey(), g === 2 ? 2 : [3, 7, 14, 30][Math.min(3, s.reps - 1)]); } s.best = Math.max(s.best, g);
      W.save(); if (d) C.done(d, 'iq'); C.badges(); W.go(d ? '#/home' : '#/interview'); }); };
  render('', 0); }

function mock(el) { const I = IV(); const seq = [].concat(I.questions.filter(q => q.cat === 'start').slice(0, 1), W.pick(I.questions.filter(q => q.cat !== 'start' && q.cat !== 'pflege'), 4), W.pick(I.questions.filter(q => q.cat === 'pflege'), 2));
  let k = -1; const greet = (I.style[0] || { items: [] }).items; const end = (I.style[I.style.length - 1] || { items: [] }).items;
  const render = (heard) => { let html = W.back('مقابلة تجريبية', 'interview');
    if (k === -1) html += '<div class="card"><div class="big">🎬 مقابلة كاملة</div><div class="small mut" style="margin:6px 0">7 أسئلة، تجيب عن كل واحد بصوتك. ابدأ بالتحية والشكر، وانتهِ بسؤالك وبالشكر.</div><div class="h2">ابدأ هكذا:</div>' + greet.slice(0, 3).map(x => '<div class="de-b small">• ' + esc(x.de) + '</div>').join('') + '<button class="btn gold wide" id="nx" style="margin-top:12px">ابدأ</button></div>';
    else if (k >= seq.length) html += '<div class="card"><div class="big">👏 انتهت المقابلة</div><div class="h2">اختم هكذا:</div>' + end.slice(0, 4).map(x => '<div class="de-b small">• ' + esc(x.de) + '</div>').join('') + '<div class="h2">أسئلتك أنت:</div>' + I.own.slice(0, 3).map(x => '<div class="de-b small">• ' + esc(x.de) + '</div>').join('') + '<a class="btn gold wide" href="#/interview" style="display:block;text-align:center;margin-top:12px;text-decoration:none">رجوع</a></div>';
    else { const q = seq[k]; html += '<div class="tiny mut">السؤال ' + (k + 1) + ' من ' + seq.length + '</div><div class="card"><div class="de-b big">' + esc(q.de) + '</div><div class="tiny mut">' + esc(q.ar) + '</div></div>' + (heard ? '<div class="card2" style="margin-top:8px"><div class="de-b">' + esc(heard) + '</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:10px">' + (W.canListen() ? '<button class="btn gold" id="go">🎤 أجب</button><button class="btn" id="st">أنهيت</button>' : '') + '<button class="btn" id="nx">التالي</button></div>'; }
    el.innerHTML = html; const nx = W.$('#nx', el); if (nx) nx.onclick = () => { k++; render(''); if (k >= 0 && k < seq.length) setTimeout(() => W.say(seq[k].de, 'de', { alt: true }), 300); };
    const go = W.$('#go', el); if (go) { go.onclick = async () => { go.disabled = true; const r = await W.listen({ long: true, maxMs: 90000 }); render(r.text || ''); }; W.$('#st', el).onclick = () => W.stopListen(); } };
  render(''); }

function real(el) { const s = S(); const r = s.realIv = s.realIv || { org: '', names: '', date: '', about: '', why: '', notes: '' };
  el.innerHTML = W.back('مقابلة حقيقية', 'interview') + '<div class="card2 small" style="margin-bottom:10px">عندما تأتيك دعوة، املأ هذا التحضير. وابحث عن المؤسسة في موقعها لتحضّر جواب «ماذا تعرف عنا؟». <b>لا تنسَ: اعرف من هم قبل المقابلة!</b></div><div class="col">'
    + [['org', 'اسم المؤسسة'], ['names', 'أسماء المحاورين (Frau … / Herr …)'], ['date', 'الموعد والطريقة (Zoom / Teams / هاتف)'], ['about', 'من هم؟ (المستشفى، عدد الأسرة، الأقسام، قيمهم)'], ['why', 'لماذا هذه المؤسسة بالذات؟ (جملتان)'], ['notes', 'أسئلتي لهم']].map(f => '<label class="small">' + f[1] + '<textarea data-f="' + f[0] + '" style="min-height:' + (f[0] === 'org' || f[0] === 'date' ? 50 : 90) + 'px">' + esc(r[f[0]] || '') + '</textarea></label>').join('')
    + '</div><div class="h2">جملة البداية</div><div class="card"><div class="de-b" id="op"></div><button class="icon-btn" id="so" style="margin-top:6px">' + W.ICONS.spk + '</button></div>';
  const op = () => { const n = (r.names || '').split(/[,،\n]/)[0].trim(); return 'Guten Tag' + (n ? ', ' + n : '') + '! Vielen Dank für die Einladung zu diesem Gespräch' + (r.org ? ' bei ' + r.org : '') + '. Ich freue mich sehr, Sie kennenzulernen.'; };
  W.$('#op', el).textContent = op(); W.$('#so', el).onclick = () => W.say(op(), 'de');
  W.$$('[data-f]', el).forEach(t => t.oninput = () => { r[t.dataset.f] = t.value; W.save(); W.$('#op', el).textContent = op(); }); }

/* ---------- Wochentest ---------- */
W.screen('test', (el, wk, mode, d) => { const s = S();
  if (!wk) { const T = s.tests; el.innerHTML = W.back('اختبارات الأسبوع', 'me') + (Object.keys(T).length ? Object.entries(T).map(([k, t]) => '<div class="card2 row" style="margin-bottom:6px"><b style="width:90px">الأسبوع ' + k + '</b><div style="flex:1" class="small">كلمات ' + t.words + '% · إملاء ' + t.dict + '% · فهم ' + t.quiz + '%</div><b>' + t.total + '%</b></div>').join('') : '<div class="card mut">الاختبار الأول في اليوم 7.</div>'); return; }
  wk = +wk; d = mode === 'day' ? +d : wk * 7; const days = []; for (let i = d - 6; i <= d; i++) if (C.dayData(i)) days.push(C.dayData(i));
  const words = []; days.forEach(D => (D.words || []).forEach(x => words.push(x))); const stories = days.map(D => (W.D.stories || []).find(z => z.id === D.story)).filter(Boolean);
  const wq = W.pick(words, 10).map(([l, i]) => { const w = W.word(l, i); const others = W.pick(words.filter(x => x[1] !== i), 3).map(([l2, i2]) => W.word(l2, i2)[2]); return { de: W.cleanDe(w[0]), right: w[2], opts: W.shuffle([w[2]].concat(others)) }; });
  const dl = []; stories.forEach(st => st.lines.filter(x => x.de.split(' ').length >= 4 && x.de.split(' ').length <= 12).slice(0, 2).forEach(x => dl.push(x))); const dlines = W.pick(dl, 5);
  const qq = []; stories.forEach(st => (st.q || []).forEach(q => qq.push(q))); const qs = W.pick(qq, 3);
  const R = { words: 0, dict: [], quiz: 0 }; let part = 0, k = 0;
  const finish = () => { const w = Math.round(R.words / Math.max(1, wq.length) * 100), dc = Math.round(R.dict.reduce((a, b) => a + b, 0) / Math.max(1, R.dict.length)), qz = Math.round(R.quiz / Math.max(1, qs.length) * 100);
    const total = Math.round((w + dc + qz) / 3); s.tests[wk] = { at: W.todayKey(), words: w, dict: dc, quiz: qz, total }; W.save(); if (d) C.done(d, 'test'); if (total >= 80) W.addPoints(100, 'اختبار الأسبوع');
    el.innerHTML = W.back('اختبار الأسبوع ' + wk, 'home') + '<div class="flash"><div class="emo">' + (total >= 80 ? '🏆' : '💪') + '</div><div class="huge">' + total + '%</div><div class="small">الكلمات ' + w + '% · الإملاء ' + dc + '% · الفهم ' + qz + '%</div><div class="tiny mut">أخيراً: سجّل دقيقة كلام عن موضوع من الأسبوع.</div><a class="btn gold" href="#/minute">⏱️ دقيقة الكلام</a><a class="btn" href="#/home">رجوع</a></div>'; };
  const render = () => { const hd = W.back('اختبار الأسبوع ' + wk + ' · ' + ['الكلمات', 'الإملاء', 'الفهم'][part], d ? 'home' : 'test');
    if (part === 0) { if (k >= wq.length) { part = 1; k = 0; return render(); } const x = wq[k];
      el.innerHTML = hd + '<div class="card" style="text-align:center"><div class="small mut">' + (k + 1) + '/' + wq.length + ' · اسمع واختر المعنى</div><button class="icon-btn gold" id="pl" style="width:64px;height:64px;margin:10px auto">' + W.ICONS.spk + '</button></div><div class="col" style="margin-top:8px">' + x.opts.map((o, j) => '<button class="task" data-o="' + j + '">' + esc(o) + '</button>').join('') + '</div>';
      W.$('#pl', el).onclick = () => W.say(x.de, 'de'); setTimeout(() => W.say(x.de, 'de'), 300);
      W.$$('[data-o]', el).forEach(b => b.onclick = () => { if (x.opts[+b.dataset.o] === x.right) R.words++; else W.addError('word', { de: x.de, ar: x.right }); k++; render(); }); }
    else if (part === 1) { if (k >= dlines.length) { part = 2; k = 0; return render(); } const ln = dlines[k];
      el.innerHTML = hd + '<div class="card col"><div class="small mut">' + (k + 1) + '/' + dlines.length + ' · اكتب ما تسمع</div><button class="btn gold" id="pl">▶ استمع</button><input type="text" id="in" dir="ltr" autocomplete="off" spellcheck="false"><button class="btn gold" id="ck">التالي</button></div>';
      W.$('#pl', el).onclick = () => W.say(ln.de, 'de'); setTimeout(() => W.say(ln.de, 'de'), 300); W.$('#ck', el).onclick = () => { R.dict.push(W.align(ln.de, W.$('#in', el).value).score); k++; render(); }; }
    else { if (k >= qs.length) return finish(); const q = qs[k];
      el.innerHTML = hd + '<div class="card"><div class="de-b big">' + esc(q.q) + '</div><div class="tiny mut">' + esc(q.qAr || '') + '</div></div><div class="col" style="margin-top:8px">' + q.opts.map((o, j) => '<button class="task de-b" data-o="' + j + '">' + esc(o) + '</button>').join('') + '</div>';
      W.$$('[data-o]', el).forEach(b => b.onclick = () => { if (+b.dataset.o === q.a) R.quiz++; k++; render(); }); } };
  render(); });
})();
