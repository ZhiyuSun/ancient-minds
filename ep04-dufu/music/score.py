"""杜甫在长安 原创配乐：古琴（物理模型）+ 箫（低通长笛采样加气声）、框鼓、大鼓、定音鼓、小锣。
同一组五声音（A C D E G）：开场旋律落在 G（徵调，明亮），长安段落和结尾落在 A（羽调，清冷）——同一个旋律，换了心境。
所有时间点取自 story.json（T0 镜头开始、T1 镜头结束、V 旁白开始），不写死全片秒数。
Run: $LIB/.venv/bin/python music/score.py  → music/score.wav (48 kHz stereo)"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, lp, hp, noise, bp
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
st = json.load(open(f'{D}/story.json')); DUR = st['dur']
SH = {s['id']: s for s in st['shots']}; VO = {v['id']: v for v in st['vo']}
N = int((DUR + 4) * SR); out = np.zeros((N, 2), np.float32)
rng = np.random.default_rng(7)

def put(y, t, g=1., pan=0.):
    if y is None or t < 0: return
    a = int(t * SR); b = min(N, a + len(y))
    if b <= a: return
    y = y[:b - a] * g
    out[a:b, 0] += y * np.sqrt(.5 * (1 - pan)); out[a:b, 1] += y * np.sqrt(.5 * (1 + pan))

SC = ['A2', 'C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5']
# 级数：0 A2 1 C3 2 D3 3 E3 4 G3 5 A3 6 C4 7 D4 8 E4 9 G4 10 A4 11 C5 12 D5 13 E5 14 G5 15 A5
def qin(deg, t, g=1., harm=False, vel=.7, pan=-.15, **kw):
    put(P.pluck('guqin', SC[deg], vel=vel, harmonic=harm, **kw), t, g, pan)
def xiao(pitch, t, d, g=1., pan=.2):
    y = S.note('flute', pitch, d, vel=.55, attack=.25, release=.9)
    y = lp(y, 2600) + lp(hp(noise(len(y) / SR), 1500), 5000) * .012 * np.minimum(1, np.arange(len(y)) / (SR * .3))
    put(y.astype(np.float32), t, g * .9, pan)
def drum(kind, t, g=1., pan=0.): put(S.hit('frame_drum', kind, vel=.7), t, g, pan)
def thud(t, g=.6): put(S.hit('frame_drum', 'large_muted', vel=.75), t, g, 0)     # 一扇门关上
def gong(t, g=1.): put(S.hit('gong2', 'small', vel=.6), t, g, .1)
T0 = lambda k: SH[k]['t0']; T1 = lambda k: SH[k]['t1']; V = lambda k: VO[k]['t']; E = lambda k: VO[k]['t'] + VO[k]['d']

# 主题（望岳）：上行，落在 G（徵）
THEME = [(0, 4), (1.0, 6), (1.6, 7), (2.6, 9), (3.4, 10), (4.6, 9)]
def theme(t0, shift=0, g=.85, last=None):
    for dt, dg in THEME[:-1]: qin(dg + shift, t0 + dt, g, vel=.6)
    qin(last if last is not None else THEME[-1][1] + shift, t0 + THEME[-1][0], g, vel=.6)

# ---------- 1 望岳：主题两遍，第二遍在"会当凌绝顶"处升一个泛音 ----------
theme(T0('mount') + 1.5)
theme(T0('mount') + 9.5, g=.75)
qin(14, V('L03') + .2, .9, harm=True); qin(9, V('L03') + 3.4, .7, harm=True)
for k, dg in enumerate([9, 7, 6, 4]): qin(dg, V('L05') + k * 1.2, .6, vel=.5)

# ---------- 2 朱门：三下敲门（音效在 mix.py），之后什么都没有，只有一个低音 ----------
qin(0, T0('door') + 3.2, .7, vel=.6, pan=-.3)
put(P.strum('guqin', ['A2', 'E3', 'A3', 'E4'], 6, vel=.55, spread=.09), T0('title') + .3, .85)
qin(15, T0('title') + 3.4, .7, harm=True)

# ---------- 3 长安：低回的慢脉动（约 56 BPM），每一扇门关上落一个闷鼓 ----------
beat = 60 / 56
mel = [8, 7, 5, 7, 8, 5, 4, 3, 5, 7, 8, 10, 8, 7, 5, 5]
def pulse(a, b, lvl=.6, melody=True, ph=0):
    t = a; i = ph
    while t < b - .5:
        if i % 2 == 0: qin(0 if (i // 8) % 2 == 0 else 3, t, .5 * lvl + .2, vel=.5, pan=-.35)
        if melody and i % 2 == 1: qin(mel[i % 16], t, .45 * lvl + .15, vel=.45 + .15 * lvl)
        t += beat; i += 1
pulse(T0('scroll') + 1, T1('scroll'), .55)
pulse(T0('exam') + .5, V('L16') - .5, .55, ph=3)
thud(V('L16') - .2, .8)                                   # 野无遗贤：第一扇门关上
for p, dt, d in [('E4', 1.0, 3.5), ('D4', 4.5, 4)]: xiao(p, T0('wing') + dt, d, .7)
qin(12, V('L20') - .1, .7, harm=True); qin(7, V('L20') + 1.4, .6, vel=.4); qin(3, V('L20') + 3, .6, vel=.4)
pulse(T0('attrib') + 1, T1('attrib'), .4, melody=False)
for dt, dg in [(0, 10), (2.2, 9), (4.6, 8)]: qin(dg, V('L25') + dt, .55, harm=True)
pulse(T0('lamp') + 1, T1('lamp'), .45, ph=5)
pulse(T0('rich') + .5, T1('rich'), .55, ph=1)
thud(V('L34') + 1.9, .7)                                   # 富儿门：门缝合上

# ---------- 4 集贤院：脉动加快，扫弦，箫在高音区——全片唯一明亮的一段 ----------
b2 = 60 / 72; t = T0('hall') + .6; i = 0
while t < T1('hall') - .3:
    lvl = .5 + .5 * min(1, (t - T0('hall')) / (T1('hall') - T0('hall')))
    if i % 2 == 0: qin(4 if (i // 8) % 2 == 0 else 2, t, .45 * lvl + .2, vel=.55, pan=-.35)
    qin([9, 10, 12, 10, 9, 7, 9, 10][i % 8], t + (b2 / 2 if i % 2 else 0), .4 * lvl + .15, vel=.5 + .2 * lvl)
    if i % 4 == 2: drum('small', t, .3 * lvl, .1)
    t += b2; i += 1
for p, dt, d in [('G4', 2, 3), ('A4', 5.5, 3), ('C5', 9, 4), ('D5', V('L40') - T0('hall'), 5)]: xiao(p, T0('hall') + dt, d, .8, .25)
put(P.strum('guqin', ['G3', 'D4', 'G4', 'A4', 'D5'], 6, vel=.7, spread=.07), V('L40') + .2, .9)
# 空案：所有声部在一拍之内抽走，只剩一个余音
qin(14, T0('empty') + .15, .8, harm=True)
for dt, dg in [(6, 5), (12, 3), (19, 0)]: qin(dg, T0('empty') + dt, .5, vel=.4)
thud(V('L44') + 1.4, .6)

# ---------- 5 秤 / 写诗：克制的脉动；写诗时旋律回来一点 ----------
pulse(T0('study') + 1, T1('study'), .35, melody=False)
pulse(T0('poems') + .5, T1('poems'), .5, ph=2)
for k, dg in enumerate([10, 12, 13]): qin(dg, V('L54') + k * 1.1, .6, harm=True)

# ---------- 6 卖药、卧病、太仓：极稀的琴音，雨声为主 ----------
for dt, dg in [(1, 5), (5, 4), (9, 3)]: qin(dg, T0('market') + dt, .5, vel=.45)
for dt, dg in [(1.5, 3), (7, 2), (14, 1), (20, 0)]: qin(dg, T0('sick') + dt, .5, vel=.4)
for dt, dg in [(2, 5), (9, 3), (15, 2)]: qin(dg, T0('rice') + dt, .45, vel=.4)

# ---------- 7 钥匙：门开一声低鼓，之后两个低音 ----------
put(S.hit('timpani', 0, vel=.5), T0('key') + .2, .6)
for dt, dg in [(5, 3), (12, 1), (20, 0)]: qin(dg, T0('key') + dt, .5, vel=.4)
thud(V('L67') + 2.0, .7)                                   # 十年换来一把钥匙

# ---------- 8 风雪路、骊山：低鼓，风声大（mix.py）；宫里的宴乐用远处的扫弦（明亮但很远） ----------
put(S.hit('gran_cassa', 'roll', vel=.5), T0('snow') + .2, .5)
for k in range(4): put(S.hit('timpani', 0, vel=.45), T0('snow') + 2 + k * 3.8, .45)
for k in range(8):   # 远处的宴乐：G 宫的明亮和弦，压得很低、很远
    y = P.strum('guqin', ['G3', 'B3' if False else 'D4', 'G4', 'A4'], 4, vel=.45, spread=.05)
    put(lp(y, 1500) * .35, T0('lishan') + 1.5 + k * 2.1, .8, .5)
xiao('E4', V('L74') + .5, 6, .55)

# ---------- 9 柴门：推门之后整条总线静音（mix.py 的 silence 事件）；墨晕开时一支很低的箫 ----------
xiao('A3', T0('grief') + .8, 8, .65); xiao('G3', T0('grief') + 9.5, 8, .6)

# ---------- 10 灯下 → 默思失业徒：箫的旋律第一次有琴的和声应答，人越多声部越多 ----------
for dt, dg in [(2, 5), (9, 7)]: qin(dg, T0('write') + dt, .5, vel=.45)
m0 = T0('many')
for p, dt, d in [('A4', .8, 3.2), ('G4', 4.2, 2.4), ('E4', 6.8, 4.2), ('D4', 11.5, 3), ('E4', 14.8, 5)]: xiao(p, m0 + dt, d, .8)
for k in range(int((T1('many') - m0) / 1.6)):
    lay = min(3, 1 + k // 4)
    for j in range(lay): qin([5, 8, 10, 12][j] if k % 2 == 0 else [3, 7, 9, 13][j], m0 + 1.2 + k * 1.6 + j * .09, .45 + .1 * j, harm=(j == 3), vel=.45, pan=-.3 + .2 * j)

# ---------- 11 里巷：灯一盏盏亮，每盏一个泛音 ----------
q = V('L91')
qin(10, T0('lane') + .6, .6, harm=True)
for k, dt in enumerate([1, 1.8, 1.4, 2.2]): qin([12, 13, 10, 15][k], q + dt + k * .4, .6, harm=True)
pulse(V('L93'), T1('lane'), .35, melody=False)

# ---------- 12 烽烟：远处的定音鼓 ----------
for k in range(5): put(S.hit('timpani', 0, vel=.4), T0('war') + 1 + k * 3.2, .4)
for dt, dg in [(14, 5), (19, 7), (23, 8)]: qin(dg, T0('war') + dt, .5, vel=.45)

# ---------- 13 今天：回到稳定的慢脉动，克制 ----------
pulse(T0('now') + .5, T1('msg'), .45, ph=4)
for k, dg in enumerate([10, 12, 13]): qin(dg, V('L105') + k * .9, .6, harm=True)

# ---------- 14 回到山前：开场的主题再出现，但最后落在 A（羽调），一个泛音收住 ----------
theme(T0('ret') + 1.5, g=.75, last=10)
theme(T0('ret') + 9.5, g=.7, last=5)
end = E('L109')
qin(15, end + 1.0, 1, harm=True); qin(10, end + 3.6, .6, harm=True)

y = S.room(out, size=.7, mix=.28)
y = y[:N] if len(y) >= N else np.pad(y, ((0, N - len(y)), (0, 0)))
pk = np.abs(y).max(); y = y * (.8 / pk)
sf.write(f'{D}/music/score.wav', y.astype(np.float32), SR)
print('score.wav', round(len(y) / SR, 1), 's')
