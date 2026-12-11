import { makeComp, layerSet } from './comp.js';
import { SHOTS, subPos } from './film.js';
import { subtitle, wrap } from './kit.js';
import { clamp, ss } from '/core/lib.js';

const q = new URLSearchParams(location.search);
const NOSUB = q.has('nosub');
const story = await (await fetch(new URL('../story.json', import.meta.url))).json();
await document.fonts.load('40px WenKai', '杜甫长安');
await document.fonts.load('40px MaShanZheng', '杜甫长安');
const comp = makeComp(document.getElementById('c'));
const A = layerSet(), B = layerSet();
const SH = story.shots, VO = story.vo, SUBS = story.subs, TR = 1.1;
const voById = Object.fromEntries(VO.map(v => [v.id, v]));
const ctx = s => ({
  d: s.t1 - s.t0,
  V: id => voById[id].t - s.t0,
  E: id => voById[id].t + voById[id].d - s.t0,
  dur: id => voById[id].d,
});
const CTX = SH.map(ctx);

function shotAt(t) { let i = SH.findIndex(s => t < s.t1); return i < 0 ? SH.length - 1 : i; }
function renderShot(L, i, t) { L.clear(); const s = SH[i]; return SHOTS[s.id](L, t - s.t0, CTX[i]) || {}; }

// ?seg=a:b 只渲染 a 到 b 秒（整秒），给慢机器分段渲染再拼接用（见 README"分段渲染"）
const SEG = (q.get('seg') || '').split(':').map(Number), S0 = SEG.length === 2 ? SEG[0] : 0;
window.DUR = SEG.length === 2 ? SEG[1] - SEG[0] : story.dur;
window.render = t => { t += S0;
  const i = shotAt(t), s = SH[i];
  let o, target = A;
  if (s.tr === 'bloom' && i > 0 && t - s.t0 < TR) {
    // ink-bloom transition: the previous shot (still running) in A, the new one grows inside a spreading drop in B
    const ob = renderShot(B, i, t); o = renderShot(A, i - 1, t);
    const u = (t - s.t0) / TR;
    o = { ...o, paperB: ob.paper, bleedB: ob.bleed, rimB: ob.rim, trans: [960, 560, 20 + 2400 * ss(u), 1] };
    target = B;
  } else o = renderShot(A, i, t);
  if (!NOSUB) for (const sb of SUBS) {
    if (t < sb.t0 || t > sb.t1) continue;
    const k = Math.min(clamp((t - sb.t0) / .3), clamp((sb.t1 - t) / .35));
    const si = SH.findIndex(x => x.id === sb.shot), pos = subPos(sb.shot, t - SH[si].t0, CTX[si]);
    // 放在画面下方的字幕：最后一行的基线不低于 985（留在标题安全区里）；换成两行时整体上移一行
    const y = pos[1] > 900 ? Math.min(pos[1], 985) - (wrap(sb.text, 17).length - 1) * 57 : pos[1];
    subtitle(target, sb.text, pos[0], y, k, { size: 40, quote: sb.quote });
  }
  comp(A, B, o);
};
// sound events for mix.py
const EV = [];
for (const v of VO) EV.push({ t: v.t, type: 'vo', id: v.id });
const S = Object.fromEntries(SH.map((s, i) => [s.id, { ...s, C: CTX[i] }]));
const at = (id, lt) => S[id].t0 + lt;
const V = (id, lid) => at(id, S[id].C.V(lid)), E = (id, lid) => at(id, S[id].C.E(lid));
const amb = (kind, t0, t1, gain = 1) => EV.push({ type: 'amb', kind, t0, t1, gain });
// 环境声
amb('wind', S.mount.t0, S.door.t0, .45);
amb('street', S.door.t0, S.title.t0, .5);
amb('street', S.scroll.t0, S.scroll.t1, .35);
amb('street', S.rich.t0, S.rich.t1, .7);
amb('street', S.market.t0, S.market.t1, .8);
amb('murmur', S.hall.t0 + .6, S.empty.t0 + 1.8, 1);
for (const id of ['lamp', 'poems', 'write', 'now', 'keep']) amb('night', S[id].t0, S[id].t1, .55);
amb('rain', S.sick.t0, S.rice.t1, .9);
amb('wind', S.snow.t0, S.gate.t1, 1.1);
amb('feast', S.lishan.t0 + 1, S.lishan.t1, .9);
amb('wind', S.many.t0, S.many.t1, .6);
amb('night', S.lane.t0, S.lane.t1, .5);
amb('wind', S.war.t0, S.war.t1, .6);
amb('wind', S.ret.t0, S.ret.t1, .5);
// 朱门：敲三下，不开
for (const k of [.9, 1.45, 2.0]) EV.push({ t: S.door.t0 + k, type: 'knock', gain: 1 });
EV.push({ t: S.title.t0 + 3.45, type: 'seal', gain: 1 });
// 考场：纸页、笔
for (let k = 0; k < 8; k++) EV.push({ t: S.exam.t0 + 1.2 + k * 1.7, type: 'brush', gain: .35 });
// 富儿门：门缝一开一合；傍晚的马蹄
const ph = S.rich.C.V('L34') + 2.8;
EV.push({ t: at('rich', S.rich.C.V('L34') + .25), type: 'creak', gain: .5 });
EV.push({ t: at('rich', S.rich.C.V('L34') + 1.7), type: 'knock', gain: .55 });
for (let k = 0; at('rich', ph + k * .45) < S.rich.t1 - .3; k++) EV.push({ t: at('rich', ph + .2 + k * .45), type: 'hoof', gain: k % 2 ? .45 : .6 });
// 集贤院：落笔
for (let k = 0; k < 10; k++) EV.push({ t: at('hall', S.hall.C.V('L38') + .4 + k * .7), type: 'brush', gain: .5 });
EV.push({ t: S.empty.t0 + 2.6, type: 'paper', gain: .7 });
// 秤：一封封信落下（与 film.js 的 LETTERS 一致）
{ const a = S.study.C.V('L49'), b = S.study.C.E('L50');
  for (const u of [.25, .45, .6, .78]) EV.push({ t: at('study', a + (b - a) * u), type: 'letter', gain: .8 }); }
// 钥匙与库房门
EV.push({ t: S.key.t0 + .25, type: 'creak', gain: .7 });
EV.push({ t: S.key.t0 + 2.8, type: 'keys', gain: .8 });
// 风雪路：脚步
{ const stop = S.snow.C.V('L70') - .3;
  for (let k = 0; k * .62 < stop; k++) EV.push({ t: S.snow.t0 + .2 + k * .62, type: 'snowstep', gain: .5 }); }
for (let k = 0; k * .58 < S.lishan.t1 - S.lishan.t0 - .5; k++) EV.push({ t: S.lishan.t0 + .3 + k * .58, type: 'snowstep', gain: .35 });
// 柴门：推开，之后整条总线静音
const gp = at('gate', S.gate.C.E('L75') + .7);
for (let k = 0; S.gate.t0 + .2 + k * .55 < gp - .4; k++) EV.push({ t: S.gate.t0 + .2 + k * .55, type: 'snowstep', gain: .45 });
EV.push({ t: gp, type: 'gate', gain: .9 });
EV.push({ type: 'silence', t0: gp + 1, t1: S.gate.t1 });
// 众人：脚步由少到多
for (let k = 0; k < 40; k++) { const u = k / 40; EV.push({ t: S.many.t0 + 2 + (S.many.t1 - S.many.t0 - 3) * Math.sqrt(u), type: 'snowstep', gain: .2 + .2 * u }); }
// 里巷：邻居开门
for (let i = 0; i < 4; i++) EV.push({ t: at('lane', S.lane.C.V('L93') + .2 + i * .7), type: 'creak', gain: .3 });
// 今天：一条消息
EV.push({ t: at('msg', S.msg.C.V('L104') + S.msg.C.dur('L104') * .7), type: 'ding', gain: .5 });
// 回到山前：脚步、"少陵"印
for (let k = 0; k * .7 < S.ret.t1 - S.ret.t0 - 2; k++) EV.push({ t: S.ret.t0 + .5 + k * .7, type: 'snowstep', gain: .3 });
EV.push({ t: E('ret', 'L109') + 2.45, type: 'seal', gain: 1 });
window.EV = EV;
window.TEXTS = () => [];
window.READY = true;
