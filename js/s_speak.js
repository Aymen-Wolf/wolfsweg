/* Wolfsweg – Sprechen & Hören: Sätze, Schnellantwort, Laute, Zahlen, Grammatik, Sprechpakete, Sprechminute, Lesen, Schreiben, Partner, Simulator */
(function () {
'use strict';
const W = window.W, C = W.coach, esc = W.esc; const S = () => W.S();
const PH = () => W.D.phraseIndex || {};
const micOK = () => W.canListen();
const doneBtn = (d, id, label) => '<button class="btn gold wide" id="fin" style="margin-top:14px">' + (label || 'تم ✓') + '</button>';
const bindDone = (el, d, id, after) => { const b = W.$('#fin', el); if (b) b.onclick = () => { if (d) C.done(d, id); after && after(); W.go(d ? '#/home' : '#/lib'); }; };

/* ---------- Sätze des Tages / Bibliothek ---------- */
const SELP = new Set();
const phNew = x => { const c = S().srs['s:' + x.id + ':r']; return !c || !c.reps; };
const playPhrases = async (L, el) => W.loopRounds(async () => { const tok = W.speakToken(); for (let k = 0; k < L.length; k++) { if (W.speakToken() !== tok) return false; const x = L[k];
  W.$$('.phr.on', el).forEach(y => y.classList.remove('on')); const c = W.$('[data-pk="' + x._k + '"]', el); if (c) { c.classList.add('on'); c.scrollIntoView({ block: 'nearest' }); }
  if (!await W.sayItem(x.de, x.ar, W.isHardP(x.id) ? 'hard' : phNew(x) ? 'new' : 'known')) return false; } return true; });
const phraseCard = (x, k) => '<div class="card2 row phr" data-pk="' + k + '" style="margin-bottom:6px"><button class="selbox' + (SELP.has(k) ? ' on' : '') + '" data-selp="' + k + '" aria-label="اختر">' + (SELP.has(k) ? '✓' : '') + '</button>' + '<button class="icon-btn" data-starp="' + k + '" aria-label="صعبة" style="width:38px;height:38px">' + (W.isHardP(x.id) ? W.ICONS.starOn : W.ICONS.star) + '</button>' + '<div style="flex:1"><div class="de-b" style="font-weight:600">' + esc(x.de) + '</div><div class="tiny mut">' + esc(x.ar) + '</div>' + (x.cue ? '<div class="tiny" style="color:var(--gold-t)">الموقف: <span class="de">' + esc(x.cue) + '</span></div>' : '') + '</div>'
  + '<button class="icon-btn" data-say="' + k + '">' + W.ICONS.spk + '</button>' + (micOK() ? '<button class="icon-btn" data-mic="' + k + '">' + W.ICONS.mic + '</button>' : '') + '</div>';
const bindPhrases = (el, list) => { el.addEventListener('click', async e => { const stb = e.target.closest('[data-starp]'); if (stb) { const x = list[+stb.dataset.starp]; if (x) { W.toggleHardP(x.id); stb.innerHTML = W.isHardP(x.id) ? W.ICONS.starOn : W.ICONS.star; } return; } const sb = e.target.closest('[data-selp]'); if (sb) { const k = +sb.dataset.selp; if (SELP.has(k)) SELP.delete(k); else SELP.add(k); sb.classList.toggle('on', SELP.has(k)); sb.textContent = SELP.has(k) ? '✓' : ''; if (W._pb) W._pb.upd(); return; }
  const b = e.target.closest('[data-say],[data-mic]'); if (!b) return;
  if (b.dataset.say != null) { const x = list[+b.dataset.say]; W.say(x.de, 'de'); }
  if (b.dataset.mic != null) { const x = list[+b.dataset.mic]; b.disabled = true; const r = await W.listen({ maxMs: 6000 }); b.disabled = false; const sc = r.ok ? W.score(x.de, r.alts && r.alts.length ? r.alts : r.text) : 0;
    W.logPush('pron', { de: x.de, score: sc }); if (sc && sc < 70) W.addError('pron', { de: x.de, got: r.text, ar: x.ar }); W.toast(r.ok ? sc + '% · ' + r.text : 'لم أسمع شيئاً', sc >= 80 ? 'gold' : ''); } }); };
W.screen('phrases', (el, mode, d) => {
  if (mode === 'day') { d = +d; const D = C.dayData(d) || {}; const P = D.phrases || {}; const st = (W.D.stories || []).find(s => s.id === D.story);
    const daily = (P.daily || []).map(id => PH()[id]).filter(Boolean), dialog = (P.dialog || []).map(id => PH()[id]).filter(Boolean), topic = (st && st.phrases ? st.phrases.map((x, k) => Object.assign({ id: st.id + 'p' + k }, x)) : []);
    const all = daily.concat(dialog, topic); all.forEach((x, j) => { x._k = j; }); SELP.clear(); let html = W.back('جمل اليوم ' + d, 'home') + W.playbar();
    let k = 0; const sec = (t, L) => { if (!L.length) return ''; let h = '<div class="h2">' + t + '</div>'; L.forEach(x => { h += phraseCard(x, k++); }); return h; };
    html += sec('💬 جمل كل يوم', daily) + sec('⚡ جمل الحوار', dialog) + sec('📌 جمل الموضوع', topic) + doneBtn(d, 'phrases', 'تم ✓ (تدخل البطاقات)');
    el.innerHTML = html; bindPhrases(el, all);
    W._pb = W.bindPlaybar(el, { sel: () => SELP.size, play: (only) => playPhrases(only ? all.filter(x => SELP.has(x._k)) : all, el) });
    bindDone(el, d, 'phrases', () => all.forEach(x => W.addCard('s:' + x.id + ':r')));
    return; }
  const P = W.D.phrases || { daily: [], dialog: [] }; let tab = 'daily', cat = '';
  const render = () => { const L = (P[tab] || []).filter(x => !cat || x.cat === cat); const cats = [...new Set((P[tab] || []).map(x => x.cat))];
    el.innerHTML = W.back('الجمل', 'lib') + '<div class="chips" style="margin-bottom:8px">' + [['daily', '💬 جمل كل يوم'], ['dialog', '⚡ جمل الحوار']].map(x => '<button class="pill' + (tab === x[0] ? ' on' : '') + '" data-t="' + x[0] + '">' + x[1] + ' (' + (P[x[0]] || []).length + ')</button>').join('') + '</div>'
      + '<select id="ct"><option value="">كل المجموعات</option>' + cats.map(c => '<option' + (c === cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select><div style="margin-top:10px">' + W.playbar() + L.map((x, k) => { x._k = k; return phraseCard(x, k); }).join('') + '</div>';
    W._pb = W.bindPlaybar(el, { sel: () => SELP.size, play: (only) => playPhrases(only ? L.filter(x => SELP.has(x._k)) : L, el) });
    W.$$('[data-t]', el).forEach(b => b.onclick = () => { tab = b.dataset.t; cat = ''; SELP.clear(); render(); }); W.$('#ct', el).onchange = e => { cat = e.target.value; SELP.clear(); render(); }; cur = L; };
  let cur = []; render(); bindPhrasesLive(el, () => cur);
});
function bindPhrasesLive(el, get) { el.addEventListener('click', async e => { const stb = e.target.closest('[data-starp]'); if (stb && get) { const x = get()[+stb.dataset.starp]; if (x) { W.toggleHardP(x.id); stb.innerHTML = W.isHardP(x.id) ? W.ICONS.starOn : W.ICONS.star; } return; } const sb = e.target.closest('[data-selp]'); if (sb) { const k = +sb.dataset.selp; if (SELP.has(k)) SELP.delete(k); else SELP.add(k); sb.classList.toggle('on', SELP.has(k)); sb.textContent = SELP.has(k) ? '✓' : ''; if (W._pb) W._pb.upd(); return; }
  const b = e.target.closest('[data-say],[data-mic]'); if (!b || !get) return; const L = get();
  if (b.dataset.say != null) { const x = L[+b.dataset.say]; if (x) W.say(x.de, 'de'); }
  if (b.dataset.mic != null) { const x = L[+b.dataset.mic]; if (!x) return; b.disabled = true; const r = await W.listen({ maxMs: 6000 }); b.disabled = false; const sc = r.ok ? W.score(x.de, r.alts && r.alts.length ? r.alts : r.text) : 0;
    W.logPush('pron', { de: x.de, score: sc }); W.toast(r.ok ? sc + '% · ' + r.text : 'لم أسمع شيئاً', sc >= 80 ? 'gold' : ''); } }); }

/* ---------- Schnellantwort: 3 Sekunden ---------- */
W.screen('quick', (el, mode, d) => { d = mode === 'day' ? +d : 0; const items = W.pick((W.D.phrases || {}).dialog.filter(x => x.cue), 10); let k = 0, ok = 0;
  const render = () => { if (k >= items.length) { el.innerHTML = W.back('الرد السريع', d ? 'home' : 'lib') + '<div class="flash"><div class="emo">⚡</div><div class="big">' + ok + ' من ' + items.length + ' ردود سريعة</div>' + doneBtn(d, 'quick') + '</div>'; bindDone(el, d, 'quick'); if (ok >= 8) W.addPoints(20, 'رد سريع'); return; }
    const x = items[k]; el.innerHTML = W.back('الرد السريع · ' + (k + 1) + '/' + items.length, d ? 'home' : 'lib') + '<div class="flash"><div class="tiny mut">اسمع، وعندك 3 ثوانٍ لترد بجملة مناسبة</div><div class="de-b big">' + esc(x.cue) + '</div><div class="tiny mut">' + esc(x.cueAr || '') + '</div><div class="huge timer" id="t">3</div><div id="res" class="small"></div></div>'
      + '<div class="row" style="gap:8px;margin-top:12px"><button class="btn gold" id="go">▶ ابدأ</button><button class="btn" id="sh">أظهر الرد</button><button class="btn" id="nx">التالي</button></div>';
    const show = (txt) => { W.$('#res', el).innerHTML = (txt || '') + '<div class="de-b big" style="margin-top:6px">✔ ' + esc(x.de) + '</div><div class="tiny mut">' + esc(x.ar) + '</div>'; W.say(x.de, 'de'); };
    W.$('#go', el).onclick = async () => { await W.say(x.cue, 'de', { alt: true }); for (let t = 3; t > 0; t--) { W.q('#t', el).textContent = t; await W.wait(700); } W.q('#t', el).textContent = '🎤';
      if (micOK()) { const r = await W.listen({ maxMs: 4000 }); const sc = r.ok ? Math.max(W.score(x.de, r.alts || r.text), ...(x.ok || []).map(o => W.score(o, r.alts || r.text))) : 0; if (sc >= 60) ok++;
        show(r.ok ? 'سمعت: <span class="de">' + esc(r.text) + '</span> · <b>' + sc + '%</b>' : 'لم أسمع شيئاً'); } else show(''); };
    W.$('#sh', el).onclick = () => show(''); W.$('#nx', el).onclick = () => { k++; render(); }; };
  render(); });

/* ---------- Laute: Lektionen + Paare ---------- */
W.screen('sounds', (el, mode, d) => { d = mode === 'day' ? +d : 0; const SD = W.D.sounds || { lessons: [], pairs: [] };
  const lesson = d ? SD.lessons[(d - 1) % SD.lessons.length] : null; let k = 0, ok = 0; const pairs = lesson ? W.pick(SD.pairs.filter(p => p[2] === lesson.id).concat(W.pick(SD.pairs, 4)), 10) : W.pick(SD.pairs, 10);
  const head = () => W.back('الأصوات', d ? 'home' : 'lib') + (lesson ? '<div class="card" style="margin-bottom:10px"><div class="tiny mut">درس اليوم</div><div class="big">' + esc(lesson.title) + '</div><div class="small" style="margin:6px 0">' + esc(lesson.how) + '</div><div class="chips">' + lesson.ex.map((w, j) => '<button class="pill de" data-ex="' + j + '">🔊 ' + esc(w) + '</button>').join('') + '</div></div>' : '');
  const render = () => { if (k >= pairs.length) { el.innerHTML = head() + '<div class="flash"><div class="emo">👂</div><div class="big">ميّزت ' + ok + ' من ' + pairs.length + '</div>' + doneBtn(d, 'sounds') + '</div>'; bindDone(el, d, 'sounds'); bindEx(); return; }
    const p = pairs[k]; const which = Math.random() < .5 ? 0 : 1;
    el.innerHTML = head() + '<div class="card" style="text-align:center"><div class="small mut">' + (k + 1) + '/' + pairs.length + ' · أي كلمة سمعت؟</div><button class="icon-btn gold" id="pl" style="width:72px;height:72px;margin:12px auto">' + W.ICONS.spk + '</button>'
      + '<div class="grid2">' + [0, 1].map(j => '<button class="btn" data-c="' + j + '"><span class="de" style="font-size:20px">' + esc(p[j]) + '</span></button>').join('') + '</div><div id="res" class="small" style="margin-top:8px"></div></div>';
    W.$('#pl', el).onclick = () => W.say(p[which], 'de'); setTimeout(() => W.say(p[which], 'de'), 300);
    W.$$('[data-c]', el).forEach(b => b.onclick = () => { const r = +b.dataset.c === which; if (r) ok++; else W.addError('pron', { de: p[0] + ' / ' + p[1], ar: 'تمييز الصوت: سمعت ' + p[which] });
      b.style.background = r ? 'var(--green-bg)' : 'var(--red-bg)'; W.$('#res', el).innerHTML = (r ? '✅' : '❌') + ' <span class="de">' + esc(p[which]) + '</span>';
      setTimeout(async () => { await W.say(p[0], 'de'); await W.wait(300); await W.say(p[1], 'de'); k++; render(); }, 600); }); bindEx(); };
  const bindEx = () => W.$$('[data-ex]', el).forEach(b => b.onclick = () => W.say(lesson.ex[+b.dataset.ex], 'de'));
  render(); });

/* ---------- Zahlen, Uhrzeiten, Werte ---------- */
const NUMS = () => { const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); const H = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const gens = [
    () => { const a = r(95, 175), b = r(55, 100); return { say: 'Der Blutdruck ist ' + a + ' zu ' + b + '.', ans: a + '/' + b, ar: 'ضغط الدم (مثل 120/80)' }; },
    () => { const p = r(48, 120); return { say: 'Der Puls liegt bei ' + p + '.', ans: '' + p, ar: 'النبض (رقم)' }; },
    () => { const t = (r(355, 401) / 10).toFixed(1); return { say: 'Die Temperatur ist ' + t.replace('.', ',') + ' Grad.', ans: t.replace('.', ','), ar: 'الحرارة (مثل 37,5)' }; },
    () => { const h = r(1, 12), q = [['Viertel nach ', 15, 0], ['halb ', 30, 1], ['Viertel vor ', 45, 1], ['zehn nach ', 10, 0], ['zehn vor ', 50, 1], ['fünf nach halb ', 35, 1]][r(0, 5)];
      const hh = q[2] ? (h % 12) + 1 : h; return { say: 'Es ist ' + q[0] + H[q[2] ? (h % 12) + 1 : h] + '.', ans: h + ':' + String(q[1]).padStart(2, '0'), ar: 'الوقت (مثل 3:15)', alt: [((h % 12) + 12) + ':' + String(q[1]).padStart(2, '0')] }; },
    () => { const h = r(6, 22), m = r(0, 11) * 5; return { say: 'Der Termin ist um ' + h + ' Uhr ' + (m ? m : '') + '.', ans: h + ':' + String(m).padStart(2, '0'), ar: 'موعد (مثل 14:20)' }; },
    () => { const n = r(1, 3), x = [['einmal', 1], ['zweimal', 2], ['dreimal', 3]][r(0, 2)]; return { say: 'Bitte ' + n + ' Tablette' + (n > 1 ? 'n' : '') + ' ' + x[0] + ' täglich.', ans: n + 'x' + x[1], ar: 'الدواء: عدد الحبات × عدد المرات (مثل 2x3)' }; },
    () => { const e = r(1, 99), c = r(0, 19) * 5; return { say: 'Das kostet ' + e + ' Euro ' + (c ? c : '') + '.', ans: e + ',' + String(c).padStart(2, '0'), ar: 'السعر (مثل 12,50)' }; },
    () => { const dd = r(1, 28), mm = r(1, 12); const M = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
      return { say: 'Am ' + dd + '. ' + M[mm - 1] + '.', ans: dd + '.' + mm + '.', ar: 'التاريخ (مثل 3.5.)' }; },
    () => { const z = r(2, 9) * 100 + r(0, 99); return { say: 'Zimmer ' + z + ', bitte.', ans: '' + z, ar: 'رقم الغرفة' }; },
    () => { const ml = r(1, 20) * 50; return { say: 'Der Patient hat ' + ml + ' Milliliter getrunken.', ans: '' + ml, ar: 'الكمية بالمليلتر' }; }];
  return Array.from({ length: 10 }, (_, k) => gens[(k + Math.floor(Math.random() * gens.length)) % gens.length]()); };
W.screen('numbers', (el, mode, d) => { d = mode === 'day' ? +d : 0; const items = NUMS(); let k = 0, ok = 0;
  const render = () => { if (k >= items.length) { el.innerHTML = W.back('الأرقام والأوقات', d ? 'home' : 'lib') + '<div class="flash"><div class="emo">🔢</div><div class="big">' + ok + ' من ' + items.length + '</div>' + doneBtn(d, 'numbers') + '</div>'; bindDone(el, d, 'numbers'); return; }
    const x = items[k]; el.innerHTML = W.back('الأرقام · ' + (k + 1) + '/' + items.length, d ? 'home' : 'lib') + '<div class="card col"><div class="small mut">استمع واكتب: ' + esc(x.ar) + '</div><div class="row" style="gap:8px"><button class="btn gold" id="p1">▶ استمع</button><button class="btn" id="p2">🐢</button></div>'
      + '<input type="text" id="in" dir="ltr" inputmode="text" autocomplete="off"><button class="btn gold" id="ck">تحقق</button><div id="res"></div></div>';
    W.$('#p1', el).onclick = () => W.say(x.say, 'de'); W.$('#p2', el).onclick = () => W.say(x.say, 'de', { rate: 0.7 }); setTimeout(() => W.say(x.say, 'de'), 300);
    W.$('#ck', el).onclick = () => { const v = W.$('#in', el).value.replace(/\s/g, '').replace(/[×*]/g, 'x').replace(/\.$/, '.'); const n = s => s.replace(/^0+(\d)/, '$1');
      const good = [x.ans].concat(x.alt || []).some(a => n(a) === n(v) || n(a.replace(/\.$/, '')) === n(v.replace(/\.$/, '')));
      if (good) ok++; else W.addError('dict', { de: x.say, got: v, ar: 'الجواب: ' + x.ans });
      W.$('#res', el).innerHTML = (good ? '✅ صحيح' : '❌ الصحيح: <b class="de">' + esc(x.ans) + '</b>') + '<div class="de-b small" style="margin-top:6px">' + esc(x.say) + '</div><button class="btn gold" id="nx" style="margin-top:8px">التالي</button>';
      W.$('#ck', el).disabled = true; W.$('#nx', el).onclick = () => { k++; render(); }; };
    W.$('#in', el).onkeydown = e => { if (e.key === 'Enter') W.$('#ck', el).click(); }; };
  render(); });

/* ---------- Grammatik: richtig sagen / Satzbau / Artikel ---------- */
const articleDrill = () => { const L = (W.words().alle || []).map((w, i) => [w, i]).filter(([w]) => /^(der|die|das)\s+[A-ZÄÖÜ][a-zäöüß]+$/i.test(w[0].trim()));
  return W.pick(L, 5).map(([w]) => { const m = /^(der|die|das)\s+(.*)$/i.exec(w[0].trim()); return { type: 'article', noun: m[2], right: m[1].toLowerCase(), ar: w[2] }; }); };
W.screen('grammar', (el, mode, d) => { d = mode === 'day' ? +d : 0; const G = W.D.grammar || []; const items = W.pick(G, 7).concat(articleDrill()); let k = 0, ok = 0;
  const render = () => { if (k >= items.length) { el.innerHTML = W.back('قل الجملة صحيحة', d ? 'home' : 'lib') + '<div class="flash"><div class="emo">🧩</div><div class="big">' + ok + ' من ' + items.length + '</div>' + doneBtn(d, 'grammar') + '</div>'; bindDone(el, d, 'grammar'); return; }
    const x = items[k]; let html = W.back('القواعد · ' + (k + 1) + '/' + items.length, d ? 'home' : 'lib') + '<div class="card col">';
    if (x.type === 'article') { html += '<div class="small mut">اختر الأداة الصحيحة</div><div class="huge de" style="text-align:center">___ ' + esc(x.noun) + '</div><div class="tiny mut" style="text-align:center">' + esc(x.ar) + '</div><div class="grid3">' + ['der', 'die', 'das'].map(a => '<button class="btn" data-a="' + a + '"><span class="art-' + a + '">' + a + '</span></button>').join('') + '</div><div id="res"></div>'; }
    else if (x.type === 'order') { const parts = W.shuffle(x.right.replace(/[.?!]$/, '').split(' ')); html += '<div class="small mut">رتّب الكلمات: ' + esc(x.ar) + '</div><div class="de-b big" id="built" style="min-height:40px;border-bottom:1px dashed var(--line2)"></div><div class="chips" id="pool">' + parts.map((p, j) => '<button class="pill de" data-p="' + j + '">' + esc(p) + '</button>').join('') + '</div><div class="row" style="gap:8px"><button class="btn" id="clr">امسح</button><button class="btn gold" id="ck">تحقق</button></div><div id="res"></div>'; x._parts = parts; }
    else { html += '<div class="small mut">في هذه الجملة خطأ. قلها أو اكتبها صحيحة.</div><div class="de-b big" style="color:var(--red-fg)">' + esc(x.wrong) + '</div><div class="tiny mut">' + esc(x.ar) + (x.hint ? ' · تلميح: ' + esc(x.hint) : '') + '</div><input type="text" id="in" dir="ltr" autocomplete="off" spellcheck="false" placeholder="Die richtige Version…"><div class="row" style="gap:8px">' + (micOK() ? '<button class="btn" id="mic">🎤 قلها</button>' : '') + '<button class="btn gold" id="ck">تحقق</button></div><div id="res"></div>'; }
    el.innerHTML = html + '</div>';
    const result = (good, extra) => { if (good) ok++; else W.addError('gram', { de: x.right || (x.right + ' ' + x.noun), got: extra || '', ar: x.ar }); W.$('#res', el).innerHTML = (good ? '✅ ' : '❌ ') + '<span class="de" style="font-weight:700">' + esc(x.type === 'article' ? x.right + ' ' + x.noun : x.right) + '</span>' + (x.why ? '<div class="tiny mut">' + esc(x.why) + '</div>' : '') + '<button class="btn gold wide" id="nx" style="margin-top:8px">التالي</button>';
      W.say(x.type === 'article' ? x.right + ' ' + x.noun : x.right, 'de'); W.$('#nx', el).onclick = () => { k++; render(); }; };
    if (x.type === 'article') W.$$('[data-a]', el).forEach(b => b.onclick = () => { W.$$('[data-a]', el).forEach(z => z.disabled = true); result(b.dataset.a === x.right, b.dataset.a); });
    else if (x.type === 'order') { const built = []; W.$$('[data-p]', el).forEach(b => b.onclick = () => { built.push(x._parts[+b.dataset.p]); b.disabled = true; W.$('#built', el).textContent = built.join(' '); });
      W.$('#clr', el).onclick = () => { built.length = 0; W.$('#built', el).textContent = ''; W.$$('[data-p]', el).forEach(b => b.disabled = false); };
      W.$('#ck', el).onclick = () => result(W.norm(built.join(' ')) === W.norm(x.right), built.join(' ')); }
    else { W.$('#ck', el).onclick = () => { const v = W.$('#in', el).value; result(W.sim(v, x.right) >= 0.9, v); };
      const mic = W.$('#mic', el); if (mic) mic.onclick = async () => { const r = await W.listen({ maxMs: 7000 }); if (r.ok) { W.q('#in', el).value = r.text; result(W.score(x.right, r.alts || r.text) >= 85, r.text); } }; }
  };
  render(); });

/* ---------- Sprechpakete (30 Themen) ---------- */
W.screen('speak', (el, id, mode, d) => { const P = W.D.packs || [];
  if (!id) { el.innerHTML = W.back('حزم الكلام', 'lib') + '<div class="grid2">' + P.map(p => '<a class="card2" href="#/speak/' + p.id + '" style="text-decoration:none;color:inherit;display:block"><div style="font-size:26px">' + p.emoji + '</div><b>' + esc(p.topicAr) + '</b><div class="tiny mut de">' + esc(p.topicDe) + '</div></a>').join('') + '</div>'; return; }
  d = mode === 'day' ? +d : 0; const p = P.find(x => x.id === id) || P[0]; if (!p) return; let qi = 0;
  const LV = { beschreiben: 'أصف', erzaehlen: 'أحكي', meinung: 'رأيي', diskutieren: 'أناقش' };
  const render = (heard) => { const q = p.questions[qi];
    el.innerHTML = W.back(p.emoji + ' ' + p.topicAr, d ? 'home' : 'speak') + '<div class="card2" style="margin-bottom:10px"><div class="tiny mut">كلماتك لهذا الموضوع</div><div class="chips" style="margin-top:6px">' + p.words.map(w => '<span class="tag de">' + esc(w) + '</span>').join('') + '</div></div>'
      + '<div class="h2">💬 جمل جاهزة</div>' + p.phrases.map((x, k) => phraseCard(x, k)).join('')
      + '<div class="h2">❓ السؤال ' + (qi + 1) + ' من ' + p.questions.length + ' · <span class="tag gold">' + (LV[q.lv] || '') + '</span></div><div class="card"><div class="de-b big">' + esc(q.de) + '</div><div class="tiny mut">' + esc(q.ar) + '</div><button class="icon-btn" id="sq" style="margin-top:8px">' + W.ICONS.spk + '</button></div>'
      + (heard ? '<div class="card2" style="margin-top:8px"><div class="tiny mut">ما سمعته:</div><div class="de-b">' + esc(heard) + '</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' + (micOK() ? '<button class="btn gold" id="go">🎤 أجب</button><button class="btn" id="st">أنهيت</button>' : '') + '<button class="btn" id="md">جواب نموذجي</button><button class="btn" id="nq">السؤال التالي</button></div><div id="mod"></div>'
      + doneBtn(d, 'speak');
    bindPhrasesLive(el, () => p.phrases);
    W.$('#sq', el).onclick = () => W.say(q.de, 'de', { alt: true });
    const go = W.$('#go', el); if (go) { go.onclick = async () => { go.disabled = true; go.textContent = '🎤 أسمعك…'; const r = await W.listen({ long: true, maxMs: 90000 }); render(r.text || ''); }; W.$('#st', el).onclick = () => W.stopListen(); }
    W.$('#md', el).onclick = () => { const m = q.model || p.model; W.$('#mod', el).innerHTML = '<div class="card2" style="margin-top:8px"><div class="de-b">' + esc(m.de) + '</div><div class="tiny mut" style="margin-top:6px">' + esc(m.ar) + '</div></div>'; W.say(m.de, 'de'); };
    W.$('#nq', el).onclick = () => { qi = (qi + 1) % p.questions.length; render(''); };
    bindDone(el, d, 'speak'); };
  render(''); });

/* ---------- Sprechminute mit Aufnahme ---------- */
W.screen('minute', (el, d) => { d = +d || 0; const T = W.D.minute || [{ de: 'Erzähl von deinem Tag.', ar: 'احكِ عن يومك.' }]; const s = S(); const len = C.stage(s.dayPtr).id >= 'C' ? 120 : 60;
  const topic = T[((d || s.dayPtr) - 1) % T.length]; let rec = null, t = null;
  const list = async () => { const L = (await W.recList().catch(() => [])).sort((a, b) => a.at < b.at ? -1 : 1); const box = W.$('#lst', el); if (!box) return;
    box.innerHTML = L.length ? L.map(r => '<div class="card2 row" style="margin-bottom:6px"><div style="flex:1"><div class="small" style="font-weight:600">' + esc(r.topicAr || '') + '</div><div class="tiny mut">' + esc(r.at.slice(0, 16).replace('T', ' ')) + ' · ' + r.sec + ' ث</div></div><button class="icon-btn" data-pl="' + r.id + '">' + W.ICONS.play + '</button><button class="icon-btn" data-del="' + r.id + '">✕</button></div>').join('') : '<div class="tiny mut">لا توجد تسجيلات بعد.</div>';
    W.$$('[data-pl]', box).forEach(b => b.onclick = () => { const r = L.find(x => x.id === b.dataset.pl); if (r) new Audio(URL.createObjectURL(r.blob)).play(); });
    W.$$('[data-del]', box).forEach(b => b.onclick = async () => { if (confirm('حذف هذا التسجيل؟')) { await W.recDel(b.dataset.del); list(); } }); };
  el.innerHTML = W.back('دقيقة الكلام', d ? 'home' : 'lib') + '<div class="card" style="text-align:center"><div class="tiny mut">موضوع اليوم · تكلّم ' + (len / 60) + ' دقيقة بدون توقف</div><div class="de-b big" style="margin:8px 0;text-align:center">' + esc(topic.de) + '</div><div class="small mut">' + esc(topic.ar) + '</div>'
    + '<div class="huge timer" id="tm" style="margin:12px 0">' + len + '</div><div class="row" style="justify-content:center;gap:10px"><button class="btn gold" id="go">⏺ ابدأ التسجيل</button><button class="btn" id="sq">🔊 الموضوع</button></div><div class="tiny mut" style="margin-top:8px">نصيحة: لا تتوقف لتبحث عن الكلمة الكاملة. قل ما تعرفه بطريقة أخرى.</div></div>'
    + '<div class="h2">تسجيلاتي (قارن الأول بالأخير)</div><div id="lst"></div>' + doneBtn(d, 'speak');
  W.$('#sq', el).onclick = () => W.say(topic.de, 'de');
  const go = W.$('#go', el); go.onclick = async () => { if (rec) { clearInterval(t); const blob = await rec.stop(); rec = null; go.textContent = '⏺ ابدأ التسجيل'; const sec = len - (+W.q('#tm', el).textContent);
      await W.recSave({ id: 'r' + Date.now(), at: new Date().toISOString(), topicAr: topic.ar, sec, blob }); W.q('#tm', el).textContent = len; W.toast('✅ تم حفظ التسجيل', 'gold'); list(); return; }
    try { rec = await W.recorder(); } catch (e) { W.toast('لا يمكن استعمال الميكروفون', 'red'); return; } go.textContent = '⏹ أوقف'; let left = len;
    t = setInterval(() => { left--; W.$('#tm', el).textContent = left; if (left <= 0) go.click(); }, 1000); };
  bindDone(el, d, 'speak'); list(); });

/* ---------- Lesen ---------- */
W.screen('reading', (el, id, mode, d) => { const R = W.D.reading || [];
  if (!id) { el.innerHTML = W.back('اقرأ', 'lib') + '<div class="col">' + R.map(r => '<a class="task" href="#/reading/' + r.id + '" style="text-decoration:none;color:inherit"><div style="font-size:22px">' + r.emoji + '</div><div style="flex:1"><b>' + esc(r.titleAr) + '</b><div class="tiny mut">' + esc(r.kindAr) + ' · ' + (r.cat === 'pflege' ? '🏥' : '🌍') + '</div></div></a>').join('') + '</div>'; return; }
  d = mode === 'day' ? +d : 0; const r = R.find(x => x.id === id) || R[0]; if (!r) return; let qi = 0, ok = 0;
  let text = esc(r.de); (r.gloss || []).forEach(([g, a], k) => { text = text.replace(new RegExp('(' + g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')'), '<button class="pill de" data-gl="' + k + '" style="padding:1px 8px">$1</button>'); });
  el.innerHTML = W.back(r.emoji + ' ' + r.titleAr, d ? 'home' : 'reading') + '<div class="tiny mut" style="margin-bottom:8px">' + esc(r.kindAr) + ' · اقرأ النص، واضغط على الكلمات الملوّنة لترى معناها.</div>'
    + '<div class="card de-b" style="white-space:pre-line;line-height:1.8;font-size:17px">' + text + '</div><div id="gl" class="small" style="margin:8px 0;min-height:22px"></div><button class="btn" id="rd">🔊 اقرأ لي النص</button><div class="h2">الأسئلة</div><div id="q"></div>';
  W.$$('[data-gl]', el).forEach(b => b.onclick = () => { const g = r.gloss[+b.dataset.gl]; W.$('#gl', el).innerHTML = '<span class="de"><b>' + esc(g[0]) + '</b></span> = ' + esc(g[1]); W.say(g[0], 'de'); });
  W.$('#rd', el).onclick = () => W.say(r.de, 'de');
  const rq = () => { const box = W.$('#q', el); if (qi >= r.q.length) { box.innerHTML = '<div class="card2">✅ ' + ok + ' من ' + r.q.length + '</div>' + doneBtn(d, 'reading'); bindDone(el, d, 'reading'); return; }
    const q = r.q[qi]; box.innerHTML = '<div class="card2"><div class="de-b" style="font-weight:600">' + esc(q.q) + '</div><div class="tiny mut">' + esc(q.qAr || '') + '</div></div><div class="col" style="margin-top:6px">' + q.opts.map((o, j) => '<button class="task" data-o="' + j + '"><div class="de-b" style="flex:1">' + esc(o) + '</div></button>').join('') + '</div>';
    W.$$('[data-o]', box).forEach(b => b.onclick = () => { const good = +b.dataset.o === q.a; if (good) ok++; b.style.background = good ? 'var(--green-bg)' : 'var(--red-bg)'; setTimeout(() => { qi++; rq(); }, 900); }); };
  rq(); });

/* ---------- Kurz schreiben ---------- */
W.screen('writing', (el, id, mode, d) => { const R = W.D.writing || [];
  if (!id) { el.innerHTML = W.back('كتابة قصيرة', 'lib') + '<div class="col">' + R.map(r => '<a class="task" href="#/writing/' + r.id + '" style="text-decoration:none;color:inherit"><div style="font-size:22px">' + r.emoji + '</div><div style="flex:1"><b>' + esc(r.titleAr) + '</b><div class="tiny mut">' + esc(r.kindAr) + '</div></div></a>').join('') + '</div>'; return; }
  d = mode === 'day' ? +d : 0; const r = R.find(x => x.id === id) || R[0]; if (!r) return; const s = S();
  el.innerHTML = W.back(r.emoji + ' ' + r.titleAr, d ? 'home' : 'writing') + '<div class="card"><div class="tiny mut">' + esc(r.kindAr) + '</div><div style="font-weight:600;margin:6px 0">' + esc(r.taskAr) + '</div><div class="de-b small mut">' + esc(r.taskDe) + '</div>'
    + '<div class="chips" style="margin-top:8px">' + (r.hints || []).map(h => '<span class="tag de">' + esc(h) + '</span>').join('') + '</div></div>'
    + '<textarea id="tx" dir="ltr" spellcheck="true" lang="de" placeholder="Schreib hier…" style="margin-top:10px">' + esc((s.notes.find(n => n.wid === r.id) || {}).text || '') + '</textarea>'
    + '<button class="btn gold wide" id="md" style="margin-top:8px">قارن بالنص النموذجي</button><div id="mod"></div>' + doneBtn(d, 'writing');
  W.$('#md', el).onclick = () => { const v = W.$('#tx', el).value.trim(); if (v) { s.notes = s.notes.filter(n => n.wid !== r.id); s.notes.push({ at: W.todayKey(), from: 'كتابتي', wid: r.id, text: v }); W.save(); }
    W.$('#mod', el).innerHTML = '<div class="card2" style="margin-top:8px"><div class="tiny mut">نص نموذجي</div><div class="de-b" style="white-space:pre-line;margin-top:6px">' + esc(r.model) + '</div><div class="tiny mut" style="margin-top:8px">✔ قارن: التحية؟ السبب؟ الطلب؟ الختام؟ الفعل في المكان الثاني؟</div></div>'; };
  bindDone(el, d, 'writing'); });

/* ---------- Partner-Karten ---------- */
W.screen('partner', (el, id) => { const P = W.D.partner || [];
  if (!id) { el.innerHTML = W.back('بطاقات الشريك', 'lib') + '<div class="card2 small" style="margin-bottom:10px">اتصل بصديقك على WhatsApp، وافتحا نفس البطاقة. كل واحد يختار دوره. القاعدة: بالألماني فقط 😄 من يتكلم بالعربي يخسر نقطة.</div>'
    + '<button class="btn gold wide" id="rnd" style="margin-bottom:10px">🎲 موضوع عشوائي: 5 دقائق بالألماني</button><div class="col">' + P.map(p => '<a class="task" href="#/partner/' + p.id + '" style="text-decoration:none;color:inherit"><div style="font-size:22px">' + p.emoji + '</div><div style="flex:1"><b>' + esc(p.titleAr) + '</b><div class="tiny mut">' + esc(p.A.roleAr) + ' ↔ ' + esc(p.B.roleAr) + '</div></div></a>').join('') + '</div>';
    W.$('#rnd', el).onclick = () => { const T = W.D.minute || []; const t = T[Math.floor(Math.random() * T.length)]; W.modal('<div class="big">🎲 تكلّما 5 دقائق عن:</div><div class="de-b big" style="margin:10px 0">' + esc(t.de) + '</div><div class="mut">' + esc(t.ar) + '</div><button class="btn gold wide" data-close style="margin-top:12px">حسناً</button>'); }; return; }
  const p = P.find(x => x.id === id) || P[0]; let role = 'A';
  const render = () => { const R = p[role]; el.innerHTML = W.back(p.emoji + ' ' + p.titleAr, 'partner') + '<div class="chips" style="margin-bottom:10px">' + ['A', 'B'].map(k => '<button class="pill' + (role === k ? ' on' : '') + '" data-r="' + k + '">' + esc(p[k].roleAr) + '</button>').join('') + '</div>'
      + '<div class="card"><div class="tiny mut">دورك</div><div class="big">' + esc(R.roleAr) + ' <span class="de small mut">(' + esc(R.roleDe) + ')</span></div><div class="small" style="margin-top:6px">' + esc(R.taskAr) + '</div></div>'
      + '<div class="h2">ما يمكنك أن تقوله</div>' + R.say.map((x, k) => phraseCard(x, k)).join('') + '<div class="h2">كلمات مساعدة</div><div class="chips">' + R.words.map(w => '<span class="tag de">' + esc(w) + '</span>').join('') + '</div>'
      + '<div class="card" style="text-align:center;margin-top:12px"><div class="huge timer" id="tm">' + (p.min || 5) + ':00</div><div class="row" style="justify-content:center;gap:8px"><button class="btn gold" id="go">▶ ابدأ المؤقّت</button><button class="btn" id="sw">⇄ بدّلا الأدوار</button></div></div>';
    bindPhrasesLive(el, () => R.say); W.$$('[data-r]', el).forEach(b => b.onclick = () => { role = b.dataset.r; render(); }); W.$('#sw', el).onclick = () => { role = role === 'A' ? 'B' : 'A'; render(); };
    W.$('#go', el).onclick = () => { let left = (p.min || 5) * 60; clearInterval(W._pt); W._pt = setInterval(() => { left--; const e = W.$('#tm', el); if (!e) return clearInterval(W._pt); e.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); if (left <= 0) { clearInterval(W._pt); W.toast('⏰ انتهى الوقت! بدّلا الأدوار', 'gold'); } }, 1000); }; };
  render(); });

/* ---------- Gesprächssimulator ---------- */
W.screen('sim', (el, id, mode, d) => { const L = W.D.sim || [];
  if (!id) { el.innerHTML = W.back('محاكي المحادثة', 'lib') + '<div class="col">' + L.map(x => '<a class="task" href="#/sim/' + x.id + '" style="text-decoration:none;color:inherit"><div style="font-size:22px">' + x.emoji + '</div><div style="flex:1"><b>' + esc(x.titleAr) + '</b><div class="tiny mut">' + esc(x.roleAr) + ' · ' + x.steps.length + ' خطوات</div></div></a>').join('') + '</div>'; return; }
  d = mode === 'day' ? +d : 0; const x = L.find(z => z.id === id) || L[0]; if (!x) return; let k = 0; const log = [];
  const render = (heard) => { if (k >= x.steps.length) { el.innerHTML = W.back(x.emoji + ' ' + x.titleAr, d ? 'home' : 'sim') + '<div class="flash"><div class="emo">🎭</div><div class="big">أنهيت المحادثة!</div><div class="small mut">أعدها بعد يومين، وستلاحظ أنك أسرع.</div>' + doneBtn(d, 'sim') + '</div>'; bindDone(el, d, 'sim'); return; }
    const st = x.steps[k]; const toks = W.norm(heard || '').split(' '); const hit = (st.expect || []).map(g => g.some(w => toks.some(t => t.startsWith(W.norm(w).slice(0, Math.max(3, W.norm(w).length - 1))))));
    el.innerHTML = W.back(x.emoji + ' ' + x.titleAr, d ? 'home' : 'sim') + '<div class="tiny mut" style="margin-bottom:6px">دورك: ' + esc(x.roleAr) + ' · ' + (k + 1) + '/' + x.steps.length + '</div>'
      + log.map(m => '<div class="card2" style="margin-bottom:6px;' + (m.me ? 'background:var(--green-bg)' : '') + '"><div class="de-b small">' + esc(m.t) + '</div></div>').join('')
      + '<div class="card"><div class="tiny mut">' + esc(x.otherAr) + ' يقول:</div><div class="de-b big">' + esc(st.other) + '</div><div class="tiny mut">' + esc(st.otherAr) + '</div><button class="icon-btn" id="sq" style="margin-top:6px">' + W.ICONS.spk + '</button></div>'
      + '<div class="card2" style="margin-top:8px"><div class="tiny">🎯 المطلوب: ' + esc(st.goalAr) + '</div></div>'
      + (heard ? '<div class="card2" style="margin-top:8px"><div class="tiny mut">قلت:</div><div class="de-b">' + esc(heard) + '</div><div class="small" style="margin-top:4px">' + hit.map((h, j) => (h ? '✅ ' : '❌ ') + esc((st.expectAr || [])[j] || '')).join(' · ') + '</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' + (micOK() ? '<button class="btn gold" id="go">🎤 أجب</button>' : '') + '<button class="btn" id="hn">جواب مقترح</button><button class="btn" id="nx">التالي</button></div><div id="md"></div>';
    setTimeout(() => W.say(st.other, 'de', { alt: true }), 300); W.$('#sq', el).onclick = () => W.say(st.other, 'de', { alt: true });
    const go = W.$('#go', el); if (go) go.onclick = async () => { go.disabled = true; const r = await W.listen({ long: true, maxMs: 30000 }); render(r.text || ''); };
    W.$('#hn', el).onclick = () => { W.$('#md', el).innerHTML = '<div class="card2" style="margin-top:8px"><div class="de-b">' + esc(st.model) + '</div><div class="tiny mut">' + esc(st.modelAr) + '</div></div>'; W.say(st.model, 'de'); };
    W.$('#nx', el).onclick = () => { log.push({ t: st.other }); log.push({ t: heard || st.model, me: true }); k++; render(''); }; };
  render(''); });
})();
