// 英文日常 EP36《當然好啊，要說 You bet!》15 秒直式 Shorts（1080×1920，30fps）
// 朋友端來一盤聖誕餅乾：Want a cookie?，小幕跳起來比讚：You bet!，抓一塊大口嚼
// 揭曉：整盤只剩餅乾屑，小幕兩頰塞滿，朋友：All of them?!
//
// 用法：
//   node ep36_cookie.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep36_cookie.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep36_cookie.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 500], [0.867, 520]]), cy: 1120, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 一盤聖誕餅乾
  B: t => ({ cx: track(t, [[0.867, 600], [3, 580]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 580, cy: 1000, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 690, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })
    : ({ cx: track(t, [[13, 690], [13.3, 590, 'io']]), cy: track(t, [[13, 1040], [13.3, 1000, 'io']]), z: track(t, [[13, 2.37], [13.3, 1.6, 'io']]) }),
};
const VO = { cf1: 3.1, c01: 3.85, n01: 7.42, r01: 9.15, cf2: 13.7 };
const REP = 3.1;

// ---------------- 位置與動作時間 ----------------
const FR0 = { x: 250, y: 1288 }, FR = { x: 450, y: 1288 }, MU = { x: 700, y: 1295 }, TR = { x: 960, y: 1270 };
const WALK = [0.9, 2.6], OFFER = [2.9, 3.2], GRAB = [4.25, 4.55], MUNCH = [4.7, 6.6];
function star(p, k, rot = 0) {
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})"><path d="M0,-46 l13,28 l31,4 l-23,21 l6,31 l-27,-15 l-27,15 l6,-31 l-23,-21 l31,-4 Z" fill="#f3c64a" stroke="${INK}" stroke-width="6"/></g>`;
}
function tree(t, topStar) {   // 裝飾好的聖誕樹（揭曉前樹頂空著）
  let s = `<g transform="translate(${TR.x},${TR.y}) scale(0.85)"><path d="M-62,0 L-50,-70 H50 L62,0 Z" fill="#c4553f" stroke="${INK}" stroke-width="6"/><rect x="-18" y="-110" width="36" height="44" fill="#8a5a38" stroke="${INK}" stroke-width="5"/>`;
  [[-200, -100, 360], [-160, -270, 300], [-115, -420, 240]].forEach(([hw, by, h]) => { s += `<path d="M${hw},${by} Q0,${by + 26} ${-hw},${by} L0,${by - h} Z" fill="#4f8f53" stroke="${INK}" stroke-width="6"/>`; });
  [[-120, -140, '#e2574c'], [90, -170, '#5fa6d9'], [-60, -320, '#f3c64a'], [70, -360, '#e2574c'], [0, -520, '#5fa6d9'], [-140, -250, '#7cc06e'], [130, -280, '#f3c64a']].forEach(([x, y, c], i) => { s += `<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="${INK}" stroke-width="5" opacity="${(Math.floor(t * 3) + i) % 4 ? 1 : 0.7}"/>`; });
  s += `<path d="M-14,-648 l14,-14 l14,14" fill="none" stroke="${INK}" stroke-width="5"/>`;   // 空空的樹頂
  return s + '</g>' + (topStar > 0 ? star({ x: TR.x, y: TR.y - 0.85 * 700 }, 1.1 * E.back(topStar)) : '');
}
function cookie(x, y, k, kind) {   // 薑餅人 or 星星餅乾
  if (kind === 0) return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})"><path d="M0,-30 a12,12 0 1 1 0.1,0 M-8,-12 h16 l20,6 l-2,10 l-16,-4 l8,30 l-10,4 l-8,-18 l-8,18 l-10,-4 l8,-30 l-16,4 l-2,-10 Z" fill="#c98a4b" stroke="${INK}" stroke-width="4"/><circle cx="-4" cy="-32" r="2.5" fill="${INK}"/><circle cx="4" cy="-32" r="2.5" fill="${INK}"/><path d="M-6,0 h12" stroke="#fffaf0" stroke-width="3"/></g>`;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})"><path d="M0,-26 l8,16 l18,2 l-13,12 l4,18 l-17,-9 l-17,9 l4,-18 l-13,-12 l18,-2 Z" fill="#e0b062" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-2" r="5" fill="#e2574c"/></g>`;
}
function plate(p, n, crumbs) {   // 一盤餅乾；n＝剩幾塊
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><ellipse cx="0" cy="8" rx="92" ry="22" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="4" rx="64" ry="12" fill="none" stroke="#d8cdb8" stroke-width="3"/>`;
  const spots = [[-50, -8, 0], [0, -14, 1], [50, -8, 0], [-26, -34, 1], [26, -36, 0]];
  spots.slice(0, n).forEach(([x, y, k]) => { s += cookie(x, y, 1.05, k); });
  if (crumbs) [[-40, 2], [-10, 8], [22, 0], [48, 6], [5, -4]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="4" fill="#c98a4b"/>`; });
  return s + '</g>';
}
function stuffed(o, k, t) {   // 揭曉：兩頰塞滿餅乾、嘴邊餅乾屑
  if (k <= 0) return '';
  const w = 1 + 0.05 * Math.sin(t * 14);
  return local(o, `<g transform="scale(${k.toFixed(3)})"><ellipse cx="-100" cy="-180" rx="${(52 * w).toFixed(1)}" ry="44" fill="#fffaf0" stroke="${INK}" stroke-width="7"/><ellipse cx="100" cy="-180" rx="${(52 * w).toFixed(1)}" ry="44" fill="#fffaf0" stroke="${INK}" stroke-width="7"/>
    <ellipse cx="-104" cy="-172" rx="26" ry="14" fill="#f2a89f" opacity="0.8"/><ellipse cx="104" cy="-172" rx="26" ry="14" fill="#f2a89f" opacity="0.8"/>
    <circle cx="-40" cy="-185" r="7" fill="#c98a4b"/><circle cx="38" cy="-182" r="6" fill="#c98a4b"/><circle cx="10" cy="-168" r="5" fill="#c98a4b"/></g>`);
}
function crumbFly(o, t) {   // 嚼的時候噴出的餅乾屑
  if (t < MUNCH[0] || t > MUNCH[1]) return '';
  let s = '';
  for (let i = 0; i < 4; i++) { const u = ((t - MUNCH[0]) * 2.2 + i * 0.25) % 1, side = i % 2 ? 1 : -1; s += `<circle cx="${(side * (40 + 90 * u)).toFixed(1)}" cy="${(-215 - 60 * u + 140 * u * u).toFixed(1)}" r="7" fill="#c98a4b" opacity="${(1 - u).toFixed(2)}"/>`; }
  return local(o, s);
}

// ---------------- 朋友 ＋ 小幕 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = 1, rot = Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 75, flipR = 75, x = FR.x, y = FR.y, mouth = 0;
  if (r < 13) {
    const w = clamp((r - WALK[0]) / (WALK[1] - WALK[0])); x = r < WALK[1] ? FR0.x + (FR.x - FR0.x) * E.io(w) : FR.x;
    if (r < WALK[1] && r > WALK[0]) { y -= 10 * Math.abs(Math.sin(w * Math.PI * 5)); rot = 3 * Math.sin(w * Math.PI * 5); }
    if (r > OFFER[0]) { const u = E.out(clamp((r - OFFER[0]) / 0.3)); flipR = 75 - 15 * u; flipL = 75 - 60 * u; }
    if (r > GRAB[1]) lids = 0.15;
  } else {
    lids = 0; look = 1; flipL = 130 + 10 * Math.sin(t * 12); flipR = 60; squash = -0.04; y -= 14 * hop(t, VO.cf2 - 0.1, 0.25);
  }
  lids = blink(r, [1.8, 8.1, 9.8], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : mouthFrom('cf2', t);
  return { x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, tail: Math.sin(r * 2.4) * 2 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = -1, rot = Math.sin(r * 1.3) * 1.5, squash = Math.sin(r * 2) * 0.01, flipL = 10, flipR = 10, mouth = 0, x = MU.x, y = MU.y;
  if (r < 13) {
    if (r > 1.2) lids = 0;   // 聞到餅乾香
    if (r > VO.c01 - 0.1) { flipR = 10 + 110 * E.back(clamp((r - VO.c01 + 0.1) / 0.2)); y -= 20 * hop(r, VO.c01, 0.3); rot = -4; lids = 0; }
    if (r > GRAB[0]) { const u = E.io(clamp((r - GRAB[0]) / 0.3)) * (1 - E.io(clamp((r - GRAB[1] - 0.05) / 0.2))); flipL = 10 + 90 * u; }
    if (r > MUNCH[0] && r < MUNCH[1]) { mouth = 0.3 * Math.abs(Math.sin((r - MUNCH[0]) * 14)); lids = 1; squash = 0.03 * Math.sin((r - MUNCH[0]) * 14); flipR = 10; }
  } else {
    lids = 1; look = -1; flipL = 10; flipR = 110 + 10 * Math.sin(t * 6); rot = 6 * Math.sin(t * 7); mouth = 0;   // 點頭比讚，嘴巴塞滿
  }
  lids = blink(r, [1.0, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const pp = toWorld(f, 190, -150);
  let front = greenPenguin(f) + penguin(m);
  if (r < 13) {
    front += plate(pp, r < GRAB[1] ? 5 : 4, false);
    if (r > GRAB[0] && r < MUNCH[0]) {   // 一塊餅乾從盤子飛到嘴裡
      const u = E.io(clamp((r - GRAB[0]) / (MUNCH[0] - GRAB[0]))), a = { x: pp.x + 26, y: pp.y - 36 }, b = toWorld(m, 0, -215);
      front += cookie(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 40 * Math.sin(u * Math.PI), 1.1 * (1 - 0.4 * u), 0);
    }
    front += crumbFly(m, r);
  } else {
    front += plate(pp, 0, true) + stuffed(m, E.back(clamp((t - 13.1) / 0.3)), t);
  }
  return frame2({ roomOpts: { time: [17, 0], note: null, lampOn: true, doorOpen: 0, shoes: 'door', mat: 'none' }, behind: tree(r, 1), front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 3.8, en: 'Want a cookie?', text: '要吃餅乾嗎？' },
  { a: 3.83, b: 5.8, en: 'You bet!', text: '當然要！' },
  { a: 13.68, b: 15, en: 'All of them?!', text: '全部都吃了？！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">You <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">bet</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(96, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 當然！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">很肯定地答應，比 Yes 更熱情</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 700, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="80" font-size="54" fill="${INK}">當然！</text>`, { w: 700, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'You bet <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">優貝</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">你(you)跟我打賭(bet)都會輸：當然！</text></g>`;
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
  const ev = [['fstep', 1.1], ['fstep', 1.45], ['fstep', 1.8], ['fstep', 2.15], ['sparkle', 1.3], ['clink', OFFER[0] + 0.1], ['whoosh', GRAB[0]], ['gulp', MUNCH[0]], ['snap', MUNCH[0] + 0.3], ['snap', MUNCH[0] + 0.75], ['snap', MUNCH[0] + 1.2],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['whoosh', r(GRAB[0])],
    ['reveal', 13.0], ['zoom', 13.05], ['poof', 13.15], ['snap', 13.4], ['snap', 13.9], ['gulp', 14.4], ['endchime', 14.7]];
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
