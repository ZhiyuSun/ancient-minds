// 杜甫在长安 —— 30 个镜头。每个镜头 (A, t 镜头内时间, C) → 合成参数。C.V(id) = 该句在本镜头内的开始，C.E(id) = 结束，C.d = 镜头长度。
// 时间一律取自 story.json（C.V / C.E / C.d），不写死全片秒数。
// 全片唯一的朱红：富贵人家的朱门（door / rich / lishan 三处）；字幕行首小方块和"少陵"印是系列规则。
import * as K from './kit.js';
const { mk, draw, mass, blot, hero, POSE, seated, columns, rain, grove, path, hut, goose,
  cached, blit, setCam, paperOf, mtnInto, cun, pine, ripple, seal, VERM, clamp, lerp, mulberry, vnoise, ss, eio, eo, ei } = K;

const T12 = t => Math.floor(t * 12) / 12;          // 人物按每秒 12 帧动
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const nos = p => ({ ...p, sheath: null, sword: null });
// 杜甫：书生帽（cap），无杖
const DU = {
  walk1: { ...nos(POSE.walk1), hat: 'cap' }, walk2: { ...nos(POSE.walk2), hat: 'cap' },
  stand: { ...nos(POSE.stand), hat: 'cap' }, back: { ...nos(POSE.back), hat: 'cap' },
  front: { ...nos(POSE.front), hat: 'cap' }, bow: { ...nos(POSE.bow), hat: 'cap' },
};
const FOLK = h => [{ ...nos(POSE.walk1), hat: h }, { ...nos(POSE.walk2), hat: h }];
const du = (L, t, x, y, s, o = {}) => K.walker(L, t, x, y, s, { poses: [DU.walk1, DU.walk2], rate: 1.1, seed: 2, ...o });
const RED = a => `rgba(${VERM.join(',')},${a})`;

// ---------------------------------------------------------------- 共用零件
// 朱门：两扇红门板（颜色层）+ 门框、门钉、铺首（墨）。open 0..1 两扇向内开出一道缝。
function redDoor(L, x, y, w, h, o = {}) {
  const open = o.open || 0, am = o.am ?? 1, gap = open * w * .18, half = w / 2;
  const c = L.col; c.save(); c.globalAlpha = .82 * am; c.fillStyle = RED(1);
  for (const [x0, x1] of [[x - half, x - gap / 2], [x + gap / 2, x + half]]) {
    c.beginPath(); c.moveTo(x0 + 2, y - h); c.lineTo(x1 - 2, y - h + 1); c.lineTo(x1 - 1, y); c.lineTo(x0 + 1, y - 1); c.closePath(); c.fill();
  }
  c.restore();
  if (gap > 1) mass(L.wet, [[x - gap / 2, y - h], [x + gap / 2, y - h], [x + gap / 2, y], [x - gap / 2, y]], .72 * am, 1, 5);
  const s = w / 500;
  draw(L, mk([[x - half - 14 * s, y - h - 10 * s], [x + half + 14 * s, y - h - 14 * s]], { w: 26 * s, tone: .9, dry: .35, wet: .5, prof: 'even', seed: 601 }), 1, am);
  for (const sx of [-1, 1]) draw(L, mk([[x + sx * (half + 10 * s), y - h], [x + sx * (half + 12 * s), y]], { w: 20 * s, tone: .85, dry: .4, wet: .5, prof: 'even', seed: 602 + sx }), 1, am);
  draw(L, mk([[x - gap / 2, y - h], [x - gap / 2, y]], { w: 4 * s, tone: .8, dry: .5, prof: 'even', seed: 604 }), 1, am);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) {
    const px = x + sx * (gap / 2 + (k + .7) * half / 4.6), py = y - h + (r + .8) * h / 6;
    blot(L.dry, px, py, 6 * s, .8 * am, 0, 1, r * 10 + k + (sx > 0 ? 50 : 0));
  }
  for (const sx of [-1, 1]) { const px = x + sx * (gap / 2 + half * .35), py = y - h * .48; L.dry.save(); L.dry.globalAlpha = .85 * am; L.dry.strokeStyle = '#000'; L.dry.lineWidth = 5 * s; L.dry.beginPath(); L.dry.arc(px, py + 22 * s, 20 * s, 0, 7); L.dry.stroke(); L.dry.restore(); blot(L.wet, px, py, 14 * s, .8 * am, 0, 1, 70); }
}
// 墙：一段淡墨横墙，顶上一道深墨瓦线
function wall(L, x0, x1, top, bot, seed = 1, tone = .16) {
  mass(L.wet, [[x0, top], [x1, top + 4], [x1, bot], [x0, bot]], tone, 3, seed, [0, top, 0, bot, 1.1, .7]);
  draw(L, mk([[x0 - 10, top - 6], [lerp(x0, x1, .5), top - 12], [x1 + 10, top - 4]], { w: 22, tone: .88, darkDir: [0, -1], side: .7, brWet: true, body: .4, dry: .4, wet: .6, prof: 'even', seed: seed + 1 }));
}
// 殿宇：飞檐屋顶 + 墙 + 台基
function building(L, x, y, w, s, seed = 9, o = {}) {
  const h = (o.h || 120) * s, rh = (o.rh || 90) * s;
  mass(L.wet, [[x - w / 2 - 40 * s, y - h], [x, y - h - rh], [x + w / 2 + 40 * s, y - h], [x + w / 2 + 70 * s, y - h - 18 * s], [x + w / 2 + 30 * s, y - h + 26 * s], [x - w / 2 - 30 * s, y - h + 26 * s], [x - w / 2 - 70 * s, y - h - 18 * s]], o.roof ?? .6, 3 * s, seed, [0, y - h - rh, 0, y - h + 26 * s, 1.2, .8]);
  draw(L, mk([[x - w / 2 - 74 * s, y - h - 20 * s], [x - w / 2, y - h + 8 * s], [x + w / 2, y - h + 8 * s], [x + w / 2 + 74 * s, y - h - 20 * s]], { w: 8 * s, tone: .92, dry: .35, wet: .4, prof: 'brush', seed: seed + 1 }));
  mass(L.wet, [[x - w / 2, y - h + 24 * s], [x + w / 2, y - h + 24 * s], [x + w / 2, y], [x - w / 2, y]], o.wall ?? .12, 2 * s, seed + 2);
  const n = o.cols ?? 4;
  for (let i = 0; i <= n; i++) draw(L, mk([[x - w / 2 + i * w / n, y - h + 26 * s], [x - w / 2 + i * w / n, y]], { w: 6 * s, tone: .7, dry: .45, prof: 'even', seed: seed + 10 + i }));
  draw(L, mk([[x - w / 2 - 30 * s, y + 4 * s], [x + w / 2 + 30 * s, y + 4 * s]], { w: 10 * s, tone: .6, dry: .55, prof: 'tip', seed: seed + 30 }));
}
// 雪：屏幕坐标的细点，随风斜飘
function snow(A, t, k = 1, o = {}) {
  if (k <= .01) return;
  const n = Math.round((o.n || 260) * k), wind = o.wind ?? .35, c = A.cd;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000';
  for (let i = 0; i < n; i++) {
    const h1 = vnoise(i * 7.31 + 1.3) * 3.1 % 1, h2 = vnoise(i * 3.17 + 9.1) * 2.7 % 1, h3 = vnoise(i * 5.9 + 4.4);
    const sp = (o.spd || 120) * (.6 + .8 * h3), y = ((h2 * 1240 + t * sp) % 1240) - 80;
    const x = (((h1 * 2400 + y * wind + Math.sin(t * 1.3 + i) * 14 - t * sp * wind) % 2400) + 2400) % 2400 - 240;
    c.globalAlpha = (o.am ?? .38) * (.4 + .6 * h3); c.beginPath(); c.arc(x, y, 1.2 + 2.2 * h3, 0, 7); c.fill();
  }
  c.restore();
}
// 柔和的一团淡墨晕染（径向渐变，边缘略深，像水墨在宣纸上化开）
function softWash(c, x, y, r, a) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.45, `rgba(0,0,0,${a * .75})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
}
// 夜：四周压暗；hole 处留一团灯光（把墨"擦掉"）
function night(A, k, hole) {
  const c = A.cw; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = `rgba(0,0,0,${k})`; c.fillRect(0, 0, 1920, 1080);
  if (hole) for (const cc of [A.cw, A.cd]) {
    cc.save(); cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'destination-out';
    const g = cc.createRadialGradient(hole[0], hole[1], 4, hole[0], hole[1], hole[2]); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    cc.fillStyle = g; cc.fillRect(hole[0] - hole[2], hole[1] - hole[2], hole[2] * 2, hole[2] * 2); cc.restore();
  }
  c.restore();
}
function lampFlame(L, x, y, t, s = 1) {
  const fl = Math.sin(t * 7) * 1.5 * s;
  draw(L, mk([[x, y], [x - 2 * s + fl, y - 22 * s], [x, y - 44 * s]], { w: 9 * s, tone: .3, wet: .9, dry: .1, prof: 'tip', seed: 133 }));
  draw(L, mk([[x - 22 * s, y + 18 * s], [x + 22 * s, y + 18 * s]], { w: 6 * s, tone: .9, dry: .3, prof: 'even', seed: 134 }));
  draw(L, mk([[x, y + 18 * s], [x, y + 70 * s]], { w: 4 * s, tone: .85, dry: .3, prof: 'even', seed: 135 }));
}
// 书案（ep03 的 desk 同一种画法）
function deskLayer(key = 'desk') {
  return cached(key, 1920, 1080, L => {
    draw(L, mk([[800, 760], [1150, 754], [1520, 762]], { w: 22, tone: .9, darkDir: [0, 1], side: .6, brWet: true, body: .5, dry: .35, wet: .6, prof: 'even', seed: 320 }));
    for (const x of [840, 1480]) draw(L, mk([[x, 770], [x - 6, 980]], { w: 12, tone: .8, dry: .45, prof: 'even', seed: 321 + x }));
    mass(L.wet, [[900, 744], [1260, 744], [1270, 752], [890, 752]], .1, 1, 323);
    draw(L, mk([[1340, 742], [1358, 700]], { w: 3, tone: .9, dry: .3, prof: 'tip', seed: 324 }));
    blot(L.wet, 1390, 742, 14, .6, 0, .4, 9);
  });
}
// 一个站着的小人（人群用），front/back，帽子随身份
function person(L, x, y, s, seed, o = {}) {
  const P = { ...nos(o.back ? POSE.back : (o.bow ? POSE.bow : POSE.front)), hat: o.hat ?? 'cap' };
  hero(L, P, { x, y, s, dir: o.dir ?? 1, seed, am: o.am ?? 1, t: o.t ?? 0 });
  if (o.spear) draw(L, mk([[x + 9 * s, y - 120 * s], [x + 9 * s, y]], { w: 1.6 * s, tone: .9, dry: .3, prof: 'even', seed: seed + 5 }), 1, o.am ?? 1);
  if (o.bundle) blot(L.wet, x - 7 * s * (o.dir ?? 1), y - 66 * s, 9 * s, .55 * (o.am ?? 1), 0, .8, seed + 6);
}
// 马：写意几笔，腿随步态摆动；上面坐一个人
function horse(L, x, y, s, t, dir = 1, seed = 40) {
  const T = p => [x + p[0] * s * dir, y + p[1] * s], g = t * 7;
  mass(L.wet, [[-46, -72], [-10, -84], [30, -80], [48, -66], [40, -50], [-40, -48], [-54, -58]].map(T), .5, 2 * s, seed);
  draw(L, mk([[-50, -64], [0, -82], [46, -66]].map(T), { w: 12 * s, tone: .9, darkDir: [0, -1], side: .7, brWet: true, body: .3, dry: .35, wet: .7, prof: 'press', seed }));
  draw(L, mk([[40, -72], [58, -100], [72, -108], [80, -96]].map(T), { w: 11 * s, tone: .85, dry: .35, wet: .5, prof: 'press', seed: seed + 1 }));
  draw(L, mk([[54, -100], [62, -112]].map(T), { w: 4 * s, tone: .95, dry: .3, prof: 'tip', seed: seed + 2 }));
  draw(L, mk([[-52, -64], [-70, -50], [-74, -30]].map(T), { w: 6 * s, tone: .7, dry: .6, prof: 'tip', seed: seed + 3 }));
  [[-34, 0], [-24, 1.6], [26, 3.1], [36, 4.7]].forEach(([lx, ph], i) => {
    const sw = Math.sin(g + ph) * 14;
    draw(L, mk([[lx, -52], [lx + sw * .5, -28], [lx + sw, -2]].map(T), { w: 5 * s, tone: .85, dry: .4, prof: 'tip', seed: seed + 10 + i }));
  });
  seated(L, x - 6 * s * dir, y - 74 * s, .9 * s, { dir, hat: 'cap', tone: .9 });
}
const SKY = (L, a, H = 1080, W = 1920) => mass(L.wet, [[-20, -20], [W + 20, -20], [W + 20, H * .55], [-20, H * .62]], a, 0, 1, [0, 0, 0, H * .6, 1.3, .1]);

// ---------------------------------------------------------------- 1 / 30 望岳（首尾同一构图）
const MP = [[120, 1080], [380, 1000], [640, 940], [860, 900], [1040, 872]];
function mPath(u) { const f = clamp(u) * (MP.length - 1), k = Math.min(MP.length - 2, Math.floor(f)), r = f - k; return [lerp(MP[k][0], MP[k + 1][0], r), lerp(MP[k][1], MP[k + 1][1], r)]; }
function taishan() {
  return cached('taishan', 1920, 1080, L => {
    const pk = [[1180, 500, 340], [820, 380, 260], [1560, 360, 250], [420, 260, 220], [1860, 250, 200]];
    mtnInto(L, { peaks: [[200, 380, 200], [700, 330, 240], [1500, 300, 260]], base: 700, depth: 260, tone: .09, rim: .4, rimW: 22, mist: .95, seed: 15 });
    mtnInto(L, { peaks: pk, base: 840, depth: 600, tone: .26, rim: .85, rimW: 22, mist: .55, seed: 11 });
    cun(L, { x0: 700, x1: 1700, ridge: K.ridgeFn(pk, 840, 11, 24), tone: .3, cun: 1.1, moss: 1, seed: 11 });
    for (const [x, y, s] of [[980, 820, .9], [1320, 760, .7], [640, 860, .8]]) pine(L, x, y, s, x, 0, 0, 1);
    mass(L.wet, [[-20, 980], [600, 930], [1100, 900], [1940, 960], [1940, 1100], [-20, 1100]], .08, 6, 17, [0, 900, 0, 1080, .4, 1.1]);
    const pts = []; for (let i = 0; i <= 16; i++) pts.push(mPath(i / 16));
    path(L, pts, 26, .12, 19);
  });
}
// 回到山前时路上的众人（缓存，一次画好）
function roadCrowd() {
  return cached('roadCrowd', 1920, 1080, L => {
    const R = mulberry(901);
    for (let i = 0; i < 26; i++) {
      const u = .04 + i / 27 * .9 + R() * .02, p = mPath(u), s = lerp(1.25, .5, u) * (.85 + R() * .25);
      person(L, p[0] + (R() - .5) * 60 * (1 - u), p[1] + (R() - .5) * 12, s, 900 + i, { back: true, hat: R() < .5 ? 'none' : undefined, spear: R() < .22, bundle: R() < .4, am: .75 + .25 * R() });
    }
  });
}
function mount(A, t, C) {
  const u = eio(ramp(t, 0, C.d)), cam = { x: lerp(960, 1000, u), y: lerp(540, 520, u), z: lerp(1, 1.07, u) };
  blit(A, taishan(), cam); setCam(A, cam);
  const stop = C.V('L03') - .6, tt = T12(t);
  if (t < stop) { const p = mPath(.08 + .55 * t / stop); du(A.ink, tt, p[0], p[1], lerp(1.5, .95, t / stop)); }
  else { const p = mPath(.63); hero(A.ink, DU.back, { x: p[0], y: p[1], s: .95, seed: 2, t: tt }); }
  const q = C.V('L03');
  columns(A, ['会当凌绝顶', '一览众山小'], 1780, 140, ramp(t, q, q + 3.6), { size: 66, fade: 1 - ramp(t, C.V('L05'), C.V('L05') + 1.2) });
  return { bleed: 5, rim: 1, paper: paperOf(cam), warm: .55, rev: [1100, 600, 120 + 2600 * eo(ramp(t, 0, 4.4)), 1] };
}
function ret(A, t, C) {
  blit(A, taishan(), { x: 1000, y: 520, z: 1.07 }); setCam(A, { x: 1000, y: 520, z: 1.07 });
  blit(A, roadCrowd(), { x: 960, y: 540, z: 1 }, ramp(t, .5, 4), 0, 0);
  setCam(A, { x: 1000, y: 520, z: 1.07 });
  const p = mPath(.36 + t * .004);
  du(A.ink, T12(t), p[0], p[1], 1.0, { rate: .9 });
  snow(A, t, 1, { n: 220, am: .3 });
  const e = C.E('L109');
  seal(A.cc, 1740, 820, 82, eo(ramp(t, e + 2.4, e + 2.7)) * .95, '少陵', 11);
  return { bleed: 5, rim: 1, paper: paperOf({ x: 1000, y: 520, z: 1.07 }), warm: .4, fade: ramp(t, C.d - 1.6, C.d) };
}

// ---------------------------------------------------------------- 2 朱门：硬切，敲三下，不开
const KNOCK = [.9, 1.45, 2.0];
function door(A, t, C) {
  const lay = cached('doorWall', 1920, 1080, L => {
    wall(L, -40, 1960, 120, 1080, 41, .2);
    mass(L.wet, [[-20, 960], [1940, 950], [1940, 1100], [-20, 1100]], .3, 4, 43);
    for (let i = 0; i < 4; i++) draw(L, mk([[700 - i * 20, 960 + i * 34], [1520 + i * 20, 958 + i * 34]], { w: 10, tone: .55, dry: .6, prof: 'even', seed: 44 + i }));
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  redDoor(A.ink, 1120, 960, 760, 760);
  // 一只手从左边伸进来敲门
  let k = 0; for (const kt of KNOCK) k = Math.max(k, Math.exp(-(((t - kt) / .07) ** 2)));
  const reach = eo(ramp(t, .2, .7)) * (1 - ramp(t, 3.4, 4.2)), hx = lerp(-60, 690, reach) + k * 14;
  if (reach > 0) {
    draw(A.ink, mk([[-80, 700], [hx - 120, 640], [hx, 590]], { w: 34, tone: .7, darkDir: [0, 1], side: .8, brWet: true, body: .3, dry: .4, wet: .8, prof: 'robe', seed: 47 }));
    blot(A.cw, hx + 10, 588, 16, .5, 0, .8, 48);
  }
  return { bleed: 5, rim: 1.1, warm: .5, shake: [k * 2, 0] };
}
function title(A, t, C) {
  columns(A, ['杜甫在长安'], 1300, 230, ramp(t, .2, 1.5), { size: 118 });
  columns(A, ['被拒绝了十年', '怎么不让拒绝定义自己'], 1150, 280, ramp(t, 1.3, 3.2), { size: 46, gap: 62 });
  seal(A.cc, 1240, 880, 84, eo(ramp(t, 3.4, 3.7)) * .95, '少陵', 7);
  return { bleed: 8, rim: 1.2 };
}

// ---------------------------------------------------------------- 4 手卷：从洛阳到长安
function scroll(A, t, C) {
  const u = eio(ramp(t, 0, C.d)), cam = { x: lerp(3300, 1100, u), y: 540, z: 1 };
  const lay = cached('scroll', 4400, 1080, L => {
    mtnInto(L, { W: 4400, peaks: [[300, 200, 160], [900, 160, 200], [1700, 220, 200], [2500, 150, 220], [3300, 210, 200], [4100, 170, 180]], base: 620, depth: 240, tone: .12, rim: .5, rimW: 24, mist: .95, seed: 51 });
    mtnInto(L, { W: 4400, peaks: [[2300, 360, 200], [2700, 330, 230], [3000, 390, 180]], base: 780, depth: 280, tone: .32, rim: .8, rimW: 16, mist: .6, seed: 53, xmask: x => clamp(1 - Math.abs(x - 2650) / 520) });
    // 长安：长长的城墙和城楼（左端）
    mass(L.wet, [[200, 830], [1500, 820], [1500, 742], [200, 752]], .4, 3, 55);
    for (let i = 0; i < 34; i++) mass(L.wet, [[206 + i * 38, 752], [230 + i * 38, 751], [230 + i * 38, 736], [206 + i * 38, 737]], .5, 1, 56 + i);
    building(L, 850, 742, 260, 1.1, 57, { h: 60, rh: 70, cols: 3 });
    mass(L.wet, [[818, 830], [880, 830], [880, 772], [818, 772]], .75, 1, 58);
    // 洛阳：右端一座小城
    mass(L.wet, [[3700, 820], [4200, 816], [4200, 770], [3700, 774]], .3, 2, 59);
    building(L, 3950, 770, 140, .8, 60, { h: 40, rh: 50, cols: 2 });
    path(L, [[4400, 850], [3600, 860], [2600, 870], [1600, 860], [880, 840]], 24, .12, 61);
    for (let i = 0; i < 30; i++) draw(L, mk([[300 + i * 140, 900 + (i % 4) * 30], [360 + i * 140, 900 + (i % 4) * 30]], { w: 2.4, tone: .3, dry: .8, prof: 'tip', seed: 900 + i }));
  });
  blit(A, lay, cam); setCam(A, cam);
  const x = lerp(3600, 1000, eio(ramp(t, 0, C.d))), y = x < 1600 ? lerp(842, 860, (x - 880) / 720) : 865;
  du(A.ink, T12(t), x, y, .9, { dir: -1 });
  const q = C.V('L09');
  columns(A, ['致君尧舜上', '再使风俗淳'], 1780, 150, ramp(t, q, q + 3.2), { size: 62, fade: 1 - ramp(t, C.V('L11'), C.V('L11') + 1) });
  columns(A, ['长安'], 850, 360, ramp(t, C.V('L11') - .5, C.V('L11') + 1), { size: 96, world: true });
  return { bleed: 5, rim: 1, paper: paperOf(cam), warm: .55 };
}

// ---------------------------------------------------------------- 5 第一扇门：野无遗贤
function exam(A, t, C) {
  const u = eio(ramp(t, 0, C.d)), cam = { x: 960, y: lerp(560, 520, u), z: lerp(1, 1.1, u) };
  const desks = cached('desks', 1920, 1080, L => {
    for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) {
      const x = 300 + k * 165 + (r % 2) * 30, y = 330 + r * 120;
      draw(L, mk([[x - 34, y], [x + 34, y + 1]], { w: 12, tone: .7, dry: .45, prof: 'even', seed: r * 20 + k }));
    }
  });
  const men = cached('deskMen', 1920, 1080, L => {
    for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) {
      const x = 300 + k * 165 + (r % 2) * 30, y = 330 + r * 120;
      seated(L, x - 6, y + 46, .9, { front: true, hat: 'cap', tone: .9 });
    }
  });
  const gone = ramp(t, C.E('L14') - 1.4, C.E('L14') + 1.2), big = C.V('L16');
  blit(A, desks, cam, 1 - .55 * ramp(t, big - .5, big + 1));
  if (gone < 1) blit(A, men, cam, (1 - gone) * (1 - .55 * ramp(t, big - .5, big + 1)));
  columns(A, ['野无遗贤'], 960, 230, ramp(t, big, big + 1.6), { size: 176 });
  return { bleed: 5, rim: 1, paper: paperOf(cam), warm: .5 };
}

// ---------------------------------------------------------------- 6 青冥却垂翅：一只鸟升到高处，翅膀垂下，落下去
function bird(L, x, y, s, f, droop, seed = 5) {
  const T = p => [x + p[0] * s, y + p[1] * s], w = lerp(1, -1.1, droop);
  draw(L, mk([[-16, 1], [0, -1], [18, -3], [26, -6]].map(T), { w: 5 * s, tone: .85, dry: .3, wet: .4, prof: 'lens', seed }));
  draw(L, mk([[2, -2], [-6, (-14 - 12 * f) * w], [-20, (-20 - 18 * f) * w + droop * 8]].map(T), { w: 6 * s, tone: .7, dry: .45, wet: .3, prof: 'nail', seed: seed + 2 }));
  draw(L, mk([[4, 0], [10, (-10 - 8 * f) * w], [2, (-16 - 12 * f) * w + droop * 6]].map(T), { w: 4.5 * s, tone: .45, dry: .5, wet: .4, prof: 'nail', seed: seed + 3 }));
}
function wing(A, t, C) {
  SKY(A.ink, .05);
  const q = C.V('L20'), dr = ss(ramp(t, q - .4, q + 1.4));
  const up = eo(ramp(t, 0, q)), x = lerp(520, 1080, up) + dr * 140, y = lerp(860, 300, up) + dr * dr * 520;
  bird(A.ink, x, y, 2.6, Math.sin(t * 6) * (1 - dr), dr);
  columns(A, ['青冥却垂翅'], 1720, 160, ramp(t, q, q + 2.4), { size: 70 });
  return { bleed: 5, rim: 1, warm: .5 };
}

// ---------------------------------------------------------------- 7 归因：分清哪些是我的，哪些不是
function attrib(A, t, C) {
  const press = ss(ramp(t, C.V('L22'), C.E('L23'))), split = ramp(t, C.V('L25'), C.V('L25') + C.dur('L25') * .55), away = ss(ramp(t, C.V('L25') + C.dur('L25') * .45, C.E('L25') + .8));
  hero(A.ink, DU.front, { x: 640, y: 940, s: 2.8, seed: 2, t: T12(t) });
  const R = mulberry(77);
  for (let i = 0; i < 16; i++) {
    const right = i >= 6, bx = right ? lerp(820, 1300, R()) : lerp(420, 860, R()), by = lerp(260, 560, R()), r = (60 + R() * 70);
    const dx = right ? away * (600 + i * 40) : 0, am = (right ? 1 - away : 1 - .5 * away) * press;
    if (am > .002) softWash(A.cw, bx + dx, by - (1 - press) * 120 + (right ? 0 : press * 40), r * 1.25, .26 * am);
  }
  if (split > 0) draw(A.ink, mk([[960, 120], [962, 600], [958, 1040]], { w: 3, tone: .7, dry: .6, prof: 'tip', seed: 701 }), split);
  const q = C.V('L25');
  columns(A, ['我的'], 640, 160, ramp(t, q + 3.6, q + 4.6), { size: 56, am: .7 });
  columns(A, ['不是我的'], 1320, 160, ramp(t, q + 4.4, q + 5.6), { size: 56, am: .7 });
  columns(A, ['归因方式'], 1780, 150, ramp(t, C.V('L23') + 1, C.V('L23') + 2.6), { size: 60, fade: 1 - ramp(t, C.V('L24'), C.V('L24') + 1) });
  return { bleed: 5, rim: 1, warm: .5 };
}

// ---------------------------------------------------------------- 8 灯下投诗：纨绔不饿死 / 读书破万卷
function lampScene(A, t, hunch = 0) {
  blit(A, deskLayer(), { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  seated(A.ink, 700, 990, 4.2, { dir: 1, hat: 'cap', arm: [44, 2], brush: true, hunch });
  lampFlame(A.ink, 1440, 630, t, 1.3);
  night(A, .42, [1440, 620, 620]);
}
function lamp(A, t, C) {
  lampScene(A, t);
  const a = C.V('L29'), b = C.V('L32');
  columns(A, ['纨绔不饿死', '儒冠多误身'], 1800, 120, ramp(t, a, a + 3), { size: 62, fade: 1 - ramp(t, C.V('L30') + 2, C.V('L30') + 3) });
  columns(A, ['读书破万卷', '下笔如有神'], 1800, 120, ramp(t, b, b + 3), { size: 62 });
  return { bleed: 5, rim: 1, warm: .6 };
}

// ---------------------------------------------------------------- 9 第二扇门：朝扣富儿门，暮随肥马尘
function rich(A, t, C) {
  const ph = C.V('L34') + 2.8, mv = eio(ramp(t, ph, ph + 2.4)), cam = { x: lerp(820, 2500, mv), y: 540, z: 1 };
  const lay = cached('richStreet', 3400, 1080, L => {
    wall(L, -40, 1500, 330, 900, 71, .14);
    wall(L, 1500, 3440, 560, 900, 73, .08);
    mass(L.wet, [[-20, 900], [3420, 896], [3420, 1100], [-20, 1100]], .06, 5, 75, [0, 896, 0, 1080, .4, 1]);
    for (let i = 0; i < 20; i++) draw(L, mk([[i * 180, 960 + (i % 3) * 30], [i * 180 + 90, 960 + (i % 3) * 30]], { w: 2.6, tone: .3, dry: .8, prof: 'tip', seed: 760 + i }));
  });
  blit(A, lay, cam); setCam(A, cam);
  const open = ph > t ? Math.sin(Math.PI * ramp(t, C.V('L34') + .2, C.V('L34') + 1.8)) : 0;
  redDoor(A.ink, 760, 900, 440, 470, { open: open * .6 });
  const tt = T12(t);
  if (t < ph + 1) hero(A.ink, DU.bow, { x: 440, y: 900, s: 2.2, seed: 2, t: tt });
  // 傍晚：马在前，人在后，马蹄扬起的尘
  if (t > ph) {
    const lt = t - ph, hx = 2200 + lt * 120, fx = 1820 + lt * 96;
    horse(A.ink, hx, 900, 2.0, tt, 1, 41);
    for (let i = 0; i < 14; i++) { const age = (lt * 2 + i * .37) % 3, R = mulberry(780 + i); blot(A.cw, hx - 140 - age * 160 + R() * 60, 880 - age * 30 - R() * 50, 30 + age * 40, .14 * (1 - age / 3), R() * 3, .6, i); }
    du(A.ink, tt, fx, 900, 2.0, { rate: 1.1 });
  }
  const q = C.V('L34');
  columns(A, ['朝扣富儿门', '暮随肥马尘'], 1800, 120, ramp(t, q, q + 3.6), { size: 60, fade: 1 - ramp(t, C.V('L35'), C.V('L35') + 1) });
  columns(A, ['残杯与冷炙', '到处潜悲辛'], 1800, 120, ramp(t, C.V('L35') + .6, C.V('L35') + 3.6), { size: 60 });
  return { bleed: 5, rim: 1, paper: paperOf(cam), warm: .6 };
}

// ---------------------------------------------------------------- 10 / 11 第三扇门：集贤学士如堵墙 → 空案
function hallLayer() {
  return cached('jixian', 1920, 1080, L => {
    for (const x of [140, 1780]) draw(L, mk([[x, -20], [x + 4, 1100]], { w: 70, tone: .72, darkDir: [x < 960 ? 1 : -1, 0], side: .7, brWet: true, body: .4, dry: .35, wet: .8, prof: 'even', seed: 330 + x }));
    draw(L, mk([[-20, 70], [1940, 74]], { w: 46, tone: .86, dry: .4, wet: .5, prof: 'even', seed: 333 }));
    draw(L, mk([[140, 930], [1780, 934]], { w: 6, tone: .45, dry: .7, prof: 'tip', seed: 334 }));
    draw(L, mk([[760, 812], [960, 806], [1160, 812]], { w: 18, tone: .9, darkDir: [0, 1], side: .6, brWet: true, body: .5, dry: .35, wet: .6, prof: 'even', seed: 335 }));
    for (const x of [790, 1130]) draw(L, mk([[x, 820], [x - 4, 930]], { w: 10, tone: .8, dry: .45, prof: 'even', seed: 336 + x }));
    mass(L.wet, [[860, 800], [1060, 800], [1066, 806], [856, 806]], .08, 1, 338);
  });
}
// 三层围观的人：最外一层最淡最小
function crowdRow(k) {
  return cached('crowd' + k, 1920, 1080, L => {
    const R = mulberry(500 + k), n = [9, 11, 13][k], rad = [300, 440, 590][k], s = [1.5, 1.25, 1.05][k];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.05 + .9 * (i + .5) / n), x = 960 + Math.cos(a) * rad * 1.35, y = 800 + Math.sin(a) * rad * .42;
      if (Math.abs(x - 960) < 140 && k === 0) continue;
      person(L, x + (R() - .5) * 20, y + 40, s, 500 + k * 40 + i, { hat: 'cap', am: [.9, .75, .6][k] });
    }
  });
}
function hallScene(A, t, gone, writer) {
  blit(A, hallLayer(), { x: 960, y: 540, z: 1 });
  for (let k = 2; k >= 0; k--) { const g = gone[k]; if (g < 1) blit(A, crowdRow(k), { x: 960, y: 540, z: 1 }, 1 - g); }
  A.xf(1, 0, 0);
  if (writer > 0) seated(A.ink, 900, 860, 2.2, { dir: 1, hat: 'cap', arm: [40, 2], brush: true, tone: writer });
}
function hall(A, t, C) {
  hallScene(A, t, [0, 0, 0], 1);
  const q = C.V('L40');
  columns(A, ['集贤学士如堵墙', '观我落笔中书堂'], 1660, 150, ramp(t, q, q + 4), { size: 56 });
  return { bleed: 5, rim: 1, warm: .6, flash: .09 * ss(ramp(t, C.V('L38'), C.E('L41'))) };
}
function empty(A, t, C) {
  const gone = [0, 1, 2].map(k => ss(ramp(t, .2 + (2 - k) * .7, 1.2 + (2 - k) * .7)));
  hallScene(A, t, gone, 1 - ss(ramp(t, C.V('L43'), C.E('L43'))));
  night(A, .3 * ramp(t, C.V('L44'), C.E('L47')));
  const q = C.V('L46');
  columns(A, ['往时文彩动人主', '此日饥寒趋路旁'], 1660, 150, ramp(t, q, q + 4), { size: 56 });
  return { bleed: 5, rim: 1, warm: .55, flash: .09 * (1 - ss(ramp(t, 0, 2.4))) };
}

// ---------------------------------------------------------------- 12 押在一个评价上：一杆秤，一边是他，一边落下一封封回信
const LETTERS = [[.25, -1], [.45, -1], [.6, 1], [.78, -1]];   // [在 L49–L50 里的位置, 结果：-1 拒信 / +1 录取]
function study(A, t, C) {
  const a = C.V('L49'), b = C.E('L50');
  let th = 0;
  LETTERS.forEach(([u, r], i) => { const tk = lerp(a, b, u), age = t - tk; if (age > 0) th += r * .07 * (1 - Math.exp(-age * 3)) * (1 + Math.exp(-age * 1.2) * Math.cos(age * 7) * .6); });
  th = Math.max(-.34, Math.min(.34, th));   // 正：左（他）抬起；负：左边跌下去
  const px = 960, py = 340, hw = 420, c = Math.cos(th), s = Math.sin(th);
  draw(A.ink, mk([[px, py - 10], [px + 2, 980]], { w: 12, tone: .8, dry: .4, prof: 'even', seed: 801 }));
  draw(A.ink, mk([[px - 140, 980], [px + 140, 982]], { w: 10, tone: .7, dry: .5, prof: 'even', seed: 802 }));
  const Lp = [px - hw * c, py + hw * s], Rp = [px + hw * c, py - hw * s];
  draw(A.ink, mk([Lp, [px, py], Rp], { w: 10, tone: .9, dry: .35, prof: 'even', seed: 803 }));
  blot(A.cw, px, py, 12, .8, 0, 1, 804);
  const pan = (p, seed) => {
    for (const dx of [-60, 60]) draw(A.ink, mk([p, [p[0] + dx, p[1] + 200]], { w: 2, tone: .7, dry: .5, prof: 'even', seed: seed + dx }));
    draw(A.ink, mk([[p[0] - 80, p[1] + 200], [p[0], p[1] + 214], [p[0] + 80, p[1] + 200]], { w: 9, tone: .85, dry: .35, prof: 'press', seed }));
    return [p[0], p[1] + 204];
  };
  const lp = pan(Lp, 810), rp = pan(Rp, 820);
  seated(A.ink, lp[0] - 6, lp[1], 1.15, { front: true, hat: 'cap' });
  LETTERS.forEach(([u, r], i) => {
    const tk = lerp(a, b, u), fall = ramp(t, tk - .9, tk); if (fall <= 0) return;
    const y = lerp(-60, rp[1] - 8 - i * 7, fall * fall), x = rp[0] + (i - 1.5) * 14;
    mass(A.cw, [[x - 26, y - 14], [x + 26, y - 14], [x + 26, y + 6], [x - 26, y + 6]], .35, 1, 830 + i);
    draw(A.ink, mk([[x - 26, y - 14], [x, y - 2], [x + 26, y - 14]], { w: 2, tone: .9, dry: .4, prof: 'even', seed: 840 + i }));
  });
  return { bleed: 5, rim: 1, warm: .5 };
}

// ---------------------------------------------------------------- 13 一直在写：纸一张张叠起来
function poems(A, t, C) {
  lampScene(A, t);
  const n = Math.floor(ramp(t, .5, C.d - 2) * 14);
  for (let i = 0; i < n; i++) { const R = mulberry(850 + i), y = 744 - i * 3.2; mass(A.cw, [[1060 + R() * 8, y], [1250 + R() * 8, y - 1], [1252, y - 4], [1058, y - 3]], .18, 1, 850 + i); }
  const q = C.V('L53');
  columns(A, ['车辚辚', '马萧萧'], 1800, 140, ramp(t, q + 2.4, q + 4.4), { size: 66 });
  columns(A, ['兵车行', '丽人行'], 1580, 160, ramp(t, q, q + 1.6), { size: 40, am: .6 });
  return { bleed: 5, rim: 1, warm: .6 };
}

// ---------------------------------------------------------------- 14 卖药都市
function market(A, t, C) {
  const lay = cached('market', 1920, 1080, L => {
    building(L, 420, 760, 560, 1.1, 861, { h: 260, rh: 80, cols: 4, wall: .1 });
    building(L, 1500, 740, 620, 1.1, 871, { h: 240, rh: 80, cols: 5, wall: .1 });
    mass(L.wet, [[-20, 800], [1940, 790], [1940, 1100], [-20, 1100]], .05, 5, 881, [0, 790, 0, 1080, .4, 1]);
    mass(L.wet, [[780, 900], [1060, 896], [1080, 930], [770, 934]], .22, 2, 882);
    for (let i = 0; i < 6; i++) blot(L.wet, 800 + i * 44, 908, 12, .5, i, .7, 883 + i);
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  seated(A.ink, 920, 896, 2.2, { front: true, hat: 'cap', hunch: .5 });
  const tt = T12(t);
  for (let k = 0; k < 3; k++) { const dir = k % 2 ? -1 : 1, x = dir > 0 ? -200 + (t + k * 3) * 150 : 2100 - (t + k * 2.6) * 140; K.walker(A.ink, tt, x, 960 + k * 28, 2.2 + k * .2, { poses: FOLK(k ? 'none' : undefined), rate: 1.6, seed: 870 + k, dir }); }
  return { bleed: 5, rim: 1, warm: .55 };
}

// ---------------------------------------------------------------- 15 卧病旅舍：雨来，人不来
function sick(A, t, C) {
  const lay = cached('sickroom', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 820], [-20, 820]], .1, 0, 1, [0, 0, 0, 820, 1, .7]);
    mass(L.wet, [[1240, 220], [1620, 220], [1620, 820], [1240, 820]], .02, 2, 891);
    for (const x of [1236, 1624]) draw(L, mk([[x, 210], [x, 830]], { w: 14, tone: .85, dry: .4, prof: 'even', seed: 892 + x }));
    draw(L, mk([[1220, 214], [1640, 210]], { w: 16, tone: .85, dry: .4, prof: 'even', seed: 894 }));
    draw(L, mk([[240, 760], [620, 754], [980, 760]], { w: 24, tone: .85, darkDir: [0, 1], side: .6, brWet: true, body: .5, dry: .35, wet: .6, prof: 'even', seed: 895 }));
    for (const x of [270, 950]) draw(L, mk([[x, 770], [x - 4, 900]], { w: 14, tone: .8, dry: .45, prof: 'even', seed: 896 + x }));
    mass(L.wet, [[-20, 900], [1940, 890], [1940, 1100], [-20, 1100]], .08, 4, 897);
    // 躺着的人：一团被褥 + 头
    mass(L.wet, [[320, 744], [420, 700], [760, 706], [880, 740], [860, 752], [330, 754]], .3, 3, 898);
    draw(L, mk([[320, 742], [560, 702], [880, 738]], { w: 10, tone: .75, dry: .45, wet: .6, prof: 'robe', seed: 899 }));
    blot(L.wet, 294, 724, 16, .2, 0, .9, 900); blot(L.wet, 290, 714, 12, .6, 0, .7, 901);
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  // 门外的雨（只在门洞里）
  A.cd.save(); A.cd.beginPath(); A.cd.rect(1244, 224, 372, 592); A.cd.clip(); rain({ cd: A.cd, cw: A.cd }, t, .7, { n: 160 }); A.cd.restore();
  // 青苔一点点爬上床脚
  const g = ramp(t, 1, C.d - 2), R = mulberry(910);
  for (let i = 0; i < 40; i++) { const st = R(), x = [270, 950][i % 2] + (R() - .5) * 40, y = 900 - R() * 150 * g; if (st < g) blot(A.cw, x, y, 4 + R() * 6, .45, R() * 3, .7, 910 + i); }
  const q = C.V('L59');
  columns(A, ['常时车马之客', '旧雨来', '今雨不来'], 1100, 140, ramp(t, q, q + 4), { size: 56 });
  return { bleed: 5, rim: 1, warm: .45, vig: .3 };
}

// ---------------------------------------------------------------- 16 太仓前排队；家人坐车出城
function rice(A, t, C) {
  const lay = cached('granary', 1920, 1080, L => {
    building(L, 1450, 760, 700, 1.4, 921, { h: 300, rh: 120, cols: 5, wall: .14 });
    mass(L.wet, [[-20, 790], [1940, 780], [1940, 1100], [-20, 1100]], .06, 5, 931, [0, 780, 0, 1080, .4, 1]);
    const R = mulberry(933);
    for (let i = 0; i < 15; i++) { const x = 1060 - i * 62, y = 830 + i * 7; if (i === 6) continue; person(L, x, y, 1.25 + i * .02, 940 + i, { back: true, dir: 1, hat: R() < .6 ? 'none' : undefined, am: .85 }); }
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  hero(A.ink, DU.back, { x: 1060 - 6 * 62, y: 872, s: 1.37, seed: 2, t: 0 });
  rain(A, t, .8, { n: 200 });
  const c0 = C.V('L62');
  if (t > c0) {   // 小车从左往右出画
    const x = -300 + (t - c0) * 170, y = 1010, s = 1.6;
    draw(A.ink, mk([[x - 80 * s, y - 50 * s], [x + 80 * s, y - 52 * s]], { w: 10 * s, tone: .85, dry: .4, prof: 'even', seed: 951 }));
    mass(A.cw, [[x - 70 * s, y - 52 * s], [x - 60 * s, y - 110 * s], [x + 60 * s, y - 112 * s], [x + 70 * s, y - 52 * s]], .25, 2, 952);
    A.cd.save(); A.cd.strokeStyle = '#000'; A.cd.globalAlpha = .8; A.cd.lineWidth = 5 * s; A.cd.beginPath(); A.cd.arc(x, y - 22 * s, 26 * s, 0, 7); A.cd.stroke(); A.cd.restore();
    K.walker(A.ink, T12(t), x + 130 * s, y, 1.9, { poses: FOLK('none'), rate: 1.6, seed: 953 });
  }
  return { bleed: 5, rim: 1, warm: .45 };
}

// ---------------------------------------------------------------- 17 第四扇门：一把仓库的钥匙
function key(A, t, C) {
  const u = eio(ramp(t, C.V('L67'), C.d)), cam = { x: 960, y: lerp(540, 600, u), z: lerp(1, 1.22, u) };
  const lay = cached('armory', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]], .36, 0, 1, [0, 0, 0, 1080, .8, 1.25]);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) {
      const x = (i < 13 ? 120 + i * 46 : 1180 + (i - 13) * 46), y0 = 300 + r * 330;
      draw(L, mk([[x, y0], [x + 2, y0 + 280]], { w: 4, tone: .95, dry: .3, prof: 'even', seed: 960 + r * 40 + i }));
      draw(L, mk([[x - 6, y0 + 6], [x, y0 - 22], [x + 6, y0 + 6]], { w: 5, tone: .95, dry: .3, prof: 'lens', seed: 1000 + r * 40 + i }));
    }
    for (const y of [520, 850]) for (const [x0, x1] of [[90, 720], [1150, 1780]]) draw(L, mk([[x0, y], [x1, y]], { w: 12, tone: .95, dry: .3, prof: 'even', seed: 1090 + y + x0 }));
  });
  blit(A, lay, cam); setCam(A, cam);
  // 门打开：中间一道光
  const op = eo(ramp(t, .2, 2.6)), w = lerp(4, 150, op);
  for (const c of [A.cw, A.cd]) { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .9; c.beginPath(); c.moveTo(960 - w, 200); c.lineTo(960 + w, 200); c.lineTo(960 + w * 2.2, 1080); c.lineTo(960 - w * 2.2, 1080); c.fill(); c.restore(); }
  hero(A.ink, DU.stand, { x: 960, y: 980, s: 3.2, seed: 2, t: T12(t), am: op });
  // 手里一把小小的铜钥匙
  if (op > .5) { draw(A.ink, mk([[1004, 820], [1030, 838]], { w: 4, tone: .9, dry: .3, prof: 'even', seed: 1101 })); A.cd.save(); A.cd.strokeStyle = '#000'; A.cd.lineWidth = 3; A.cd.globalAlpha = .9; A.cd.beginPath(); A.cd.arc(998, 815, 9, 0, 7); A.cd.stroke(); A.cd.restore(); }
  const q = C.V('L65');
  columns(A, ['不作河西尉', '凄凉为折腰'], 1800, 140, ramp(t, q, q + 3), { size: 60, fade: 1 - ramp(t, C.V('L66'), C.V('L66') + 1) });
  return { bleed: 5, rim: 1, paper: paperOf(cam), warm: .45, vig: .25 };
}

// ---------------------------------------------------------------- 18 风雪夜路：霜严衣带断
function snowRoad() {
  return cached('snowRoad', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 640], [-20, 700]], .42, 0, 1, [0, 0, 0, 700, 1.3, .3]);
    mtnInto(L, { peaks: [[300, 470, 160], [900, 430, 200], [1600, 460, 180]], base: 700, depth: 180, tone: .3, rim: .6, rimW: 18, mist: .7, seed: 1111 });
    path(L, [[-40, 900], [600, 880], [1200, 870], [1960, 860]], 30, .1, 1113);
  });
}
function snowShot(A, t, C) {
  blit(A, snowRoad(), { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  const stop = C.V('L70') - .3, tt = T12(t);
  if (t < stop) du(A.ink, tt, 1500 - t * 40, 880, 2.4, { dir: -1, rate: .8 });
  else hero(A.ink, DU.bow, { x: 1500 - stop * 40, y: 880, s: 2.4, seed: 2, t: tt });
  snow(A, t, 1, { n: 420, wind: .9, spd: 260, am: .5 });
  const q = C.V('L70');
  columns(A, ['霜严衣带断', '指直不得结'], 1800, 140, ramp(t, q, q + 3.4), { size: 62 });
  return { bleed: 5, rim: 1, warm: .3, vig: .35 };
}

// ---------------------------------------------------------------- 19 骊山：朱门酒肉臭，路有冻死骨
function lishan(A, t, C) {
  const lay = cached('lishan', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 640], [-20, 680]], .3, 0, 1, [0, 0, 0, 680, 1.3, 0]);
    mtnInto(L, { peaks: [[1250, 540, 320], [930, 470, 230], [1570, 470, 230]], base: 820, depth: 620, tone: .3, rim: .8, rimW: 20, mist: .6, seed: 1121 });
    building(L, 1250, 300, 380, .8, 1131, { h: 70, rh: 60, cols: 5, wall: .3 });
    building(L, 980, 396, 220, .6, 1141, { h: 60, rh: 50, cols: 3, wall: .3 });
    building(L, 1520, 396, 220, .6, 1151, { h: 60, rh: 50, cols: 3, wall: .3 });
    path(L, [[-40, 960], [600, 950], [1300, 948], [1960, 940]], 28, .1, 1161);
    // 路边：一团蜷着的人形（淡墨，不画细节）
    mass(L.wet, [[520, 962], [560, 940], [610, 944], [640, 962]], .22, 3, 1171);
    draw(L, mk([[520, 960], [580, 942], [640, 960]], { w: 5, tone: .5, dry: .6, prof: 'tip', seed: 1172 }));
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  // 宫里的灯火（把墨擦亮）和一排朱门
  const fl = .8 + .2 * Math.sin(t * 3);
  for (const [x, y, r] of [[1250, 285, 90], [980, 384, 60], [1520, 384, 60]]) for (const c of [A.cw]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(0,0,0,${.6 * fl})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  for (const [x, y, w, h] of [[1190, 300, 40, 40], [1250, 300, 40, 40], [1310, 300, 40, 40], [960, 396, 26, 30], [1000, 396, 26, 30], [1500, 396, 26, 30], [1540, 396, 26, 30]]) { A.cc.save(); A.cc.globalAlpha = .8; A.cc.fillStyle = RED(1); A.cc.fillRect(x - w / 2, y - h, w, h); A.cc.restore(); }
  du(A.ink, T12(t), 200 + t * 52, 950, 1.5, { rate: .9 });
  snow(A, t, .6, { n: 260, am: .35 });
  const q = C.V('L74');
  columns(A, ['朱门酒肉臭', '路有冻死骨'], 420, 140, ramp(t, q, q + 3.4), { size: 60 });
  columns(A, ['荣枯咫尺异', '惆怅难再述'], 260, 140, ramp(t, q + 3.6, q + 6.6), { size: 44, gap: 60, am: .7 });
  return { bleed: 5, rim: 1, warm: .35, vig: .3 };
}

// ---------------------------------------------------------------- 20 柴门：推开，全片静音
function gateAt(C) { return C.E('L75') + .7; }
function gate(A, t, C) {
  const lay = cached('chaimen', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 560], [-20, 600]], .2, 0, 1, [0, 0, 0, 600, 1.2, .3]);
    hut(L, 1250, 700, 2.2, 1181, { door: true });
    mass(L.wet, [[-20, 880], [1940, 872], [1940, 1100], [-20, 1100]], .04, 5, 1183);
    for (let i = 0; i < 18; i++) { const x = i < 9 ? 200 + i * 44 : 1080 + (i - 9) * 44; draw(L, mk([[x, 640 + (i % 3) * 8], [x + 2, 890]], { w: 8, tone: .75, dry: .5, prof: 'even', seed: 1190 + i })); }
    for (const x of [600, 1040]) draw(L, mk([[x, 600], [x + 2, 892]], { w: 16, tone: .85, dry: .4, prof: 'even', seed: 1210 + x }));
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  const tp = gateAt(C), sw = eo(ramp(t, tp, tp + 1.2)), w = 420 * Math.cos(sw * 1.25);
  // 门扇：几根竖木 + 两道横档，随开门变窄
  for (let i = 0; i < 7; i++) { const x = 612 + i * w / 7; draw(A.ink, mk([[x, 660], [x + 1, 884]], { w: 9, tone: .7, dry: .5, prof: 'even', seed: 1230 + i })); }
  for (const y of [700, 840]) draw(A.ink, mk([[606, y], [612 + w, y + 2]], { w: 8, tone: .75, dry: .5, prof: 'even', seed: 1240 + y }));
  const tt = T12(t), arrive = tp - .3;
  if (t < arrive) du(A.ink, tt, lerp(120, 560, t / arrive), 890, 2.4, { rate: 1 });
  else hero(A.ink, DU.stand, { x: 560, y: 890, s: 2.4, seed: 2, t: arrive });
  snow(A, t, 1 - ramp(t, tp, tp + .6), { n: 220, am: .35 });
  return { bleed: 5, rim: 1, warm: .3, vig: .32 };
}

// ---------------------------------------------------------------- 21 一大块墨慢慢晕开
function grief(A, t, C) {
  const k = eo(ramp(t, 0, C.d)), c = A.cw, R = mulberry(1301);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 10; i++) {
    const a = R() * 6.28, d = R() * 120 * k, x = 640 + Math.cos(a) * d, y = 560 + Math.sin(a) * d * .8, r = (200 + R() * 160) * (.3 + .7 * k);
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(.8, 'rgba(0,0,0,.2)'); g.addColorStop(.93, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.restore();
  const a = C.V('L76'), b = C.V('L78');
  columns(A, ['入门闻号咷', '幼子饥已卒'], 1560, 200, ramp(t, a, a + 3.6), { size: 72, fade: 1 - ramp(t, b - 1, b) });
  columns(A, ['所愧为人父', '无食致夭折'], 1560, 200, ramp(t, b, b + 3.6), { size: 72, am: .6 });
  return { bleed: 9, rim: 1.2, warm: .3, vig: .3 };
}

// ---------------------------------------------------------------- 22 灯下写诗：生常免租税
function write(A, t, C) {
  lampScene(A, t, 1);
  night(A, .2);
  const q = C.V('L83');
  columns(A, ['生常免租税', '名不隶征伐'], 1800, 120, ramp(t, q, q + 3.4), { size: 62 });
  return { bleed: 5, rim: 1, warm: .5, vig: .3 };
}

// ---------------------------------------------------------------- 23 标志镜头：从一扇窗拉远到雪原上的众人
function manyWorld() {
  return cached('manyW', 3840, 2160, L => {
    mass(L.wet, [[-20, -20], [3860, -20], [3860, 820], [-20, 880]], .3, 0, 1, [0, 0, 0, 880, 1.3, .2]);
    mtnInto(L, { W: 3840, H: 2160, peaks: [[500, 560, 300], [1400, 480, 360], [2300, 540, 320], [3300, 500, 340]], base: 1000, depth: 340, tone: .22, rim: .6, rimW: 28, mist: .8, seed: 1401 });
    hut(L, 1920, 1110, 1.2, 1411, { door: false, window: true });
    for (const pts of [[[-40, 1500], [900, 1380], [1700, 1200], [1920, 1120]], [[3880, 1400], [2900, 1300], [2200, 1170], [1960, 1120]], [[1920, 1120], [1800, 1500], [1500, 1900], [1300, 2200]]]) path(L, pts, 36, .1, 1420 + pts[0][0]);
  });
}
function manyCrowd(k) {   // 三圈人：越远越晚出现
  return cached('manyC' + k, 3840, 2160, L => {
    const R = mulberry(1500 + k), n = [10, 18, 28][k];
    const roads = [[[-40, 1500], [900, 1380], [1700, 1200], [1920, 1120]], [[3880, 1400], [2900, 1300], [2200, 1170], [1960, 1120]], [[1920, 1120], [1800, 1500], [1500, 1900], [1300, 2200]]];
    for (let i = 0; i < n; i++) {
      const rd = roads[i % 3], u = lerp([.72, .45, .1][k], [.95, .72, .45][k], R()), f = u * (rd.length - 1), j = Math.min(rd.length - 2, Math.floor(f)), r = f - j;
      const x = lerp(rd[j][0], rd[j + 1][0], r) + (R() - .5) * 80, y = lerp(rd[j][1], rd[j + 1][1], r) + (R() - .5) * 30;
      const soldier = R() < .3;
      person(L, x, y, 1.2 + (y - 1100) / 900, 1500 + k * 50 + i, { back: R() < .5, hat: soldier ? undefined : 'none', spear: soldier, bundle: !soldier && R() < .6, am: .8 });
    }
  });
}
function many(A, t, C) {
  const e = C.V('L87') + 1, u = eio(ramp(t, .4, e)), z = Math.exp(lerp(Math.log(3.2), Math.log(.5), u));
  const cam = { x: 1940, y: lerp(1090, 1200, u), z };
  blit(A, manyWorld(), cam);
  for (let k = 0; k < 3; k++) blit(A, manyCrowd(k), cam, ramp(u, .12 + k * .22, .3 + k * .22));
  setCam(A, cam);
  // 窗里的一点灯
  for (const c of [A.cw, A.cd]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(1972, 1080, 1, 1972, 1080, 26); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(1940, 1050, 64, 64); c.restore(); }
  snow(A, t, 1, { n: 300, am: .35 });
  const a = C.V('L85'), b = C.V('L87');
  columns(A, ['默思失业徒', '因念远戍卒'], 1780, 140, ramp(t, a, a + 3.4), { size: 64, fade: 1 - ramp(t, b - 1, b) });
  columns(A, ['忧端齐终南', '澒洞不可掇'], 1780, 140, ramp(t, b, b + 3.4), { size: 64 });
  return { bleed: 5 * Math.min(1.5, z), rim: 1, paper: paperOf(cam), warm: .35 };
}

// ---------------------------------------------------------------- 24 里巷：一扇窗亮了，邻居的窗也一扇扇亮起来
const WIN = [[420, 640], [760, 610], [1080, 596], [1380, 604], [1680, 628]];
function lane(A, t, C) {
  const lay = cached('lane', 1920, 1080, L => {
    mass(L.wet, [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]], .34, 0, 1, [0, 0, 0, 1080, 1, .6]);
    WIN.forEach(([x, y], i) => hut(L, x, y + 70, 1.5, 1600 + i * 7, { door: true, window: true }));
    path(L, [[-40, 860], [600, 820], [1300, 812], [1960, 830]], 40, .1, 1650);
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  const q = C.V('L91');
  WIN.forEach(([x, y], i) => {
    const on = i === 2 ? ramp(t, .4, 1.6) : ramp(t, q + 1 + [0, .8, 0, .4, 1.2][i], q + 2.2 + [0, .8, 0, .4, 1.2][i]);
    if (on <= 0) return;
    const wx = x + 1.5 * 52, wy = y + 70 - 1.5 * 29;
    for (const c of [A.cw, A.cd]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(wx, wy, 2, wx, wy, 70); g.addColorStop(0, `rgba(0,0,0,${.85 * on})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(wx - 70, wy - 70, 140, 140); c.restore(); }
  });
  // 门口走出来的人（后半段）
  const p = C.V('L93');
  WIN.forEach(([x, y], i) => { if (i === 2) return; const am = ramp(t, p + i * .7, p + 1.6 + i * .7); if (am > 0) person(A.ink, x - 20, y + 74, 1.2, 1660 + i, { am, hat: 'none' }); });
  if (t > p + 1) hero(A.ink, DU.front, { x: WIN[2][0] - 20, y: WIN[2][1] + 74, s: 1.2, seed: 2, am: ramp(t, p + 1, p + 2.4) });
  columns(A, ['吾宁舍一哀', '里巷亦呜咽'], 1800, 120, ramp(t, q, q + 3.4), { size: 58, fade: 1 - ramp(t, C.V('L93'), C.V('L93') + 1) });
  columns(A, ['共同人性'], 1800, 120, ramp(t, p + 3, p + 4.4), { size: 62 });
  return { bleed: 5, rim: 1, warm: .35 };
}

// ---------------------------------------------------------------- 25 烽烟：一个人走远
function war(A, t, C) {
  const lay = cached('warPlain', 1920, 1080, L => {
    mtnInto(L, { peaks: [[300, 620, 140], [1000, 600, 160], [1700, 630, 150]], base: 720, depth: 140, tone: .18, rim: .5, rimW: 16, mist: .9, seed: 1701 });
    path(L, [[960, 1100], [930, 900], [980, 800], [940, 730]], 30, .1, 1703);
  });
  blit(A, lay, { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  const sm = ramp(t, .5, 6) * (1 - ramp(t, C.V('L98'), C.V('L98') + 3));
  for (const [sx, sd] of [[1500, 1], [1700, 2], [1340, 3]]) for (let i = 0; i < 14; i++) {
    const age = ((t * .5 + i / 14) % 1), R = mulberry(1710 + sd * 20 + i);
    blot(A.cw, sx + Math.sin(age * 4 + sd) * 40 + age * 120, 640 - age * 520, 24 + age * 70, .18 * sm * (1 - age), R() * 3, .7, i);
  }
  const u = ramp(t, 0, C.d), y = lerp(1000, 760, u);
  hero(A.ink, DU.back, { x: lerp(950, 945, u), y, s: lerp(1.8, .5, u), seed: 2, t: T12(t) });
  return { bleed: 5, rim: 1, warm: .4, vig: .3 };
}

// ---------------------------------------------------------------- 26–29 今天
function now(A, t, C) {
  blit(A, deskLayer(), { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  seated(A.ink, 700, 990, 4.2, { dir: 1, hat: 'none', arm: [30, 10], hunch: .8 });
  // 桌上一叠没有回音的信，和一块发亮的小屏
  for (let i = 0; i < 6; i++) mass(A.cw, [[1180 + i * 2, 744 - i * 6], [1290 + i * 2, 744 - i * 6], [1290, 738 - i * 6], [1180, 738 - i * 6]], .25, 1, 1801 + i);
  for (const c of [A.cw, A.cd]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(1000, 720, 2, 1000, 720, 160); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(840, 560, 320, 320); c.restore(); }
  night(A, .3);
  mass(A.cw, [[980, 744], [1030, 744], [1030, 738], [980, 738]], .7, 1, 1810);
  return { bleed: 5, rim: 1, warm: .3, vig: .32 };
}
function two(A, t, C) {
  mass(A.cw, [[360, 120], [1560, 110], [1570, 980], [350, 990]], .04, 4, 1901);
  const a = C.V('L101'), d = C.dur('L101');
  draw(A.ink, mk([[960, 150], [962, 560], [958, 960]], { w: 4, tone: .8, dry: .5, prof: 'tip', seed: 1902 }), ramp(t, a + d * .1, a + d * .3));
  columns(A, ['我能改的'], 700, 200, ramp(t, a + d * .38, a + d * .5), { size: 54, am: .85 });
  columns(A, ['不是我的'], 1240, 200, ramp(t, a + d * .58, a + d * .7), { size: 54, am: .85 });
  const R = mulberry(1910), gone = ss(ramp(t, a + d * .82, a + d + 1.2));
  for (let i = 0; i < 18; i++) {
    const right = i >= 7, x = right ? lerp(1050, 1460, R()) : lerp(440, 860, R()), y = lerp(480, 900, R());
    draw(A.ink, mk([[x, y], [x + 60 + R() * 80, y + (R() - .5) * 10]], { w: 4, tone: .7, dry: .5, prof: 'tip', seed: 1920 + i }), ramp(t, a + d * .4 + i * .12, a + d * .4 + i * .12 + .4), right ? 1 - gone : 1);
  }
  return { bleed: 5, rim: 1, warm: .5 };
}
function keep(A, t, C) {
  blit(A, deskLayer(), { x: 960, y: 540, z: 1 }); A.xf(1, 0, 0);
  seated(A.ink, 700, 990, 4.2, { dir: 1, hat: 'none', arm: [44, 2], brush: true });
  const n = Math.floor(ramp(t, .5, C.d - 1) * 10);
  for (let i = 0; i < n; i++) { const R = mulberry(2000 + i), y = 744 - i * 3.2; mass(A.cw, [[1060 + R() * 8, y], [1250 + R() * 8, y - 1], [1252, y - 4], [1058, y - 3]], .18, 1, 2000 + i); }
  const q = C.V('L103');
  columns(A, ['诗是自己的'], 1760, 160, ramp(t, q, q + 2.4), { size: 66 });
  return { bleed: 5, rim: 1, warm: .55 };
}
function msg(A, t, C) {
  mtnInto(A.ink, { peaks: [[600, 760, 90], [1400, 740, 110]], base: 820, depth: 80, tone: .08, rim: .3, rimW: 14, mist: .95, seed: 2101 });
  const a = C.V('L104'), d = C.dur('L104');
  seated(A.ink, 420, 880, 1.6, { dir: 1, hat: 'none' });
  seated(A.ink, 1500, 880, 1.6, { dir: -1, hat: 'none', hunch: lerp(1, 0, ramp(t, a + d * .8, a + d + 1)) });
  const p = ramp(t, a + d * .25, a + d * .7);
  if (p > 0) {
    const pts = []; for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push([lerp(470, 1450, v), 800 - Math.sin(Math.PI * v) * 120]); }
    draw(A.ink, mk(pts, { w: 2.4, tone: .6, dry: .55, prof: 'even', seed: 2110 }), p);
  }
  const ar = a + d * .7;
  if (t > ar) for (let r = 0; r < 3; r++) { const rr = (t - ar - r * .3) * 90; if (rr > 0) ripple(A.ink, 1450, 800, rr, .4 * clamp(1 - (t - ar) / 3), r, .5, 2); }
  return { bleed: 5, rim: 1, warm: .55 };
}

// ---------------------------------------------------------------- 章节题字（"一扇又一扇门"）
// 镜头开头在右上角竖写两列：章节名 + 小标题；第一句旁白开始 1.4 秒后淡出。timeline.py 给这些镜头的开头留了 2.6 秒。
const CHAP = {
  exam: ['第一扇门', '野无遗贤', 'L12'], rich: ['第二扇门', '富儿门', 'L33'], hall: ['第三扇门', '集贤院', 'L36', 1640],
  key: ['第四扇门', '一把钥匙', 'L63', 1010], gate: ['第五扇门', '柴门', 'L75'], write: ['门外', '默思失业徒', 'L80'],
  now: ['今晚', '可以做的三件事', 'L100'],
};
function chapter(A, t, C, [h, sub, first, x = 1790]) {
  const e = C.V(first) + 1.4, fade = 1 - ramp(t, e - .9, e);
  if (fade <= 0) return;
  columns(A, [h], x, 150, ramp(t, .25, 1.3), { size: 72, fade });
  columns(A, [sub], x - 100, 190, ramp(t, .9, 2.0), { size: 44, am: .7, fade });
}
export const SHOTS = { mount, door, title, scroll, exam, wing, attrib, lamp, rich, hall, empty, study, poems, market, sick, rice, key, snow: snowShot, lishan, gate, grief, write, many, lane, war, now, two, keep, msg, ret };

// 字幕位置（屏幕像素，左边缘 + 第一行基线）
export const SUBPOS = {
  mount: [110, 170], scroll: [120, 1000], exam: [110, 160], wing: [120, 1000], attrib: [1010, 1010], lamp: [110, 160],
  rich: [110, 160], hall: [250, 170], empty: [250, 170], study: [110, 160], poems: [110, 160], market: [110, 160],
  sick: [110, 160], rice: [110, 160], key: [110, 160], snow: [110, 160], lishan: [760, 1020], gate: [110, 160],
  grief: [110, 1000], write: [110, 160], many: [110, 160], lane: [110, 1010], war: [110, 160],
  now: [110, 160], two: [110, 1040], keep: [110, 160], msg: [110, 160], ret: [110, 160],
};
for (const id in CHAP) { const f = SHOTS[id]; SHOTS[id] = (A, t, C) => { const r = f(A, t, C); chapter(A, t, C, CHAP[id]); return r; }; }

export function subPos(shot, lt, C) { return SUBPOS[shot] || [120, 150]; }
