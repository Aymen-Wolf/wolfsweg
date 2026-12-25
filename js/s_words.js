/* Wolfsweg – Wörter: Tageswörter, freie Wiederholung (Hören/Schriftlich), alle Wörter, Karten (SRS), Wort-Mission, Suche */
(function () {
'use strict';
const W = window.W, C = W.coach, esc = W.esc; const S = () => W.S();
const LISTS = { alle: 'الـ10,000 كلمة', pflege: 'كلمات التمريض' };

const LEG = '<details class="tiny mut" style="margin:-2px 0 8px"><summary>ما معنى (In) و(Ak) …؟</summary>In = فعل بلا مفعول · G = بمفعول أو بدونه · Ak = مفعول Akkusativ · D = مفعول Dativ · Ak/D = الاثنان · N = sein/werden · M = فعل مساعد (Modalverb) · R = فعل مع sich</details>';
/* Auswahl (v1.3): angekreuzte Woerter -> 'المختار' */
const SEL = new Set(); W.wordSel = SEL;
/* Wortzeile */
const wordRow = (list, i, extra) => { const w = W.word(list, i); if (!w) return ''; const emo = W.emoji(w[0]);
  return '<div class="wordrow" id="wr_' + list + '_' + i + '" data-l="' + list + '" data-i="' + i + '">'
    + '<button class="selbox' + (SEL.has(list + ':' + i) ? ' on' : '') + '" data-act="sel" aria-label="اختر">' + (SEL.has(list + ':' + i) ? '✓' : '') + '</button>'
    + '<button class="icon-btn" data-act="hard" aria-label="صعبة" style="width:38px;height:38px">' + (W.isHard(list, i) ? W.ICONS.starOn : W.ICONS.star) + '</button>'
    + '<div class="w"><div style="font-weight:600">' + (emo ? emo + ' ' : '') + W.deHtml(w[0]) + (w[1] ? ' <span class="tiny mut de">(' + esc(w[1]) + ')</span>' : '') + '</div><div class="small mut">' + esc(w[2]) + '</div></div>'
    + (extra || '') + '<button class="icon-btn" data-act="say" aria-label="استمع" style="width:38px;height:38px">' + W.ICONS.spk + '</button></div>'; };
const bindRows = (el, onChange) => { el.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const r = b.closest('.wordrow'); if (!r) return;
  const l = r.dataset.l, i = +r.dataset.i, w = W.word(l, i);
  if (b.dataset.act === 'say') W.say(W.cleanDe(w[0]), 'de');
  if (b.dataset.act === 'sel') { const k = l + ':' + i; if (SEL.has(k)) SEL.delete(k); else SEL.add(k); b.classList.toggle('on', SEL.has(k)); b.textContent = SEL.has(k) ? '✓' : ''; if (W._pb) W._pb.upd(); }
  if (b.dataset.act === 'hard') { W.toggleHard(l, i); b.innerHTML = W.isHard(l, i) ? W.ICONS.starOn : W.ICONS.star; }
  if (b.dataset.act === 'known') { W.toggleKnown(l, i); b.classList.toggle('on', W.isKnown(l, i)); b.textContent = W.isKnown(l, i) ? 'أعرفها ✓' : 'أعرفها؟'; }
  onChange && onChange(); }); };

/* Hoeren nach Modus (v1.3): سريع DE→AR→DE · عادي DE×2→AR→DE · بطيء DE×3→AR→DE · تلقائي neu=بطيء, bekannt=سريع; Runden 1/2/3/5/∞ */
W.isNewWord = (l, i) => { if (W.isKnown(l, i)) return false; const c = S().srs['w:' + l + ':' + i + ':r']; return !c || !c.reps; };
W.wordKind = (l, i) => W.isHard(l, i) ? 'hard' : W.isNewWord(l, i) ? 'new' : 'known';
const playList = async (items, el, opt) => { let n = 0; opt = opt || {};
  await W.loopRounds(async () => { const tok = W.speakToken();
    for (const [l, i] of items) { if (W.speakToken() !== tok) return false; const w = W.word(l, i); if (!w) continue;
      W.$$('.wordrow.on', el).forEach(x => x.classList.remove('on')); const row = W.$('#wr_' + l + '_' + i, el); if (row) { row.classList.add('on'); row.scrollIntoView({ block: 'nearest' }); }
      const ok = await W.sayItem(W.cleanDe(w[0]), W.cleanAr(w[2]), W.wordKind(l, i)); if (!ok) return false; n++; if (opt.onWord) opt.onWord(l, i); }
    return true; });
  return n; };
const selItems = (items) => items.filter(([l, i]) => SEL.has(l + ':' + i));
W.playList = playList;

/* ---------- Tageswörter ---------- */
W.screen('words', (el, mode, arg) => {
  if (mode !== 'day') return allWords(el);
  const d = +arg; const D = C.dayData(d) || {}; const items = (D.words || []);
  let html = W.back('كلمات اليوم ' + d + ' · ' + (D.topicAr || ''), 'home')
    + '<div class="tiny mut" style="margin-bottom:8px">استمع ← علّم «أعرفها» و⭐ ← «تم»</div>'
    + W.playbar('<button class="pill" id="unk">الجديدة فقط</button>') + LEG + '<div id="lst">';
  items.forEach(([l, i]) => { html += wordRow(l, i, '<button class="pill' + (W.isKnown(l, i) ? ' on' : '') + '" data-act="known">' + (W.isKnown(l, i) ? 'أعرفها ✓' : 'أعرفها؟') + '</button>'); });
  html += '</div><button class="btn gold wide" id="ok" style="margin-top:14px">تم ✓</button>';
  SEL.clear(); el.innerHTML = html; bindRows(el);
  let onlyNew = false;
  W._pb = W.bindPlaybar(el, { sel: () => selItems(items).length, play: (only) => { const list = (only ? selItems(items) : items).filter(([l, i]) => !onlyNew || !W.isKnown(l, i)); playList(list, el, { onWord: () => W.log('words', 1) }); } });
  W.$('#unk', el).onclick = e => { onlyNew = !onlyNew; e.target.classList.toggle('on', onlyNew); };
  W.$('#ok', el).onclick = () => { const s = S(); let added = 0; const today = W.todayKey(); const lim = s.settings.newCards;
    const newToday = Object.values(s.srs).filter(c => c.created === today).length;
    items.forEach(([l, i]) => { if (W.isKnown(l, i)) return; const id = 'w:' + l + ':' + i + ':r'; if (!s.srs[id] && newToday + added < lim) { W.addCard(id); s.srs[id].created = today; added++; } });
    W.save(); C.done(d, 'words'); W.toast('✅ ' + added + ' كلمة جديدة في البطاقات', 'gold'); W.go('#/home'); };
});

/* ---------- Alle Wörter ---------- */
function allWords(el) {
  const s = S(); let list = 'alle', g = 0;
  const render = () => { const L = W.words()[list] || []; const G = Math.ceil(L.length / 50);
    let html = W.back('كل الكلمات', 'lib') + '<div class="chips" style="margin-bottom:8px">' + Object.keys(LISTS).map(k => '<button class="pill' + (k === list ? ' on' : '') + '" data-list="' + k + '">' + LISTS[k] + '</button>').join('') + '</div>'
      + '<select id="g">' + Array.from({ length: G }, (_, k) => '<option value="' + k + '"' + (k === g ? ' selected' : '') + '>المجموعة ' + (k + 1) + ' (' + (k * 50 + 1) + '–' + Math.min(L.length, (k + 1) * 50) + ')</option>').join('') + '</select><div style="margin-top:8px">';
    html += W.playbar() + LEG;
    for (let i = g * 50; i < Math.min(L.length, g * 50 + 50); i++) html += wordRow(list, i, '<button class="pill' + (W.isKnown(list, i) ? ' on' : '') + '" data-act="known">' + (W.isKnown(list, i) ? 'أعرفها ✓' : 'أعرفها؟') + '</button>');
    el.innerHTML = html + '</div>'; const items = []; for (let i = g * 50; i < Math.min(L.length, g * 50 + 50); i++) items.push([list, i]);
    W._pb = W.bindPlaybar(el, { sel: () => selItems(items).length, play: (only) => playList(only ? selItems(items) : items, el, { onWord: () => W.log('review', 1) }) });
    W.$$('[data-list]', el).forEach(b => b.onclick = () => { list = b.dataset.list; g = 0; render(); });
    W.$('#g', el).onchange = e => { g = +e.target.value; render(); }; };
  render(); bindRows(el);
}

/* ---------- Freie Wiederholung: Hören oder Schriftlich, Original oder Themen ---------- */
W.screen('review', (el, sub) => {
  const s = S(); const R = s.review; const topics = W.D.topics || []; const LEARN = sub === 'learned';
  const groups = () => { if (LEARN) { const ids = Object.entries(s.srs).filter(([k]) => k[0] === 'w' && k.endsWith(':r')).sort((a, b) => (a[1].created || a[1].due || '').localeCompare(b[1].created || b[1].due || '')).map(([k]) => { const p = k.split(':'); return [p[1], +p[2]]; });
      const out = []; for (let k = 0; k < ids.length; k += 50) out.push({ label: 'كلماتي ' + (k + 1) + '–' + Math.min(ids.length, k + 50), items: ids.slice(k, k + 50) }); if (!out.length) out.push({ label: 'لا كلمات بعد', items: [] }); return out; }
    if (R.order === 'topic') { const t = topics.find(x => x.id === R.topic) || topics[0]; if (!t) return []; const out = [];
      for (let k = 0; k < t.items.length; k += 50) out.push({ label: t.ar + ' · ' + (k / 50 + 1), items: t.items.slice(k, k + 50) }); return out; }
    const list = R.order === 'pflege' ? 'pflege' : 'alle'; const L = W.words()[list] || []; const out = [];
    for (let k = 0; k < L.length; k += 50) out.push({ label: 'المجموعة ' + (k / 50 + 1) + ' (' + (k + 1) + '–' + Math.min(L.length, k + 50) + ')', items: Array.from({ length: Math.min(50, L.length - k) }, (_, j) => [list, k + j]) }); return out; };
  let mode = R.mode || 'listen', hideAr = false, hideDe = false, onlyHard = false;
  const render = () => { const G = groups(); if (R.grp >= G.length) R.grp = 0; const grp = G[R.grp] || { items: [] };
    const items = onlyHard ? grp.items.filter(([l, i]) => W.isHard(l, i)) : grp.items; const today = (s.logs[W.todayKey()] || {}).review || 0;
    let html = W.back(LEARN ? '🧠 ما تعلّمته في الرحلة' : '📚 قائمتي الكبيرة', 'home') + (LEARN ? '<div class="tiny mut" style="margin-bottom:8px">كلمات الرحلة التي درستها.</div>' : '') + '<div class="card2 row" style="margin-bottom:10px"><div style="flex:1"><div class="small">اليوم: <b>' + today + '</b> من <select id="gw2" style="width:auto;padding:2px 6px;display:inline-block">' + [100, 200, 300, 400, 500].map(n => '<option' + (n === s.settings.goalWords ? ' selected' : '') + '>' + n + '</option>').join('') + '</select> كلمة</div><div class="bar" style="margin-top:6px"><i style="width:' + Math.min(100, today / s.settings.goalWords * 100) + '%"></i></div></div></div>'
      + (LEARN ? '' : '<div class="chips" style="margin-bottom:8px">' + [['orig', '🔢 الترتيب الأصلي'], ['topic', '📂 حسب المواضيع'], ['pflege', '🏥 التمريض']].map(x => '<button class="pill' + (R.order === x[0] ? ' on' : '') + '" data-ord="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>');
    if (!LEARN && R.order === 'topic') html += '<select id="tp" style="margin-bottom:8px">' + topics.map(t => '<option value="' + t.id + '"' + (t.id === R.topic ? ' selected' : '') + '>' + t.emoji + ' ' + esc(t.ar) + ' (' + t.items.length + ')</option>').join('') + '</select>';
    html += '<div class="row" style="gap:8px"><select id="gr">' + G.map((x, k) => '<option value="' + k + '"' + (k === R.grp ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select></div>'
      + '<div class="chips" style="margin:10px 0">' + [['listen', '🎧 بالسمع'], ['write', '📝 مكتوبة']].map(x => '<button class="pill' + (mode === x[0] ? ' on' : '') + '" data-mode="' + x[0] + '">' + x[1] + '</button>').join('')
      + '<button class="pill' + (onlyHard ? ' on' : '') + '" id="oh">⭐ الصعبة فقط</button></div>';
    if (mode === 'listen') html += W.playbar() + '<label class="small row" style="gap:6px;margin:-4px 0 8px"><input type="checkbox" id="nx" ' + (R.next !== false ? 'checked' : '') + '> بعد آخر دورة: انتقل للمجموعة التالية وحده</label>';
    else html += '<div class="chips" style="margin-bottom:8px"><button class="pill' + (hideAr ? ' on' : '') + '" id="ha">أخفِ المعنى</button><button class="pill' + (hideDe ? ' on' : '') + '" id="hd">أخفِ الألماني</button><span class="tiny mut">اضغط على الكلمة لتظهر</span></div>';
    html += '<div id="lst">' + items.map(([l, i]) => wordRow(l, i)).join('') + '</div>';
    if (mode === 'write') html += '<button class="btn gold wide" id="wd" style="margin-top:12px">راجعتُ هذه المجموعة ✓</button>';
    el.innerHTML = html;
    if (mode === 'write') W.$$('.wordrow', el).forEach(r => { const w = W.$('.w', r); const de = w.children[0], ar = w.children[1];
      if (hideAr) ar.style.visibility = 'hidden'; if (hideDe) de.style.visibility = 'hidden'; w.onclick = () => { ar.style.visibility = de.style.visibility = 'visible'; }; });
    const gw2 = W.$('#gw2', el); if (gw2) gw2.onchange = e => { s.settings.goalWords = +e.target.value; W.save(); render(); };
    W.$$('[data-ord]', el).forEach(b => b.onclick = () => { R.order = b.dataset.ord; R.grp = 0; if (R.order === 'topic' && !R.topic && topics[0]) R.topic = topics[0].id; W.save(); render(); });
    W.$$('[data-mode]', el).forEach(b => b.onclick = () => { mode = R.mode = b.dataset.mode; W.save(); W.stopSpeak(); render(); });
    const tp = W.$('#tp', el); if (tp) tp.onchange = e => { R.topic = e.target.value; R.grp = 0; W.save(); render(); };
    W.$('#gr', el).onchange = e => { R.grp = +e.target.value; W.save(); W.stopSpeak(); render(); };
    W.$('#oh', el).onclick = () => { onlyHard = !onlyHard; render(); };
    const ha = W.$('#ha', el); if (ha) { ha.onclick = () => { hideAr = !hideAr; hideDe = false; render(); }; W.$('#hd', el).onclick = () => { hideDe = !hideDe; hideAr = false; render(); }; }
    const wd = W.$('#wd', el); if (wd) wd.onclick = () => { W.log('review', items.length); W.toast('✅ +' + items.length); R.grp = Math.min(G.length - 1, R.grp + 1); W.save(); render(); };
    if (mode === 'listen') { const nx = W.$('#nx', el); nx.onchange = () => { R.next = nx.checked; W.save(); };
      W._pb = W.bindPlaybar(el, { sel: () => selItems(items).length, play: async (only) => { const tok = W.speakToken();
        const n = await playList(only ? selItems(items) : items, el, { onWord: () => W.log('review', 1) });
        if (W.speakToken() === tok && n && !only && R.next !== false && (S().settings.rounds !== 0) && R.grp < G.length - 1) { R.grp++; W.save(); render(); setTimeout(() => { const p = W.$('[data-pb="play"]', el); p && p.click(); }, 600); } } }); }
  };
  render(); bindRows(el);
});

/* ---------- Karten (wie Anki), 4 Arten ---------- */
const storyLineWith = (word) => { const base = W.norm(W.cleanDe(word).replace(/^(der|die|das)\s+/i, '')); if (base.length < 3) return null;
  for (const st of (W.D.stories || [])) for (const ln of st.lines) { if (W.norm(ln.de).split(' ').some(t => t === base || (base.length > 5 && t.startsWith(base.slice(0, base.length - 1))))) return ln; } return null; };
W.screen('cards', (el, mode, d) => {
  const s = S(); let queue = W.dueCards(); const total = queue.length; let done = 0; let filt = 'all';
  const next = () => { queue = W.dueCards().filter(id => filt === 'all' || id.endsWith(':' + filt)); if (!queue.length) return finish(); show(queue[0]); };
  const finish = () => { el.innerHTML = W.back('البطاقات', d ? 'home' : 'lib') + '<div class="flash"><div class="emo">🏆</div><div class="big">لا توجد بطاقات مستحقة الآن</div><div class="mut small">راجعت ' + done + ' بطاقة. أحسنت!</div><a class="btn gold" href="#/' + (d ? 'home' : 'lib') + '">رجوع</a></div>';
    if (d) C.done(+d, 'cards'); };
  const show = (id) => { const p = id.split(':'); let front = '', back = '', speak = null, ar = '', de = '', kind = p[p.length - 1], emo = '';
    if (p[0] === 'w') { const w = W.word(p[1], +p[2]); if (!w) { delete s.srs[id]; return next(); } de = W.cleanDe(w[0]); ar = w[2]; emo = W.emoji(w[0]);
      const ln = storyLineWith(w[0]); const ex = ln ? '<div class="de-b small" style="background:var(--card2);border-radius:12px;padding:10px;margin-top:6px">' + esc(ln.de) + '</div><div class="tiny mut">' + esc(ln.ar) + '</div>' : '';
      if (kind === 'r') { front = (emo ? '<div class="emo">' + emo + '</div>' : '') + '<div class="huge">' + W.deHtml(w[0]) + '</div>' + (w[1] ? '<div class="tiny mut de">' + esc(w[1]) + '</div>' : ''); back = '<div class="big">' + esc(ar) + '</div>' + ex; speak = de; }
      if (kind === 'p') { front = (emo ? '<div class="emo">' + emo + '</div>' : '') + '<div class="big">' + esc(ar) + '</div><div class="tiny mut">قلها بالألماني</div>'; back = '<div class="huge">' + W.deHtml(w[0]) + '</div>' + ex; }
      if (kind === 'i') { if (!emo) { delete s.srs[id]; return next(); } return pic(id, w, de, ar, emo); }
      if (kind === 'l') { front = '<div class="emo">🎧</div><div class="mut">استمع: ما هذه الكلمة؟</div>'; back = '<div class="huge">' + W.deHtml(w[0]) + '</div><div class="big">' + esc(ar) + '</div>'; speak = de; }
      if (kind === 'c') { if (!ln) { delete s.srs[id]; return next(); } const base = W.cleanDe(w[0]).replace(/^(der|die|das)\s+/i, '');
        const cl = ln.de.replace(new RegExp(base.slice(0, Math.max(3, base.length - 2)) + '\\S*', 'i'), '____'); front = '<div class="mut small">أكمل الجملة</div><div class="de-b big">' + esc(cl) + '</div><div class="tiny mut">' + esc(ln.ar) + '</div>'; back = '<div class="huge">' + W.deHtml(w[0]) + '</div><div class="de-b">' + esc(ln.de) + '</div>'; } }
    else if (p[0] === 's') { const x = (W.D.phraseIndex || {})[p[1]]; if (!x) { delete s.srs[id]; return next(); } de = x.de; ar = x.ar;
      if (kind === 'p') { front = '<div class="big">' + esc(ar) + '</div><div class="tiny mut">قلها بالألماني</div>'; back = '<div class="de-b big">' + esc(de) + '</div>'; }
      else { front = '<div class="de-b big">' + esc(de) + '</div>'; back = '<div class="big">' + esc(ar) + '</div>'; speak = de; } }
    else if (p[0] === 'e') { const e = s.errors[+p[1]]; if (!e) { delete s.srs[id]; return next(); } front = '<div class="tag red">من دفتر أخطائي</div><div class="mut">' + esc(e.ar || '') + '</div>'; back = '<div class="de-b big">' + esc(e.de || '') + '</div>'; de = e.de; }
    const typeName = { r: 'أفهم', p: 'أقول', l: 'أسمع', c: 'أكمل', i: 'صورة' }[kind] || '';
    el.innerHTML = W.back('البطاقات', d ? 'home' : 'lib') + '<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="tag">' + typeName + '</span><span class="small mut">مستحقة: ' + queue.length + ' · راجعت ' + done + '</span></div>'
      + '<div class="chips" style="margin-bottom:10px">' + [['all', 'الكل'], ['r', 'أفهم'], ['p', 'أقول'], ['l', 'أسمع'], ['c', 'أكمل'], ['i', 'صورة']].map(x => '<button class="pill' + (filt === x[0] ? ' on' : '') + '" data-f="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>'
      + '<div class="flash"><div>' + front + '</div><div id="bk" hidden style="width:100%;border-top:1px dashed var(--line2);padding-top:12px">' + back + '</div>'
      + '<div class="row" style="gap:10px">' + (de ? '<button class="icon-btn" id="sp" aria-label="استمع">' + W.ICONS.spk + '</button>' : '') + (kind === 'p' && W.canListen() ? '<button class="icon-btn gold" id="mic" aria-label="انطق">' + W.ICONS.mic + '</button>' : '') + '</div><div id="res" class="small"></div></div>'
      + '<button class="btn gold wide" id="show" style="margin-top:12px">أظهر الجواب</button><div class="rate" id="rt" hidden>'
      + [[1, 'نسيت'], [2, 'صعبة'], [3, 'جيدة'], [4, 'سهلة']].map(g => '<button class="r' + g[0] + '" data-g="' + g[0] + '"><div>' + g[1] + '</div><div class="tiny">' + W.preview(id, g[0]) + '</div></button>').join('') + '</div>';
    W.$$('[data-f]', el).forEach(b => b.onclick = () => { filt = b.dataset.f; next(); });
    if (speak) setTimeout(() => W.say(speak, 'de'), 250);
    const sp = W.$('#sp', el); if (sp) sp.onclick = () => W.say(de, 'de');
    const reveal = () => { W.$('#bk', el).hidden = false; W.$('#show', el).hidden = true; W.$('#rt', el).hidden = false; if (!speak && de) W.say(de, 'de'); };
    W.$('#show', el).onclick = reveal;
    const mic = W.$('#mic', el); if (mic) mic.onclick = async () => { mic.disabled = true; W.q('#res', el).textContent = '🎤 تكلّم الآن…'; const r = await W.listen({ maxMs: 6000 }); mic.disabled = false;
      const sc = r.ok ? W.score(de, r.alts && r.alts.length ? r.alts : r.text) : 0; W.logPush('pron', { de, score: sc });
      W.$('#res', el).innerHTML = r.ok ? 'سمعت: <span class="de">' + esc(r.text) + '</span> · <b style="color:' + (sc >= 80 ? 'var(--green)' : 'var(--red)') + '">' + sc + '%</b>' : 'لم أسمع شيئاً، جرّب مرة أخرى';
      if (sc && sc < 70) W.addError('pron', { de, got: r.text, ar }); reveal(); };
    W.$$('[data-g]', el).forEach(b => b.onclick = () => { const g = +b.dataset.g; const c = W.rate(id, g); done++;
      if (g === 1 && p[0] === 'w') W.addError('word', { de, ar });
      /* Stufen: nach 2 guten Wiederholungen kommen "sagen", "hören", "Lücke" dazu */
      if (p[0] === 'w' && kind === 'r' && c.reps >= 2) { const b0 = 'w:' + p[1] + ':' + p[2] + ':'; W.addCard(b0 + 'p'); if (W.emoji(W.word(p[1], +p[2])[0])) W.addCard(b0 + 'i', W.addDays(W.todayKey(), 1)); W.addCard(b0 + 'l', W.addDays(W.todayKey(), 1)); if (storyLineWith(W.word(p[1], +p[2])[0])) W.addCard(b0 + 'c', W.addDays(W.todayKey(), 2)); }
      if (p[0] === 's' && kind === 'r' && c.reps >= 2) W.addCard('s:' + p[1] + ':p');
      W.stopSpeak(); next(); });
  };
  /* v1.3 Bild-Karte: hoeren -> richtiges Bild waehlen (4 Bilder) */
  const pic = (id, w, de, ar, emo) => { const pool = [...new Set(Object.values(W.D.emoji || {}))].filter(x => x !== emo); const opts = W.pick(pool, 3).concat([emo]).sort(() => Math.random() - 0.5);
    el.innerHTML = W.back('البطاقات', d ? 'home' : 'lib') + '<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="tag">صورة</span><span class="small mut">مستحقة: ' + queue.length + '</span></div>'
      + '<div class="flash"><div class="emo">🎧</div><div class="mut">استمع واختر الصورة الصحيحة</div><button class="icon-btn" id="sp">' + W.ICONS.spk + '</button>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin-top:10px">' + opts.map(o => '<button class="card2" data-pic="' + o + '" style="font-size:44px;padding:14px">' + o + '</button>').join('') + '</div><div id="pr" class="small" style="margin-top:8px"></div></div>';
    const say = () => W.say(de, 'de'); setTimeout(say, 250); W.$('#sp', el).onclick = say;
    W.$$('[data-pic]', el).forEach(b => b.onclick = () => { const ok = b.dataset.pic === emo; W.$$('[data-pic]', el).forEach(x => { x.disabled = true; if (x.dataset.pic === emo) x.style.background = 'var(--green-bg)'; }); if (!ok) b.style.background = 'var(--red-bg)';
      W.$('#pr', el).innerHTML = W.deHtml(w[0]) + ' = ' + esc(ar); W.rate(id, ok ? 3 : 1); done++; if (!ok) W.addError('word', { de, ar }); setTimeout(() => { W.stopSpeak(); next(); }, 1400); }); };
  if (!total) return finish(); next();
});

/* ---------- Wort-Mission: 5 Wörter im eigenen Satz ---------- */
W.screen('mission', (el, d) => { d = +d || S().dayPtr; const D = C.dayData(d) || {};
  const pool = (D.words || []).filter(([l, i]) => { const w = W.word(l, i); return w && !/^\W/.test(w[0]); });
  let words = W.pick(pool.filter(([l, i]) => !W.isKnown(l, i)).concat(pool), 5); words = words.filter((x, k) => words.findIndex(y => y[0] === x[0] && y[1] === x[1]) === k).slice(0, 5);
  const q = D.mission || ('Erzähl etwas über das Thema: ' + (D.topicDe || ''));
  const render = (heard) => { const toks = W.norm(heard || '').split(' ');
    const hit = words.map(([l, i]) => { const b = W.norm(W.cleanDe(W.word(l, i)[0]).replace(/^(der|die|das)\s+/i, '')).split(' ')[0]; return !!heard && toks.some(t => t.startsWith(b.slice(0, Math.max(4, b.length - 2)))); });
    el.innerHTML = W.back('مهمة الكلمات', 'home') + '<div class="card"><div class="tiny mut">أجب بصوتك واستعمل الكلمات الخمس</div><div class="de-b big" style="margin:8px 0">' + esc(q) + '</div><button class="icon-btn" id="sq">' + W.ICONS.spk + '</button></div>'
      + '<div class="col" style="margin-top:10px">' + words.map(([l, i], k) => { const w = W.word(l, i); return '<div class="card2 row"><span style="font-size:20px">' + (hit[k] ? '✅' : heard ? '❌' : '⬜') + '</span><div style="flex:1">' + W.deHtml(w[0]) + '<div class="tiny mut">' + esc(w[2]) + '</div></div></div>'; }).join('') + '</div>'
      + (heard ? '<div class="card2" style="margin-top:10px"><div class="tiny mut">ما سمعته:</div><div class="de-b">' + esc(heard) + '</div></div>' : '')
      + '<div class="row" style="gap:8px;margin-top:12px">' + (W.canListen() ? '<button class="btn gold" id="go">🎤 تكلّم (حتى 60 ثانية)</button><button class="btn" id="st">أنهيت</button>' : '<div class="tiny mut">النطق يحتاج Chrome على Android أو الحاسوب.</div>') + '<button class="btn green" id="ok">تم ✓</button></div>';
    W.$('#sq', el).onclick = () => W.say(q, 'de');
    const go = W.$('#go', el); if (go) { go.onclick = async () => { go.disabled = true; go.textContent = '🎤 أسمعك…'; const r = await W.listen({ long: true, maxMs: 60000 }); render(r.text || ''); };
      W.$('#st', el).onclick = () => W.stopListen(); }
    W.$('#ok', el).onclick = () => { C.done(d, 'speak'); const n = hit.filter(Boolean).length; if (n >= 4) W.addPoints(20, 'مهمة الكلمات'); W.go('#/home'); }; };
  render('');
});

/* ---------- Suche ---------- */
W.screen('search', (el) => {
  el.innerHTML = W.back('البحث', 'lib') + '<input type="text" id="q" placeholder="اكتب كلمة بالألماني أو بالعربي" autofocus><div id="out" style="margin-top:10px"></div>';
  const q = W.$('#q', el), out = W.$('#out', el); let t = null;
  q.oninput = () => { clearTimeout(t); t = setTimeout(() => { const v = q.value.trim().toLowerCase(); if (v.length < 2) { out.innerHTML = ''; return; } let html = '', n = 0;
    const nA = x => String(x || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim(); const vA = nA(v).replace(/^ال/, '');
    const hits = []; for (const list of Object.keys(LISTS)) { (W.words()[list] || []).forEach((w, i) => { const b = W.cleanDe(w[0]).toLowerCase().replace(/^(der|die|das|sich)\s+/, ''); const a = nA(w[2]); const a1 = nA(W.cleanAr(w[2])).replace(/^ال/, '');
      const r = b === v || a1 === vA ? 0 : b.startsWith(v) || a1.startsWith(vA) ? 1 : (b.includes(v) || (vA.length > 1 && a.includes(vA))) ? 2 : -1; if (r >= 0) hits.push([r, b.length, list, i]); }); }
    hits.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const seenW = new Set(); hits.filter(h => { const k = W.cleanDe(W.word(h[2], h[3])[0]).toLowerCase(); if (seenW.has(k)) return false; seenW.add(k); return true; }).slice(0, 60).forEach(h => { html += wordRow(h[2], h[3]); n++; });
    const ph = Object.entries(W.D.phraseIndex || {}).filter(([, x]) => x.de.toLowerCase().includes(v) || nA(x.ar).includes(vA)).slice(0, 20);
    if (ph.length) html += '<div class="h2">جمل</div>' + ph.map(([, x]) => '<div class="card2" style="margin-bottom:6px"><div class="de-b">' + esc(x.de) + '</div><div class="tiny mut">' + esc(x.ar) + '</div></div>').join('');
    const st = []; (W.D.stories || []).forEach(s => s.lines.forEach(l => { if (st.length < 15 && (l.de.toLowerCase().includes(v) || l.ar.includes(v))) st.push([s, l]); }));
    if (st.length) html += '<div class="h2">في القصص</div>' + st.map(([s, l]) => '<a class="card2" href="#/story/' + s.id + '" style="display:block;margin-bottom:6px;text-decoration:none;color:inherit"><div class="tiny mut">' + esc(s.titleAr) + '</div><div class="de-b">' + esc(l.de) + '</div></a>').join('');
    out.innerHTML = html || '<div class="mut">لا توجد نتائج</div>'; }, 250); };
  bindRows(out);
});
})();
