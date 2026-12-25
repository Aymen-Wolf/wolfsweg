# -*- coding: utf-8 -*-
r"""
Wolfsweg – صانع الأصوات الطبيعية (Microsoft edge-tts)
تشغيل مرة واحدة على الحاسوب:  python tools\make_audio.py
- يحتاج الإنترنت و:  pip install edge-tts
- يمكن إيقافه (Ctrl+C) وإعادة تشغيله: يكمل من حيث توقف.
- النتيجة: مجلد audio\ + audio\index.js
خيارات:  --only stories   (القصص والجمل فقط، أسرع)   --jobs 4   (عدد التحميلات المتوازية)
"""
import os, re, sys, json, asyncio, argparse, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data'); OUT = os.path.join(ROOT, 'audio')
# الأصوات: جُمَل = Seraphina (امرأة) / Florian (رجل) · كلمة أو كلمتان = Katja / Conrad · العربية = Hamed
VOICES_LONG = {'A': 'de-DE-SeraphinaMultilingualNeural', 'B': 'de-DE-FlorianMultilingualNeural'}
VOICES_SHORT = {'A': 'de-DE-KatjaNeural', 'B': 'de-DE-ConradNeural'}
VOICE_AR = 'ar-SA-HamedNeural'
VOICE_SET = 'v2|' + VOICES_LONG['A'] + '|' + VOICES_LONG['B'] + '|' + VOICES_SHORT['A'] + '|' + VOICES_SHORT['B'] + '|' + VOICE_AR
def voice_for(l, v, t):
    if l == 'ar': return VOICE_AR
    return (VOICES_SHORT if len(t.split()) <= 2 else VOICES_LONG)[v]

def fnv(s):
    h = 2166136261
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i+1] << 8)
        h = (h * 16777619) & 0xFFFFFFFF
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    if h == 0: return '0'
    while h: h, r = divmod(h, 36); o = d[r] + o
    return o

def cleanDe(w): return re.sub(r'\(.*?\)', '', str(w or '')).replace('…', '').strip()
def cleanAr(a):
    src = str(a or '').split('|')[0]; alts = re.split(r'\s*[\/؛;]\s*', src)
    ar = lambda x: len(re.findall(r'[ء-ي]', re.sub(r'\(.*?\)', '', x).replace('ـ', '')))
    t = next((x for x in alts if ar(x) >= 2), alts[0] if alts else '')
    t = re.sub(r'\(.*?\)', ' ', t); t = re.sub(r'[()«»ـ…!?؟.,:"\'„“”]', ' ', t); t = re.sub(r'[A-Za-z][A-Za-z0-9\-]*', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    return t or src.strip() or str(a or '')

def load(fn):
    s = open(os.path.join(DATA, fn), encoding='utf-8').read(); res = {}
    for m in re.finditer(r'WOLF\.(\w+)=', s):
        res[m.group(1)] = json.JSONDecoder().raw_decode(s[m.end():])[0]
    if not res and 'WOLF_SCENES' not in s: raise SystemExit('cannot read ' + fn)
    return res

def collect(only):
    T = []  # (lang, voice, text)
    add = lambda l, v, t: t and T.append((l, v, t.strip()))
    st = load('stories.js')['stories']
    for s in st:
        for ln in s['lines']: add('de', ln.get('v') or ('B' if ln['sp'] in ('B', 'C') else 'A'), ln['de'])
        for q in s['q']: add('de', 'A', q['q'])
        for v in s.get('vocab', []): add('de', 'A', cleanDe(v[0]))
        for p in s.get('phrases', []): add('de', 'A', p['de']); add('ar', 'A', p['ar'])
    ph = load('phrases.js')['phrases']
    for p in ph['daily']: add('de', 'A', p['de']); add('ar', 'A', p['ar'])
    for p in ph['dialog']: add('de', 'A', p['de']); add('ar', 'A', p['ar']); add('de', 'B', p['cue'])
    iv = load('interview.js')['interview']
    for sec in iv['style']:
        for x in sec['items']: add('de', 'A', x['de'])
    for x in iv['story']['parts'] + iv['own'] + iv['bridge']: add('de', 'A', x['de'])
    for q in iv['questions']: add('de', 'B', q['de']); add('de', 'A', q['model']['de'])
    c = load('content.js')
    for p in c['packs']:
        for x in p['phrases']: add('de', 'A', x['de']); add('ar', 'A', x['ar'])
        for q in p['questions']: add('de', 'B', q['de'])
        add('de', 'A', p['model']['de'])
    for x in c['sim']:
        for s in x['steps']: add('de', 'B', s['other']); add('de', 'A', s['model'])
    for r in c['reading']:
        add('de', 'A', r['de']); [add('de', 'A', g[0]) for g in r['gloss']]; [add('de', 'A', q['q']) for q in r['q']]
    for w in c['writing']: add('de', 'A', w['model'])
    for p in c['partner']:
        for k in ('A', 'B'):
            for x in p[k]['say']: add('de', 'A', x['de'])
    for m in c['minute']: add('de', 'A', m['de'])
    for g in c['grammar']: add('de', 'A', g['right'])
    for l in c['sounds']['lessons']: [add('de', 'A', e) for e in l['ex']]
    for p in c['sounds']['pairs']: add('de', 'A', p[0]); add('de', 'A', p[1])
    for d in load('days.js')['days']: add('de', 'A', d['mission']); add('de', 'A', d['think']['de'])
    add('de', 'A', 'Hallo! Ich heiße Aymen und ich lerne jeden Tag Deutsch.'); add('de', 'A', 'Hallo! Ich lerne jeden Tag Deutsch.'); add('de', 'A', 'Guten Morgen, wie geht es Ihnen?'); add('ar', 'A', 'مرحباً، هذا هو الصوت العربي.'); add('de', 'B', 'Hallo! Ich lerne jeden Tag Deutsch.')
    global CORE_N
    CORE_N = len(T)
    if only != 'stories':
        W = load('words.js')['words']
        for L in ('pflege', 'alle'):
            for w in W[L]: add('de', 'A', cleanDe(w[0])); add('ar', 'A', cleanAr(w[2]))
    seen = set(); U = []; core = set()
    for i, t in enumerate(T):
        if t[2] and t not in seen:
            seen.add(t); U.append(t)
            if i < CORE_N: core.add(fnv(t[0] + '|' + t[1] + '|' + t[2]))
    global CORE_H
    CORE_H = core
    return U

CORE_N = 0
CORE_H = set()
def write_index(done):
    with open(os.path.join(OUT, 'index.js'), 'w', encoding='utf-8') as f:
        f.write('window.WOLF_AUDIO=' + json.dumps(done, separators=(',', ':')) + ';')
        f.write('window.WOLF_AUDIO_CORE=' + json.dumps(sorted(h for h in done if h in CORE_H), separators=(',', ':')) + ';')

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only', default='all'); ap.add_argument('--jobs', type=int, default=4); a = ap.parse_args()
    try: import edge_tts
    except ImportError: raise SystemExit('ثبّت أولاً:  pip install edge-tts')
    os.makedirs(OUT, exist_ok=True)
    items = collect(a.only); done = {}
    # ملفات الأصوات القديمة لا تُعتبر جاهزة: تُصنع من جديد بالأصوات الجديدة (تُكتب فوقها)
    mark = os.path.join(OUT, 'voices.txt'); prog = os.path.join(OUT, 'voices_progress.txt')
    same = os.path.exists(mark) and open(mark, encoding='utf-8').read().strip() == VOICE_SET
    if not same and os.path.exists(prog):
        lines = open(prog, encoding='utf-8').read().split('\n')
        newok = set(x for x in lines[1:] if x) if lines and lines[0] == VOICE_SET else None
    else: newok = None
    if not same and newok is None:
        newok = set(); open(prog, 'w', encoding='utf-8').write(VOICE_SET + '\n')
        print('أصوات جديدة: سيتم صنع كل الملفات من جديد (حوالي 3 ساعات). يمكنك الإيقاف والإكمال لاحقاً.')
    for l, v, t in items:
        h = fnv(l + '|' + v + '|' + t)
        if os.path.exists(os.path.join(OUT, h + '.mp3')) and os.path.getsize(os.path.join(OUT, h + '.mp3')) > 500 and (same or h in newok): done[h] = h + '.mp3'
    todo = [(l, v, t) for l, v, t in items if fnv(l + '|' + v + '|' + t) not in done]
    pf = None if same else open(prog, 'a', encoding='utf-8')
    print('المجموع:', len(items), '| جاهز:', len(done), '| الباقي:', len(todo)); t0 = time.time(); n = 0; fails = 0
    sem = asyncio.Semaphore(a.jobs)
    async def one(l, v, t):
        nonlocal n, fails
        h = fnv(l + '|' + v + '|' + t); p = os.path.join(OUT, h + '.mp3')
        async with sem:
            for k in range(3):
                try:
                    await edge_tts.Communicate(t, voice_for(l, v, t), rate='-5%' if l == 'de' else '+0%').save(p + '.tmp')
                    os.replace(p + '.tmp', p); done[h] = h + '.mp3'
                    if pf: pf.write(h + '\n'); pf.flush()
                    break
                except Exception as e:
                    await asyncio.sleep(2 + 3 * k)
            else: fails += 1
        n += 1
        if n % 200 == 0:
            write_index(done); r = (time.time() - t0) / n * (len(todo) - n)
            print(f'{n}/{len(todo)}  · الوقت المتبقي تقريباً {int(r//60)} دقيقة')
    B = 400
    for i in range(0, len(todo), B):
        await asyncio.gather(*[one(*x) for x in todo[i:i + B]])
    write_index(done)
    if pf: pf.close()
    if fails == 0 and len(done) == len(items) and a.only == 'all':
        open(os.path.join(OUT, 'voices.txt'), 'w', encoding='utf-8').write(VOICE_SET)
        if os.path.exists(prog): os.remove(prog)
    print('✅ انتهى. ملفات:', len(done), '| فشل:', fails, '(أعد التشغيل لإكمالها)')

if __name__ == '__main__':
    try: asyncio.run(main())
    except KeyboardInterrupt: print('\nتوقف. شغّله مرة أخرى ليكمل.')
