// 英文日常 EP33《小事一樁，要說 Piece of cake!》15 秒直式 Shorts（1080×1920，30fps）
// 新的聖誕樹到了，小幕從裝飾箱拉出燈串，朋友問 Need some help?，小幕得意：Piece of cake!
// 揭曉：小幕把自己纏成一棵聖誕樹，朋友端來一塊蛋糕：Want a piece of cake?
//
// 用法：
//   node ep33_cake.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep33_cake.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep33_cake.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frameCafe, frame2, frameSnow, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }

// ---------------- 共用小工具 ----------------
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };
const local = (o, inner) => { const s = o.s || 0.62; return `<g transform="translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) rotate(${((o.rot || 0) + (o.sway || 0)).toFixed(2)}) scale(${(s * (1 + (o.squash || 0) * 0.6)).toFixed(4)},${(s * (1 - (o.squash || 0))).toFixed(4)})" stroke-linejoin="round">${inner}</g>`; };
function toWorld(o, lx, ly) {
  const s = o.s || 0.62, r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
function finTip(o, side, len = 123) {   // 翅膀尖端的世界座標（side -1 左翅、+1 右翅；與 scene.js 同一套算法）
  const f = (side < 0 ? o.flipL : o.flipR) || 0, up = Math.max(0, f - 90) / 80 * 130;
  const a = (side < 0 ? 18 + f : -18 - f) * Math.PI / 180;
  return toWorld(o, side * (150 + up * 0.15) - len * Math.sin(a), -190 - up + len * Math.cos(a));
}
const hop = (t, t0, d = 0.25) => Math.max(0, Math.sin(clamp((t - t0) / d) * Math.PI));
function sweatDrop(o, t, t0) {
  const u = (t - t0) / 0.9; if (u < 0 || u > 1) return '';
  return local(o, `<path transform="translate(${o.x > 540 ? 112 : -112},${-300 + 40 * u})" d="M0,-22 q16,22 0,34 q-16,-12 0,-34 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="4" opacity="${Math.min(1, (1 - u) * 3).toFixed(2)}"/>`);
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;   // 11–13 秒重播 REP 起 1.8 秒（0.9 倍速）
const laughAt = (t, t0, ph = 0) => t >= t0 ? Math.abs(Math.sin((t - t0) * 2 * Math.PI * 2.5 + ph)) : 0;

const CAM = {
  A: t => ({ cx: track(t, [[0, 560], [0.867, 566]]), cy: 1240, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 打開的裝飾箱
  B: t => ({ cx: track(t, [[0.867, 620], [3, 600]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 610, cy: 1000, z: 1.55 }),
  D: t => t < 13 ? ({ cx: 650, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })
    : ({ cx: track(t, [[13, 650], [13.3, 610, 'io']]), cy: track(t, [[13, 1040], [13.3, 1000, 'io']]), z: track(t, [[13, 2.37], [13.3, 1.55, 'io']]) }),
};
const VO = { cf1: 3.1, c01: 3.9, n01: 7.42, r01: 9.15, cf2: 13.75 };
const REP = 3.1;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 400, y: 1288 }, MU = { x: 650, y: 1295 }, BOX = { x: 540, y: 1318 }, TREE = { x: 880, y: 1290 };
const PULL = [0.9, 2.4], BRAG = 3.95, SPIN = [5.2, 6.6], CAKE = 13.55;
const BULB = ['#e2574c', '#f3c64a', '#5fa6d9', '#7cc06e'];
function bulbs(pts, t, r = 9) {   // 一串小燈泡（輪流閃）
  return pts.map((p, i) => { const on = (Math.floor(t * 4) + i) % 3 !== 0; return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${BULB[i % 4]}" stroke="${INK}" stroke-width="3" opacity="${on ? 1 : 0.55}"/>`; }).join('');
}
function quad(a, c, b, n) { const o = []; for (let i = 1; i < n; i++) { const u = i / n; o.push({ x: (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * c.x + u * u * b.x, y: (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * c.y + u * u * b.y }); } return o; }
function lightString(a, b, sag, t) {   // 從翅膀垂到箱子的燈串
  const c = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + sag };
  return `<path d="M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}" fill="none" stroke="#3d6b3f" stroke-width="5"/>` + bulbs(quad(a, c, b, 8), t);
}
function tree(t) {   // 新買的聖誕樹（還沒裝飾）
  const { x, y } = TREE, sw = Math.sin(t * 1.3) * 1;
  let s = `<g transform="translate(${x},${y}) rotate(${sw.toFixed(2)})"><path d="M-62,0 L-50,-70 H50 L62,0 Z" fill="#c4553f" stroke="${INK}" stroke-width="6"/><rect x="-18" y="-110" width="36" height="44" fill="#8a5a38" stroke="${INK}" stroke-width="5"/>`;
  [[-200, -100, 360], [-160, -270, 300], [-115, -420, 240]].forEach(([hw, by, h]) => { s += `<path d="M${hw},${by} Q0,${by + 26} ${-hw},${by} L0,${by - h} Z" fill="#4f8f53" stroke="${INK}" stroke-width="6"/>`; });
  return s + '</g>';
}
function box(t) {   // 裝飾箱：紅盒子，裡面露出彩球
  const { x, y } = BOX;
  return `<g transform="translate(${x},${y})"><circle cx="-34" cy="-66" r="20" fill="#5fa6d9" stroke="${INK}" stroke-width="4"/><circle cx="8" cy="-70" r="22" fill="#f3c64a" stroke="${INK}" stroke-width="4"/><circle cx="44" cy="-62" r="18" fill="#e2574c" stroke="${INK}" stroke-width="4"/><path d="M-6,-92 l6,-12 l6,12" fill="none" stroke="${INK}" stroke-width="3"/>
    <rect x="-80" y="-64" width="160" height="64" rx="6" fill="#c94a3e" stroke="${INK}" stroke-width="6"/><rect x="-10" y="-64" width="20" height="64" fill="#f3c64a" stroke="${INK}" stroke-width="4"/><path d="M-96,-62 l14,-26 M96,-62 l-14,-26" stroke="${INK}" stroke-width="5" fill="#c94a3e"/></g>`;
}
function tangle(o, t) {   // 揭曉：小幕被燈串纏成一棵樹
  let s = '';
  [[-90, 38], [-170, -30], [-250, 34], [-330, -24]].forEach(([ly, tilt], i) => {
    const a = { x: -175, y: ly - tilt / 2 }, b = { x: 175, y: ly + tilt / 2 }, c = { x: 0, y: ly + 46 };
    s += `<path d="M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}" fill="none" stroke="#3d6b3f" stroke-width="8"/>` + bulbs(quad(a, c, b, 6), t + i * 0.3, 14);
  });
  s += `<path d="M150,-80 q60,30 40,110 q-10,40 30,70" fill="none" stroke="#3d6b3f" stroke-width="8"/>` + bulbs([{ x: 188, y: -10 }, { x: 205, y: 70 }], t, 14);
  // 頭上的星星（歪的）＋掛在嘴邊的彩球
  s += `<g transform="translate(40,-470) rotate(${(-18 + Math.sin(t * 6) * 4).toFixed(1)})"><path d="M0,-46 l13,28 l31,4 l-23,21 l6,31 l-27,-15 l-27,15 l6,-31 l-23,-21 l31,-4 Z" fill="#f3c64a" stroke="${INK}" stroke-width="6"/></g>`;
  s += `<path d="M-60,-235 q-6,26 -2,40" stroke="${INK}" stroke-width="4" fill="none"/><circle cx="-62" cy="-180" r="22" fill="#e2574c" stroke="${INK}" stroke-width="5"/>`;
  return local(o, s);
}
function cakePlate(p, k) {   // 朋友端來的一塊蛋糕
  if (k <= 0) return '';
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${k.toFixed(3)})"><ellipse cx="0" cy="0" rx="62" ry="15" fill="#fffaf0" stroke="${INK}" stroke-width="5"/>
    <path d="M-42,-6 L42,-6 L34,-52 Z" fill="#f6e0b5" stroke="${INK}" stroke-width="5"/><path d="M-42,-6 L34,-52" stroke="#f2a89f" stroke-width="9"/><path d="M-30,-14 H38" stroke="#fffaf0" stroke-width="6"/><circle cx="30" cy="-60" r="11" fill="#e2574c" stroke="${INK}" stroke-width="4"/></g>`;
}

// ---------------- 朋友 ＋ 小幕 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = 1, rot = Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 10, flipR = 10, y = FR.y;
  if (r > 2.9 && r < 13) { flipR = 10 + 30 * clamp((r - 2.9) / 0.2); rot = 3; }   // 伸手想幫忙
  if (r > 4.4 && r < 13) { lids = 0.4; flipR = 20; rot = -2; }   // 半信半疑
  if (t >= 13) { lids = t > CAKE + 0.9 ? 1 : 0; flipR = 10 + 62 * E.out(clamp((t - CAKE) / 0.3)); rot = 4; y -= 6 * laughAt(t, CAKE + 0.9); }
  lids = blink(r, [1.2, 8.1, 9.8], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x: FR.x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0, tail: Math.sin(r * 2.4) * 2 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = -1, rot = Math.sin(r * 1.3) * 1.5, squash = Math.sin(r * 2) * 0.01, flipL = 10, flipR = 10, mouth = 0, x = MU.x, y = MU.y;
  if (r < 13) {
    const pull = E.io(clamp((r - PULL[0]) / (PULL[1] - PULL[0])));
    flipR = 10 + 125 * pull; rot += -6 * (1 - Math.abs(2 * pull - 1)); look = r < 2.9 ? -0.4 : -1;
    if (r > BRAG - 0.1) {   // 小事一樁：抬頭、半瞇眼、另一手比讚
      lids = 0.45; flipL = 10 + 110 * E.back(clamp((r - BRAG + 0.1) / 0.25)); rot = -5; y -= 14 * hop(r, BRAG, 0.3);
    }
    if (r > SPIN[0]) { const u = clamp((r - SPIN[0]) / (SPIN[1] - SPIN[0])); look = 1; lids = 0; rot = 6 * Math.sin(u * Math.PI * 4); flipR = 135 - 60 * u; x += 30 * u; }
  } else {
    rot = Math.sin(t * 8) * 3; lids = 0.55; look = 0; flipL = 40; flipR = 40;
    if (t > NEWS()) { lids = 0; look = -1; mouth = 0.35; y -= 18 * (hop(t, NEWS() + 0.2, 0.3) + hop(t, NEWS() + 0.55, 0.3)); }
  }
  lids = blink(r, [1.6, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: Math.sin(r * 2.4) * 2 };
}
function NEWS() { return VO.cf2 + 0.8; }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let behind = tree(r), front = greenPenguin(f);
  if (r < 13) {
    const hand = finTip(m, 1, 110);
    const pulled = E.io(clamp((r - PULL[0]) / (PULL[1] - PULL[0])));
    front += box(r) + penguin(m);
    if (r > PULL[0]) front += lightString(hand, { x: BOX.x + 10, y: BOX.y - 70 }, 30 + 140 * (1 - pulled), r);
  } else {
    front += box(r) + penguin(m) + tangle(m, t) + sweatDrop(m, t, 13.2);
    front += cakePlate(finTip(f, 1, 120), E.back(clamp((t - CAKE) / 0.3)));
  }
  return frame2({ roomOpts: { time: [15, 0], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 3.85, en: 'Need some help?', text: '要幫忙嗎？' },
  { a: 3.88, b: 5.9, en: 'Piece of cake!', text: '小事一樁！' },
  { a: 13.73, b: 15, en: 'Want a piece of cake?', text: '要不要吃塊蛋糕？' },
];
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,1690) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    s += `<text y="-44" font-size="${Math.min(68, Math.round(1650 / Math.max(1, sb.en.length)))}" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.en}</text>`;
    s += `<text y="44" font-size="54" fill="#fffaf0" stroke="${INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.text}</text></g>`;
  }
  return s;
}
function card(t, a, b, inner, { w = 600, h = 260, x = 540, y = 330, tilt = -2, outAt = 0.25 } = {}) {
  if (t < a || t > b) return '';
  const k = clamp((t - a) / 0.3), out = clamp((b - t) / outAt);
  const sc = E.back(k) * (0.6 + 0.4 * out), o = Math.min(1, k * 3) * out;
  return `<g opacity="${o.toFixed(3)}" transform="translate(${x},${y}) rotate(${tilt}) scale(${sc.toFixed(3)})" font-family="${FONT}" text-anchor="middle">
    <rect x="${-w / 2 + 10}" y="${-h / 2 + 12}" width="${w}" height="${h}" rx="18" fill="${INK}" opacity=".18"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="18" fill="#fbf3e2" stroke="${INK}" stroke-width="6"/>
    <rect x="-80" y="${-h / 2 - 20}" width="160" height="38" rx="6" fill="${C.scarf}" opacity=".85" transform="rotate(3)"/>${inner}</g>`;
}
const fadeIn = (t, a, d = 0.2) => clamp((t - a) / d);
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Piece of <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">cake</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(84, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 小事一樁</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">字面：一塊蛋糕＝一口就解決</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 740, h, ...WORDCARD, outAt: 0.12 });
  }
  // 05：重播提問＋兩秒倒數條（不放英文、不放答案）
  if (t >= 11 && t < 13) {
    const left = clamp((13 - t) / 2);
    const inner = `<text y="-14" font-size="64" font-weight="bold" fill="${INK}">牠剛剛說了哪一句？</text>
      <rect x="-280" y="40" width="560" height="26" rx="13" fill="#eadcc0" stroke="${INK}" stroke-width="4"/>
      <rect x="-280" y="40" width="${(560 * left).toFixed(1)}" height="26" rx="13" fill="${C.scarf}" stroke="${INK}" stroke-width="4"/>`;
    s += card(t, 11, 13, inner, { w: 700, h: 210, x: 540, y: 330, tilt: -1.5, outAt: 0.08 });
  }
  // 06：揭曉，英文與中文同時出現，留到結束
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="80" font-size="54" fill="${INK}">小事一樁</text>`, { w: 740, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'piece of cake <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">一塊蛋糕</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">一口就吃掉＝超簡單</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const r = x => +(11 + (x - REP) / 0.9).toFixed(2);
  const ev = [['rustle', PULL[0], 1.4], ['jingle', 1.6], ['whoosh', BRAG], ['rustle', SPIN[0], 1.3], ['whoosh', 5.6], ['whoosh', 6.1],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['whoosh', r(BRAG)],
    ['reveal', 13.0], ['zoom', 13.05], ['sweat', 13.2], ['sparkle', CAKE], ['land', NEWS() + 0.35], ['land', NEWS() + 0.7], ['endchime', 14.7]];
  return { dur: DUR, events: ev, vo: VO, cuts: CUTS.map(f => f / FPS) };
}

module.exports = { sceneAt, overlaySVG, events, NF, FPS, CUTS };

if (require.main === module) (async () => {
  const mode = process.argv[2];
  fs.writeFileSync(path.join(__dirname, 'events.json'), JSON.stringify(events(), null, 1));
  if (mode === 'events') return;
  const out = process.argv[3], only = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
  fs.mkdirSync(out, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const t0 = Date.now();
  for (let i = 0; i < NF; i++) {
    if (only && !only.includes(i)) continue;
    const name = path.join(out, `f${String(i).padStart(4, '0')}`);
    if (mode === 'overlay') {
      await page.setContent(`<html><body style="margin:0;background:transparent">${overlaySVG(i)}</body></html>`);
      await page.screenshot({ path: name + '.png', omitBackground: true });
    } else {
      await page.setContent(`<html><body style="margin:0">${sceneAt(i)}</body></html>`);
      await page.screenshot({ path: name + '.jpg', type: 'jpeg', quality: 93 });
    }
  }
  console.log(mode, 'frames', only ? only.length : NF, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await browser.close();
})();
