"""没有配音时，按第三期的实测语速估算每句时长，写 voices/dur.json（只在写画面、还没配音时用；配音后会被覆盖）。
python3 tools/estimate_dur.py"""
import json, os, re
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(os.path.dirname(HERE), 'ep03-huangzhou')
PUN = '，。：；？！、“”《》（）—·'
feat = lambda t: (len(re.sub(f'[{PUN}]', '', t)), len(re.findall(f'[{PUN}]', t)))

# 第三期：按"是否原文"分两组，拟合 秒 = a·字数 + b·标点数
ref_l = json.load(open(f'{REF}/lines.json')); ref_d = json.load(open(f'{REF}/voices/dur.json'))
fit = {}
for q in (0, 1):
    xs = [(feat(l['text']), ref_d[l['id']]) for l in ref_l if l.get('quote', 0) == q]
    n = sum(c for (c, p), d in xs); p = sum(p for (c, p), d in xs); d = sum(d for _, d in xs)
    a = d / (n + .9 * p); fit[q] = (a, .9 * a)
    print('quote' if q else 'plain', 'sec/char', round(a, 3))
dur = {}
for l in json.load(open(f'{HERE}/lines.json')):
    c, p = feat(l['text']); a, b = fit[l.get('quote', 0)]
    dur[l['id']] = round(a * c + b * p + .15, 3)
os.makedirs(f'{HERE}/voices', exist_ok=True)
json.dump(dur, open(f'{HERE}/voices/dur.json', 'w'), indent=1)
print(len(dur), 'lines, total', round(sum(dur.values()), 1), 's (estimated)')
