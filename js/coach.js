/* Wolfsweg – Trainer: Tagesplan, Schulden, Stufen, Bericht, Sicherung. Ohne KI, feste Regeln. */
(function () {
'use strict';
const W = window.W; const S = () => W.S();
const C = W.coach = {};
/* v1.3: Ziel 'in 30 Tagen sprechen' – Sprechen ab Tag 1, Stufe C (automatisch sprechen) ab Tag 15 */
C.STAGES = [
  { id: 'A', name: 'الأذن والكلام الأول', from: 1, to: 7, rate: 0.8, desc: 'استماع كثير، والأصوات والأرقام، وجمل قصيرة بصوتك كل يوم', img: 'ear' },
  { id: 'B', name: 'الفهم والتكرار', from: 8, to: 14, rate: 0.9, desc: 'الإملاء وShadowing والرد على أسئلة بسيطة', img: 'track' },
  { id: 'C', name: 'الكلام التلقائي', from: 15, to: 30, rate: 1.0, desc: 'الرد السريع ومحاكي المحادثة وحكي القصص بكلماتك · الأسبوع 4: أسبوع المحادثة', img: 'talk' },
  { id: 'D', name: 'الكلام في كل شيء', from: 31, to: 65, rate: 1.05, desc: 'المواضيع والرأي والنقاش', img: 'valley' },
  { id: 'E', name: 'الطلاقة', from: 66, to: 100, rate: 1.1, desc: 'الكلام الحقيقي السريع', img: 'peak' }];
C.LEVELS = [{ n: 'Welpe', ar: 'جرو', from: 1 }, { n: 'Jungwolf', ar: 'ذئب صغير', from: 8 }, { n: 'Wolf', ar: 'ذئب', from: 31 }, { n: 'Leitwolf', ar: 'قائد القطيع', from: 66 }];
C.stage = d => C.STAGES.find(s => d >= s.from && d <= s.to) || C.STAGES[4];
C.level = d => C.LEVELS.slice().reverse().find(l => d >= l.from);
C.dayData = d => (W.D.days || [])[d - 1] || null;
C.MAXDAY = () => (W.D.days || []).length || 100;

/* Aufgaben eines Tages (fest aus Regeln + Tagesdaten) */
C.tasksFor = (d) => {
  const D = C.dayData(d) || {}; const st = C.stage(d); const T = [];
  const add = (id, label, min, href, kind, sub) => T.push({ id, label, min, href, kind: kind || 'core', sub: sub || '' });
  const wd = d % 7 === 0;  // Tag 7, 14 … = Wochentest, leichter Tag
  add('words', 'كلمات اليوم · ' + ((D.words || []).length || 50), 10, '#/words/day/' + d, 'core', D.topicAr || '');
  if (D.story) add('story', 'قصة اليوم', 15, '#/story/' + D.story + '/day/' + d, 'core', 'استماع ← أسئلة ← نص ← ترجمة');
  else add('story', 'قصة للمراجعة', 12, '#/story/' + C.oldStory(d) + '/day/' + d, 'core', 'قصة سابقة بالبودكاست');
  add('phrases', 'جمل اليوم', 8, '#/phrases/day/' + d, 'core', 'جمل يومية + حوار + الموضوع');
  if (d === S().dayPtr && W.dueCards().length) add('cards', 'البطاقات المستحقة', 10, '#/cards/day/' + d, 'core', W.dueCards().length + ' بطاقة');
  if (!wd) {
    const sid = D.story || C.oldStory(d);
    if (d >= 4) add('diktat', 'إملاء · 6 جمل', 8, '#/story/' + sid + '/diktat/' + d, 'core');
    if (d >= 3) add('shadow', 'Shadowing', 8, '#/story/' + sid + '/shadow/' + d, 'core');
    const sp = ['retell', 'mission', 'minute', 'pack'][d % 4];
    if (sp === 'retell') add('speak', 'أعد حكي القصة', 8, '#/story/' + sid + '/retell/' + d, 'core');
    if (sp === 'mission') add('speak', 'مهمة الكلمات', 6, '#/mission/' + d, 'core', '5 كلمات في جوابك');
    if (sp === 'minute') add('speak', 'دقيقة الكلام', 6, '#/minute/' + d, 'core');
    if (sp === 'pack') add('speak', 'حزمة الكلام', 10, '#/speak/' + (D.pack || 'p01') + '/day/' + d, 'core');
  }
  add('iq', 'سؤال المقابلة', 5, '#/interview/q/' + (D.iq || 'q01') + '/day/' + d, 'core');
  if (st.id === 'A') add('sounds', 'تمييز الأصوات', 5, '#/sounds/day/' + d, 'extra');
  if (st.id === 'A' || d % 3 === 0) add('numbers', 'الأرقام والأوقات', 5, '#/numbers/day/' + d, 'extra');
  if (d >= 10 && (d >= 22 || d % 2 === 0)) add('quick', 'الرد السريع', 6, '#/quick/day/' + d, 'extra');
  if (d >= 8 && d % 2 === 1) add('grammar', 'قل الجملة صحيحة', 5, '#/grammar/day/' + d, 'extra');
  if (d % 7 === 2 || d % 7 === 5) add('reading', 'اقرأ', 12, '#/reading/' + (D.reading || 'r01') + '/day/' + d, 'extra');
  if (d % 7 === 3 || d % 7 === 6) add('writing', 'كتابة قصيرة', 10, '#/writing/' + (D.writing || 'w01') + '/day/' + d, 'extra');
  if (d >= 5 && (d >= 22 || d % 3 === 2)) add('sim', 'محاكي المحادثة', 8, '#/sim/' + (D.sim || 's01') + '/day/' + d, 'extra');
  if (wd) add('test', 'اختبار الأسبوع ' + (d / 7), 20, '#/test/' + (d / 7) + '/day/' + d, 'core');
  /* v1.4: mit Zusatzaufgaben bis 90 Minuten auffuellen (zaehlen nie als Schuld) */
  { let tot = T.reduce((a, t) => a + t.min, 0); const has = id => T.some(t => t.id === id); const sid = (L, k) => (L && L.length ? (L[k % L.length].id) : null);
    const C2 = [['quick', 'الرد السريع', 6, '#/quick/day/' + d], ['sim', 'محاكي المحادثة', 8, sid(W.D.sim, d + 3) && '#/sim/' + sid(W.D.sim, d + 3) + '/day/' + d], ['reading', 'اقرأ', 12, sid(W.D.reading, d) && '#/reading/' + sid(W.D.reading, d) + '/day/' + d], ['writing', 'كتابة قصيرة', 10, sid(W.D.writing, d) && '#/writing/' + sid(W.D.writing, d) + '/day/' + d], ['grammar', 'قل الجملة صحيحة', 5, '#/grammar/day/' + d], ['numbers', 'الأرقام والأوقات', 5, '#/numbers/day/' + d]];
    for (const x of C2) { if (tot >= C.BUDGET - 3) break; if (!x[3] || has(x[0])) continue; add(x[0], x[1], x[2], x[3], 'extra'); tot += x[2]; } }
  /* importierter Plan */
  const P = S().plan; if (P && P.extra && P.extra.length) P.extra.forEach((x, i) => add('plan' + i, x.label, x.min || 5, x.href || '#/home', 'extra'));
  return T;
};
C.oldStory = d => { const ids = (W.D.stories || []).map(s => s.id); if (!ids.length) return 's01'; return ids[(d * 7) % ids.length]; };
C.dayState = d => (S().days[d] = S().days[d] || { done: {}, created: W.todayKey() });
C.isDone = (d, id) => !!C.dayState(d).done[id];
C.done = (d, id, info) => { d = +d; if (!d || !id) return; const ds = C.dayState(d); if (ds.done[id]) return; ds.done[id] = W.todayKey(); C._next = { at: Date.now(), debt: d < S().dayPtr };
  W.log('tasks', 1); W.addPoints(10); if (C.dayComplete(d)) { W.addPoints(50, 'أنهيت اليوم ' + d); ds.complete = W.todayKey(); C.badges(); } W.save(); };
C.dayComplete = d => C.tasksFor(d).filter(t => t.kind === 'core').every(t => C.isDone(d, t.id));
C.openDays = () => { const out = []; for (let d = 1; d <= S().dayPtr; d++) if (!C.dayComplete(d)) out.push(d); return out; };

/* Neuer Kalendertag: höchstens ein neuer Lerntag, Schulden höchstens 3 Tage (v1.3) */
C.advance = () => { const s = S(); if (!s.started) return; const t = W.todayKey(); if (s.lastAdvance === t) return;
  const open = C.openDays(); const touched = Object.keys(C.dayState(s.dayPtr).done || {}).length > 0;   /* v1.3: unberuehrter Tag = Pause, keine Schuld */
  if (touched && open.length < 4 && s.dayPtr < C.MAXDAY()) { s.dayPtr++; C.dayState(s.dayPtr); }
  s.lastAdvance = t; W.save(); };
C.nextNow = () => { const s = S(); if (C.dayComplete(s.dayPtr) && s.dayPtr < C.MAXDAY()) { s.dayPtr++; C.dayState(s.dayPtr); s.lastAdvance = W.todayKey(); W.save(); return true; } return false; };

/* Heutige Liste nach Zeitbudget */
C.BUDGET = 90;
C.today = () => { const s = S(); const budget = C.BUDGET; const open = C.openDays(); const list = [];
  open.forEach(d => { const debt = d < s.dayPtr; C.tasksFor(d).forEach(t => { if (!C.isDone(d, t.id) && (t.kind === 'core' || !debt)) list.push(Object.assign({ day: d, debt }, t)); }); });
  const doneToday = []; C.tasksFor(s.dayPtr).forEach(t => { if (C.isDone(s.dayPtr, t.id)) doneToday.push(Object.assign({ day: s.dayPtr, isDone: true }, t)); });
  const pr = { cards: 1, story: 2, words: 3, phrases: 4, speak: 5, iq: 6, diktat: 7, shadow: 8, test: 2, sounds: 9, numbers: 9, quick: 9, grammar: 10, reading: 11, writing: 11, sim: 12 };
  list.sort((a, b) => (b.debt - a.debt) || ((a.kind === 'extra') - (b.kind === 'extra')) || ((pr[a.id] || 13) - (pr[b.id] || 13)) || a.day - b.day);
  const debts = list.filter(t => t.debt), todayL = list.filter(t => !t.debt);
  let used = 0; const now = [], later = [];
  /* Schulden zaehlen in die Zeit, stehen aber in einer eigenen Karte */
  debts.forEach(t => { used += t.min; });
  todayL.forEach(t => { if (used + t.min <= budget || !now.length) { now.push(t); used += t.min; } else later.push(t); });
  /* v1.3: Restzeit mit dem naechsten Lerntag fuellen (voraus) */
  const ahead = []; const nd = s.dayPtr + 1;
  if (false && nd <= C.MAXDAY()) C.tasksFor(nd).filter(t => t.kind === 'core' && t.id !== 'cards' && !C.isDone(nd, t.id))
    .sort((a, b) => (pr[a.id] || 13) - (pr[b.id] || 13)).forEach(t => { if (used + t.min <= budget) { ahead.push(Object.assign({ day: nd, ahead: true }, t)); used += t.min; } });
  return { now, later, ahead, debts, done: doneToday, used, budget }; };
/* v1.4: Mehr lernen nach den 90 Minuten – ohne Einfluss auf Reise, Reihenfolge und Schulden */
C.bonus = () => { const s = S(); const d = s.dayPtr; const D = C.dayData(d) || {}; const L = [];
  const add = (ico, label, sub, href) => L.push({ ico, label, sub, href });
  add('🧠', 'مراجعة ما تعلّمته', 'كلمات الرحلة السابقة', '#/review/learned');
  add('📚', 'قائمتي الكبيرة', 'هدفك اليوم ' + s.settings.goalWords + ' كلمة', '#/review');
  if (d > 1) add('🎧', 'قصة سابقة', 'استماع من جديد', '#/story/' + C.oldStory(d));
  add('💬', 'الرد السريع', 'ردود يومية بسرعة', '#/quick');
  if ((W.D.sim || []).length) add('🗣️', 'محاكي المحادثة', 'حوار كامل', '#/sim/' + (W.D.sim[(d + 3) % W.D.sim.length].id || 's01'));
  if ((W.D.reading || []).length) add('📖', 'اقرأ نصاً', 'قراءة قصيرة', '#/reading/' + (W.D.reading[d % W.D.reading.length].id || 'r01'));
  if ((W.D.writing || []).length) add('✍️', 'كتابة قصيرة', 'رسالة أو جواب', '#/writing/' + (W.D.writing[d % W.D.writing.length].id || 'w01'));
  add('💼', 'أسئلة المقابلة', 'تمرّن على أي سؤال', '#/interview');
  return L; };
/* v1.4: Belohnung, wenn alle Aufgaben des Tages erledigt sind */
C.MILES = [[3, '🥉', '3 أيام متتالية'], [7, '🥈', 'أسبوع كامل'], [14, '🥇', 'أسبوعان'], [30, '🏅', 'شهر كامل – بدأت تتكلم!'], [60, '🎖️', 'شهران'], [100, '👑', '100 يوم – الرحلة كاملة']];
C.dayFinished = () => { const p = C.today(); return !C.restToday() && !p.now.length && !p.debts.length && p.done.length > 0; };
C.rewardHtml = () => { const s = S(); const st = C.streak(); const l = s.logs[W.todayKey()] || {}; const mins = Math.round((l.sec || 0) / 60);
  const next = C.MILES.find(m => m[0] > st), got = C.MILES.filter(m => m[0] <= st).slice(-1)[0];
  return '<div class="reward"><div class="rw-ico">🏆</div><div class="big">أحسنت يا ذئب! أنهيت يومك</div>'
    + '<div class="rw-stats"><div><b>' + st + '</b><span>🔥 أيام متتالية</span></div><div><b>' + (l.words || 0) + '</b><span>كلمة جديدة</span></div><div><b>' + (mins || C.BUDGET) + '</b><span>دقيقة اليوم</span></div></div>'
    + (got ? '<div class="rw-badge">' + got[1] + ' ' + got[2] + '</div>' : '')
    + (next ? '<div class="tiny mut" style="margin-top:6px">الوسام القادم بعد ' + (next[0] - st) + ' ' + ((next[0] - st) === 1 ? 'يوم' : 'أيام') + ': ' + next[1] + ' ' + next[2] + '</div>' : '')
    + '<div class="small mut" style="margin:10px 0">غداً اليوم ' + Math.min(s.dayPtr + 1, C.MAXDAY()) + ' بموضوع جديد. النوم يثبّت ما تعلّمته اليوم.</div>'
    + '<a class="btn gold wide" href="#/more" style="display:block;text-align:center;text-decoration:none">📚 أريد أن أدرس أكثر</a>'
    + '<div class="tiny mut" style="margin-top:6px">الإضافات لا تغيّر برنامج رحلتك ولا ترتيبه، ولا تصير ديناً.</div></div>'; };
/* v1.3: gefuehrter Ablauf – nach einer erledigten Aufgabe direkt zur naechsten */
C.nextHref = (ctxDebt) => { const p = C.today(); const L = ctxDebt ? p.debts : p.now.concat(p.ahead); const t = L[0]; return t ? t : null; };
/* v1.3: Ruhetag (1x pro Woche, frei waehlbar) */
C.weekKey = (k) => { const d = new Date(k || W.todayKey()); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return d.toISOString().slice(0, 10); };
C.restToday = () => { const r = S().rest || {}; return r.day === W.todayKey(); };
C.restUsed = () => { const r = S().rest || {}; return r.wk === C.weekKey() && r.day !== W.todayKey() ? r.day : (r.wk === C.weekKey() ? r.day : null); };
C.setRest = (on) => { const s = S(); const t = W.todayKey(); s.restDays = (s.restDays || []).filter(x => x !== t); if (on) { s.rest = { wk: C.weekKey(), day: t }; s.restDays.push(t); } else s.rest = null; W.saveNow(); };
/* v1.3: Mein Trainer – 1 bis 3 konkrete Hinweise aus den eigenen Daten (ohne KI) */
C.coachTips = (plan) => { const s = S(), d = s.dayPtr, T = []; const st = C.stage(d);
  if (C.restToday()) return [{ t: '🌙 استرح اليوم. غداً نكمل.' }];
  const core = C.tasksFor(d).filter(t => t.kind === 'core'); const need = core.filter(t => !C.isDone(d, t.id)).reduce((a, t) => a + t.min, 0) + plan.debts.reduce((a, t) => a + t.min, 0);
  if (plan.debts.length) T.push({ p: 1, t: '📌 دين: ' + plan.debts.length + ' مهام (~' + plan.debts.reduce((a, t) => a + t.min, 0) + ' د)', go: '#/debts' });
  if (need > plan.budget) T.push({ p: 2, t: '⏱️ تحتاج ~' + need + ' د، ووقتك ' + plan.budget + ' د' });
  const wk = Object.entries(s.logs).filter(([k]) => k >= W.addDays(W.todayKey(), -7)); const pron = [].concat(...wk.map(([, l]) => l.pron || [])); const weak = pron.filter(x => x.score < 70);
  if (weak.length >= 3) T.push({ p: 3, t: '🗣️ أعد نطق: «' + (weak[weak.length - 1].de || '') + '»' });
  const hard = Object.entries(s.srs).filter(([k, c]) => k[0] === 'w' && c.lapses >= 2).sort((a, b) => b[1].lapses - a[1].lapses).slice(0, 4).map(([k]) => C.cardLabel(k).split(' = ')[0]);
  if (hard.length) T.push({ p: 4, t: '🧩 أصعب كلماتك: ' + hard.join('، ') });
  const tests = Object.entries(s.tests || {}); if (tests.length) { const [w, t] = tests[tests.length - 1]; if (t.at && t.at >= W.addDays(W.todayKey(), -2)) T.push({ p: 2, t: '📊 اختبار الأسبوع ' + w + ': ' + t.total + '%. ' + (t.total >= 80 ? 'ممتاز' : t.total >= 60 ? 'أعد قصص الأسبوع' : 'خفّف السرعة ×0.8') }); }
  const sr = C.streak(); if (sr >= 3) T.push({ p: 8, t: '🔥 ' + sr + ' أيام متتالية' });
  return T.sort((a, b) => a.p - b.p).slice(0, 3); };
C.coachHtml = (plan) => { const T = C.coachTips(plan).filter(x => x.go !== '#/debts');   /* Schulden stehen schon in der roten Karte */ const d = S().dayPtr; const head = '🐺 اليوم ' + d + (d <= 30 ? ' من 30' : '') + (T[0] ? ' · ' + T[0].t : '');
  return '<details class="coach"><summary class="small" style="cursor:pointer">' + W.esc(head) + '</summary>' + (T.length > 1 || (T[0] && T[0].go) ? '<ul style="margin:6px 0 0;padding-inline-start:18px" class="small">' + T.map(x => '<li' + (x.go ? ' data-coach="' + x.go + '" style="cursor:pointer;text-decoration:underline"' : '') + '>' + W.esc(x.t) + '</li>').join('') + '</ul>' : '') + '<a class="tiny" href="#/help">دليل الاستعمال ←</a></details>'; };
C.thinkExample = (q) => { q = String(q || ''); const m = [[/siehst|sehen/i, 'Ich sehe einen Tisch, einen Laptop und ein Fenster. Draußen ist es hell.'], [/gemacht|machst|gestern/i, 'Heute habe ich Deutsch gelernt und danach bin ich spazieren gegangen.'], [/fühlst|geht es/i, 'Mir geht es gut, aber ich bin ein bisschen müde.'], [/essen|gegessen|trinkst/i, 'Ich habe Brot mit Käse gegessen und Tee getrunken.'], [/morgen|planst|vor/i, 'Morgen möchte ich früh aufstehen und zwei Stunden Deutsch lernen.'], [/hörst/i, 'Ich höre Autos auf der Straße und Vögel im Garten.'], [/wer|Familie/i, 'Ich wohne mit meiner Familie. Meine Mutter kocht gerade.'], [/Wetter/i, 'Heute ist es sonnig, aber ein bisschen kalt.']];
  for (const [r, a] of m) if (r.test(q)) return a; return 'Ich denke … / Ich sehe … / Ich möchte … – antworte mit 2–3 einfachen Sätzen.'; };

/* Abzeichen */
C.BADGES = [['d7', '7 أيام متتالية', s => C.streak() >= 7], ['d30', '30 يوماً متتالياً', s => C.streak() >= 30], ['day10', 'اليوم 10', s => s.dayPtr > 10 && C.dayComplete(10)],
  ['day50', 'منتصف الطريق: اليوم 50', s => C.dayComplete(50)], ['day100', 'القمة: اليوم 100', s => C.dayComplete(100)], ['c500', '500 بطاقة', s => C.totalCards() >= 500],
  ['st10', '10 قصص', s => C.storiesDone() >= 10], ['st50', '50 قصة', s => C.storiesDone() >= 50], ['iq30', 'كل أسئلة المقابلة', s => Object.keys(s.interview).length >= 30]];
C.badges = () => { const s = S(); C.BADGES.forEach(b => { if (!s.badges[b[0]] && b[2](s)) { s.badges[b[0]] = W.todayKey(); W.toast('🏆 شارة جديدة: ' + b[1], 'gold'); W.addPoints(100); } }); W.save(); };
C.streak = () => { const L = S().logs; let n = 0; let k = W.todayKey(); const has = x => (L[x] && (L[x].tasks > 0 || L[x].review > 0 || L[x].cards > 0)) || ((S().rest || {}).day === x) || (S().restDays || []).includes(x);
  if (!has(k)) k = W.addDays(k, -1); while (has(k)) { n++; k = W.addDays(k, -1); } return n; };
C.totalCards = () => Object.values(S().logs).reduce((a, l) => a + (l.cards || 0), 0);
C.storiesDone = () => { const set = new Set(); Object.values(S().logs).forEach(l => (l.stories || []).forEach(x => set.add(x.id))); return set.size; };

/* Wochenbericht + Sicherung in einer Datei */
C.report = (n) => { const s = S(); n = Math.max(1, Math.min(365, +n || 7)); const days = []; for (let i = n - 1; i >= 0; i--) { const k = W.addDays(W.todayKey(), -i); const l = s.logs[k] || {};
    const pron = (l.pron || []).map(x => x.score); const dict = l.dict || []; const q = l.q || [];
    days.push({ datum: k, minuten: Math.round((l.sec || 0) / 60), aufgaben: l.tasks || 0, woerter_neu: l.words || 0, woerter_wiederholt: l.review || 0, karten: l.cards || 0,
      aussprache_schnitt: pron.length ? Math.round(pron.reduce((a, b) => a + b, 0) / pron.length) : null, aussprache_n: pron.length,
      diktat_schnitt: dict.length ? Math.round(dict.reduce((a, b) => a + b.score, 0) / dict.length) : null, diktat_n: dict.length,
      fragen_schnitt: q.length ? Math.round(q.reduce((a, b) => a + b.score, 0) / q.length) : null, fragen_n: q.length, geschichten: (l.stories || []).map(x => x.id) }); }
  const from = days[0].datum;
  const hard = Object.entries(s.srs).filter(([, c]) => c.lapses >= 2).sort((a, b) => b[1].lapses - a[1].lapses).slice(0, 40).map(([id, c]) => ({ id, label: C.cardLabel(id), lapses: c.lapses }));
  const pronLow = []; Object.entries(s.logs).forEach(([k, l]) => { if (k >= from) (l.pron || []).forEach(p => { if (p.score < 70) pronLow.push(p); }); });
  const r = { typ: 'wolfsweg_bericht', version: W.VERSION, erstellt: new Date().toISOString(), zeitraum: { von: from, bis: W.todayKey(), tage: n }, tag: s.dayPtr, stufe: C.stage(s.dayPtr).id, level: C.level(s.dayPtr).n,
    serie: C.streak(), offene_tage: C.openDays(), punkte: s.points, bekannte_woerter: Object.keys(s.known || {}).length, karten_gesamt: Object.keys(s.srs).length,
    tage: days, schwere_karten: hard, aussprache_schwach: pronLow.slice(-40),
    fehlerheft: s.errors.filter(e => (e.at || '') >= from).slice(0, 80), tests: s.tests, interview: s.interview, notizen: s.notes.slice(-30), einstellungen: s.settings };
  r.zusammenfassung = C.summary(r); r.sicherung = s; return r;
};
C.summary = (r) => { const s = S(); const sum = (f) => r.tage.reduce((a, d) => a + (d[f] || 0), 0); const avg = (f, nf) => { const v = r.tage.filter(d => d[f] != null); const n = v.reduce((a, d) => a + d[nf], 0); return n ? Math.round(v.reduce((a, d) => a + d[f] * d[nf], 0) / n) + '% (' + n + ')' : '—'; };
  const active = r.tage.filter(d => d.minuten > 0 || d.aufgaben > 0).length; const st = C.stage(r.tag); const dd = C.dayData(r.tag) || {};
  const stories = [].concat(...r.tage.map(d => d.geschichten)).map(id => { const x = (W.D.stories || []).find(y => y.id === id); return x ? x.titleDe : id; });
  const iq = Object.values(s.interview || {}); const iqOk = iq.filter(x => (x.reps || 0) >= 2).length;
  const L = [];
  L.push('هذا تقرير تعلّمي للألمانية من تطبيق Wolfsweg. أنا أتعلم الألمانية لأعمل في التمريض (Pflegefachmann) في ألمانيا. قيّم تقدمي بصراحة، وقل لي نقاط قوتي وضعفي، وأعطني خطة واضحة للأيام القادمة.');
  L.push('Dies ist mein Lernbericht (Deutsch, Ziel: Pflegeausbildung). Bitte bewerte meinen Fortschritt und gib mir einen Plan.');
  L.push('');
  L.push('— الفترة: من ' + r.zeitraum.von + ' إلى ' + r.zeitraum.bis + ' (' + r.zeitraum.tage + ' أيام، أيام نشطة: ' + active + ')');
  L.push('— الموقع في الرحلة: اليوم ' + r.tag + ' من 100 · المرحلة ' + st.id + ' (' + st.name + ') · المستوى ' + r.level + (dd.topicDe ? ' · موضوع اليوم: ' + dd.topicDe : ''));
  L.push('— أيام متتالية: ' + r.serie + ' · أيام غير مكتملة (ديون): ' + r.offene_tage + ' · النقاط: ' + r.punkte);
  L.push('— وقت التعلم: ' + sum('minuten') + ' دقيقة · مهام منجزة: ' + sum('aufgaben'));
  L.push('— كلمات: جديدة ' + sum('woerter_neu') + ' · مراجعة ' + sum('woerter_wiederholt') + ' · بطاقات ' + sum('karten') + ' · كلمات معروفة إجمالاً: ' + r.bekannte_woerter + ' · بطاقات إجمالاً: ' + r.karten_gesamt);
  L.push('— النطق: ' + avg('aussprache_schnitt', 'aussprache_n') + ' · الإملاء: ' + avg('diktat_schnitt', 'diktat_n') + ' · أسئلة القصص: ' + avg('fragen_schnitt', 'fragen_n') + ' · أسئلة المقابلة: أتقنت ' + iqOk + ' من ' + ((W.D.interview || {}).questions || []).length);
  L.push('— القصص المسموعة: ' + (stories.length ? stories.join('، ') : 'لا شيء'));
  if (r.schwere_karten.length) L.push('— أصعب الكلمات: ' + r.schwere_karten.slice(0, 15).map(x => x.label).join(' | '));
  if (r.aussprache_schwach.length) L.push('— جمل نطقها ضعيف: ' + r.aussprache_schwach.slice(-8).map(x => (x.de || '') + ' (' + x.score + '%)').join(' | '));
  if (r.fehlerheft.length) L.push('— آخر الأخطاء: ' + r.fehlerheft.slice(0, 12).map(e => '[' + e.kind + '] ' + (e.de || '') + (e.got ? ' ← قلت: ' + e.got : '')).join(' | '));
  const T = Object.entries(r.tests || {}); if (T.length) L.push('— الاختبارات الأسبوعية: ' + T.slice(-4).map(([k, t]) => 'أسبوع ' + k + ': ' + t.total + '%').join(' · '));
  L.push(''); L.push('اليوم بيوم:'); r.tage.forEach(d => L.push(d.datum + ': ' + d.minuten + ' د · ' + d.aufgaben + ' مهام · ' + d.woerter_neu + ' كلمة جديدة · ' + d.woerter_wiederholt + ' مراجعة' + (d.geschichten.length ? ' · قصة' : '')));
  return L.join('\n'); };
C.cardLabel = id => { const p = id.split(':'); if (p[0] === 'w') { const w = W.word(p[1], +p[2]); return w ? w[0] + ' = ' + w[2] : id; }
  if (p[0] === 's') { const x = (W.D.phraseIndex || {})[p[1]]; return x ? x.de : id; } return id; };
C.download = (name, obj) => { const b = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }); const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
C.exportReport = (n) => { const r = C.report(n); C.download('wolfsweg_report_' + W.todayKey() + '_' + r.zeitraum.tage + 'd.json', r); S().lastReport = W.todayKey(); W.save(); W.toast('✅ تم حفظ التقرير في التنزيلات', 'gold'); return r; };
C.reportEvery = () => +(S().settings.reportEvery || 7);
C.daysSinceReport = () => { const s = S(); const from = s.lastReport || s.startKey; if (!from) return 0; return Math.round((new Date(W.todayKey()) - new Date(from)) / 864e5); };
C.reportDue = () => S().started && C.daysSinceReport() >= C.reportEvery();
C.reportDialog = () => { const s = S(); const since = Math.max(1, C.daysSinceReport() || 1);
  const opts = [[1, 'اليوم فقط'], [3, 'آخر 3 أيام'], [7, 'آخر 7 أيام'], [since, 'منذ آخر تقرير (' + since + ' أيام)']]; let n = C.reportEvery();
  const m = W.modal('<div class="big" style="margin-bottom:4px">📤 تحميل تقرير</div><div class="small mut" style="margin-bottom:10px">اختر المدة. الملف فيه ملخص واضح يفهمه أي مساعد ذكي، ونسخة احتياطية كاملة لتقدمك.</div>'
    + '<div class="col" id="ops">' + opts.map(o => '<button class="pill" data-n="' + o[0] + '" style="text-align:right">' + o[1] + '</button>').join('') + '<div class="row" style="gap:8px;align-items:center"><span class="small">عدد أيام آخر:</span><input id="cn" type="number" min="1" max="365" style="width:90px" placeholder="مثلاً 10"></div></div>'
    + '<div class="small" id="sel" style="margin:10px 0"></div><button class="btn gold wide" id="dl">⬇️ تحميل الملف</button><button class="btn wide" id="cp" style="margin-top:8px">📋 نسخ الملخص (للّصق في أي شات)</button><div class="tiny mut" id="cpm" style="margin-top:6px"></div>');
  const upd = () => { m.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n && !m.querySelector('#cn').value)); m.querySelector('#sel').textContent = 'المدة المختارة: ' + n + (n === 1 ? ' يوم' : ' أيام'); };
  m.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { m.querySelector('#cn').value = ''; n = +b.dataset.n; upd(); });
  m.querySelector('#cn').oninput = e => { const v = Math.round(+e.target.value); if (v >= 1) { n = Math.min(365, v); upd(); } };
  m.querySelector('#dl').onclick = () => { C.exportReport(n); m.remove(); if (W.route) W.route(); };
  m.querySelector('#cp').onclick = async () => { const t = C.report(n).zusammenfassung; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {}
    if (!ok) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); }
    m.querySelector('#cpm').textContent = ok ? '✅ تم النسخ. الصقه الآن في المحادثة.' : 'تعذر النسخ تلقائياً. استعمل «تحميل الملف».'; if (ok) { s.lastReport = W.todayKey(); W.save(); } };
  upd(); };
C.importFile = (file) => new Promise(res => { const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result);
    if (j.typ === 'wolfsweg_plan') { const s = S(); s.plan = j; if (j.einstellungen) Object.assign(s.settings, j.einstellungen);
      (j.fokus_karten || []).forEach(id => W.addCard(id)); if (j.notiz) s.notes.push({ at: W.todayKey(), from: 'الخطة', text: j.notiz }); W.saveNow(); res('plan'); }
    else if (j.typ === 'wolfsweg_bericht' && j.sicherung) { localStorage.setItem('wolfsweg_v1', JSON.stringify(j.sicherung)); res('backup'); }
    else res('unknown'); } catch (e) { res('error'); } }; r.readAsText(file); });
})();
