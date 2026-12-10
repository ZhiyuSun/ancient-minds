"""Build story.json (the single timeline) from the voice durations: shots, voice start times, subtitle chunks.
python3 tools/timeline.py"""
import json, re, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dur = json.load(open(f'{HERE}/voices/dur.json'))
lines = {l['id']: l for l in json.load(open(f'{HERE}/lines.json'))}
words = {}
try: words = json.load(open(f'{HERE}/voices/words.json'))
except Exception: pass

L = lambda a, b: [f'L{i:02d}' for i in range(a, b + 1)]   # L100 and up get three digits
# shot id, line ids, head (s before first line), tail (s after last), gap between lines, [fixed length if no voice], transition into this shot
SHOTS = [
    ('mount',  L(1, 5),     2.4, 1.0, .6, None, 'open'),
    ('door',   [],          0, 0, 0, 4.6, 'hard'),
    ('title',  [],          0, 0, 0, 5.2, 'cut'),
    ('scroll', L(6, 11),    1.2, 1.2, .6, None, 'bloom'),
    ('exam',   L(12, 17),   2.6, 2.0, .6, None, 'bloom'),
    ('wing',   L(18, 21),   .8, 1.4, .6, None, 'cut'),
    ('attrib', L(22, 25),   .8, 1.6, .7, None, 'bloom'),
    ('lamp',   L(26, 32),   1.0, 1.2, .6, None, 'bloom'),
    ('rich',   L(33, 35),   2.6, 1.6, .7, None, 'bloom'),
    ('hall',   L(36, 41),   2.6, 1.2, .6, None, 'bloom'),
    ('empty',  L(42, 47),   2.4, 1.4, .7, None, 'cut'),
    ('study',  L(48, 51),   .8, 1.4, .6, None, 'bloom'),
    ('poems',  L(52, 54),   .8, 1.6, .6, None, 'bloom'),
    ('market', L(55, 56),   1.0, 1.0, .6, None, 'bloom'),
    ('sick',   L(57, 60),   1.0, 1.6, .7, None, 'bloom'),
    ('rice',   L(61, 62),   1.0, 2.2, .6, None, 'bloom'),
    ('key',    L(63, 67),   2.6, 2.4, .6, None, 'bloom'),
    ('snow',   L(68, 71),   1.6, 1.2, .7, None, 'bloom'),
    ('lishan', L(72, 74),   1.0, 3.6, .7, None, 'cut'),
    ('gate',   L(75, 75),   3.0, 5.0, .6, None, 'cut'),
    ('grief',  L(76, 79),   1.4, 1.8, .9, None, 'cut'),
    ('write',  L(80, 84),   2.6, 1.0, .6, None, 'bloom'),
    ('many',   L(85, 88),   1.0, 2.4, .7, None, 'cut'),
    ('lane',   L(89, 95),   1.0, 1.4, .6, None, 'bloom'),
    ('war',    L(96, 99),   1.0, 2.0, .7, None, 'bloom'),
    ('now',    L(100, 100), 2.6, 1.0, .6, None, 'bloom'),
    ('two',    L(101, 101), .8, 1.6, .6, None, 'cut'),
    ('keep',   L(102, 103), .8, 1.4, .6, None, 'cut'),
    ('msg',    L(104, 106), .8, 1.8, .7, None, 'cut'),
    ('ret',    L(107, 109), 2.4, 7.0, .8, None, 'bloom'),
]
PUN = '，。：；？！、“”《》（）——·'

def chunks(text):
    """split a line into subtitle chunks at sentence ends / long commas, ≤ ~22 chars per chunk"""
    parts = re.split(r'(?<=[。？！；])|(?<=——)', text)
    out = []
    for p in parts:
        p = p.strip()
        if not p: continue
        while len(p) > 24:
            cut = [m.end() for m in re.finditer('[，；、：]', p) if 6 <= m.end() <= 24]
            k = cut[-1] if cut else 22
            out.append(p[:k]); p = p[k:].strip()
        if p: out.append(p)
    merged = []
    for c in out:
        n = len(re.sub(f'[{PUN}]', '', c))
        if merged and n < 7 and len(merged[-1]) + len(c) <= 26: merged[-1] += c
        else: merged.append(c)
    return merged

def clean(c):   # what is shown: drop trailing commas / dashes, keep ？！
    c = c.strip()
    c = re.sub('[，、：；——]+$', '', c)
    c = re.sub('。$', '', c)
    return c

t = 0.0
shots, vo, subs = [], [], []
for sid, ids, head, tail, gap, fixed, tr in SHOTS:
    t0 = t
    if not ids:
        t += fixed
    else:
        t += head
        for i, lid in enumerate(ids):
            d = dur[lid]; ln = lines[lid]
            vo.append({'id': lid, 't': round(t, 3), 'd': d, 'shot': sid, 'quote': ln.get('quote', 0)})
            cs = chunks(ln['text'])
            n = [max(1, len(re.sub(f'[{PUN}]', '', c))) for c in cs]
            tot = sum(n); acc = 0
            for c, k in zip(cs, n):
                a = t + d * acc / tot; acc += k; b = t + d * acc / tot
                subs.append({'t0': round(a - .1, 3), 't1': round(b + .25, 3), 'text': clean(c), 'id': lid, 'shot': sid, 'quote': ln.get('quote', 0)})
            t += d + (gap if i < len(ids) - 1 else 0)
        t += tail
    shots.append({'id': sid, 't0': round(t0, 3), 't1': round(t, 3), 'tr': tr})
# subtitles: hold ≥ max(1.8 s, …) but never overlap the next one
for i, s in enumerate(subs):
    nxt = subs[i + 1]['t0'] - .05 if i + 1 < len(subs) else s['t1'] + 2
    s['t1'] = round(min(max(s['t1'], s['t0'] + 1.8), nxt), 3)
story = {'dur': round(t, 3), 'shots': shots, 'vo': vo, 'subs': subs}
json.dump(story, open(f'{HERE}/story.json', 'w'), ensure_ascii=False, indent=1)
print('dur', round(t, 1))
for s in shots: print(f"{s['id']:10s} {s['t0']:7.2f} {s['t1']:7.2f} {s['t1']-s['t0']:6.2f}")
print('subs', len(subs), 'longest', max(len(s['text']) for s in subs))
