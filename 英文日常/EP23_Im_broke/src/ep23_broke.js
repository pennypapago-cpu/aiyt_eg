// 英文日常 EP23《錢包空空，要說 I'm broke.》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP22 後面：要付可可的錢了，朋友把帳單推過來 Your turn!，小幕自信掏出錢包倒過來，只倒出一團灰和一隻飛蛾：I'm broke.
// 揭曉：小幕用力甩錢包，終於掉出一枚硬幣，彈一下滾走、掉下櫃台：I'm broke!
//
// 用法：
//   node ep23_broke.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep23_broke.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep23_broke.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frameCafe, penguin, W, H, C, INK, SW } = require('./scene');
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
  A: t => ({ cx: track(t, [[0, 520], [0.867, 532]]), cy: 1262, z: track(t, [[0, 3.3], [0.867, 3.45]]) }),   // 櫃台上的帳單
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: track(t, [[0.867, 1140], [3, 1160]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),
  C: () => ({ cx: 540, cy: 1150, z: 2.0 }),
  D: t => t < 13 ? ({ cx: 650, cy: 1110, z: track(t, [[7, 2.5], [11, 2.58]]) })
    : ({ cx: track(t, [[13, 650], [13.3, 560, 'io']]), cy: track(t, [[13, 1110], [13.3, 1160, 'io']]), z: track(t, [[13, 2.58], [13.3, 2.0, 'io']]) }),
};
const VO = { cf1: 3.15, c01: 4.7, n01: 7.42, r01: 9.15, c02: 14.15 };
const REP = 3.6;

// ---------------- 位置與動作時间 ----------------
const MU = { x: 700, y: 1352 }, FR = { x: 380, y: 1352 };
const WALLET_IN = 1.7, SLIDE = [3.05, 3.4], OPEN = 3.7, FLIP = [3.95, 4.15], SHAKE = [13.05, 13.5], COIN = [13.5, 13.72];
// 帳單：朋友推到小幕面前
function bill(t) {
  const k = t < 13 ? E.io(clamp((t - SLIDE[0]) / (SLIDE[1] - SLIDE[0]))) : 1, x = 470 + 120 * k;
  return `<g transform="translate(${x.toFixed(1)},1300) rotate(${(-6 + 4 * k).toFixed(1)})"><rect x="-48" y="-14" width="96" height="22" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>
    <path d="M-38,-6 h44 M-38,1 h30" stroke="#9a8a7a" stroke-width="3"/><text x="34" y="4" font-size="15" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="${INK}">$8</text></g>`;
}
function walletRot(t) {
  if (t < 13) return 180 * E.io(clamp((t - FLIP[0]) / (FLIP[1] - FLIP[0])));
  return 180 + (t < SHAKE[1] ? Math.sin((t - SHAKE[0]) * 40) * 22 : 0);
}
function wallet(p, rot, open, sc = 1) {
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})">`;
  s += `<rect x="-38" y="-26" width="76" height="52" rx="9" fill="#8a5a38" stroke="${INK}" stroke-width="5"/>`;
  if (open) s += `<path d="M-32,-26 q32,${-22 * open} 64,0" fill="#3a2a20" stroke="${INK}" stroke-width="4"/>`;
  else s += `<path d="M-38,-6 h76" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-6" r="6" fill="#f3c64a" stroke="${INK}" stroke-width="3"/>`;
  return s + '</g>';
}
function dust(p, t, t0) {   // 倒出一團灰
  const u = (t - t0) / 0.7; if (u < 0 || u > 1) return '';
  let s = `<g opacity="${(1 - u).toFixed(2)}" fill="#cfc6bb" stroke="${INK}" stroke-width="3">`;
  for (const [dx, r] of [[-22, 14], [0, 18], [24, 13]]) s += `<circle cx="${(p.x + dx * (1 + u)).toFixed(1)}" cy="${(p.y + 40 + 40 * u).toFixed(1)}" r="${(r * (0.6 + u)).toFixed(1)}"/>`;
  return s + '</g>';
}
function moth(t, p0, head) {   // 一隻飛蛾從錢包飛出來，繞著小幕的頭轉
  const t0 = FLIP[1] + 0.05; if (t < t0) return '';
  const u = t - t0; let x, y;
  if (u < 0.8) { const k = u / 0.8; x = p0.x + 40 * Math.sin(k * 7); y = p0.y + 30 - 140 * k; }
  else { const a = (u - 0.8) * 2.6; x = head.x + 110 * Math.cos(a) + 40 * Math.sin(u * 7); y = head.y - 30 + 50 * Math.sin(a) + 12 * Math.sin(u * 11); }
  const w = 0.3 + 0.7 * Math.abs(Math.sin(t * 30));
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})" stroke="${INK}" stroke-width="3">
    <ellipse cx="-14" cy="-4" rx="16" ry="${(13 * w).toFixed(1)}" fill="#bdb3a6" transform="rotate(-20,-14,-4)"/><ellipse cx="14" cy="-4" rx="16" ry="${(13 * w).toFixed(1)}" fill="#bdb3a6" transform="rotate(20,14,-4)"/>
    <ellipse cx="0" cy="0" rx="5" ry="12" fill="#6b625a"/><path d="M-2,-11 l-6,-9 M2,-11 l6,-9" fill="none"/></g>`;
}
function coin(t, p0) {   // 揭曉：用力甩，終於掉出一枚硬幣 → 彈一下 → 滾走、掉下櫃台
  if (t < COIN[0]) return '';
  let x, y, rot = 0;
  if (t < COIN[1]) { const k = (t - COIN[0]) / (COIN[1] - COIN[0]); x = p0.x; y = p0.y + 30 + (1290 - p0.y - 30) * k * k; }
  else if (t < 13.95) { const k = (t - COIN[1]) / 0.23; x = p0.x - 30 * k; y = 1290 - 40 * Math.sin(k * Math.PI); }
  else if (t < 14.5) { const k = (t - 13.95) / 0.55; x = p0.x - 30 - 260 * k; y = 1290; rot = -720 * k; }
  else { const k = (t - 14.5) / 0.3; if (k > 1) return ''; x = p0.x - 290 - 30 * k; y = 1290 + 300 * k * k; rot = -720; }
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(0)})"><ellipse rx="15" ry="15" fill="#f3c64a" stroke="${INK}" stroke-width="4"/><text y="6" font-size="16" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="#b07800">1</text></g>`;
}

// ---------------- 小幕（圍巾還沒拿回來）＋朋友（綠圍巾）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.25, look = -1, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.2) * 0.8, y = MU.y, squash = Math.sin(r * 2) * 0.008;
  const hold = r < 13 ? clamp((r - WALLET_IN) / 0.3) : 1;
  flipL = 8 + 64 * hold;
  if (r < 13) {
    if (r > WALLET_IN && r < 3.0) { lids = 0.1; rot -= 2; }   // 自信滿滿掏錢包
    if (r > FLIP[1]) { lids = 0; look = 0; y -= 10 * hop(r, FLIP[1] + 0.1); }
    if (r > 4.6) { const k = clamp((r - 4.6) / 0.4); lids = 0.55 * k; rot += 4 * k; squash += 0.03 * k; y += 10 * k; flipR = 8 - 4 * k; }   // 垂頭喪氣
  } else {
    lids = 0.2; rot = Math.sin(t * 1.2) * 0.8 + 4; y += 10;
    if (t < SHAKE[1]) { lids = 0.6; flipL = 72 + Math.sin((t - SHAKE[0]) * 40) * 12; y -= 4 * Math.abs(Math.sin(t * 40)); }
    if (t > COIN[1]) { lids = 0; look = -1; y = MU.y - 14 * hop(t, COIN[1]); }
    if (t > 14.1) { lids = 0.6; flipR = 8 + 80 * clamp((t - 14.1) / 0.2); rot = 6; }   // 崩潰
  }
  lids = blink(r, [1.2, 2.6, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  return { x: MU.x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'none', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (r < 13) {
    const push = track(r, [[SLIDE[0] - 0.1, 0], [SLIDE[0] + 0.05, 1], [SLIDE[1], 1], [SLIDE[1] + 0.2, 0]]);
    flipR = 8 + 45 * push; rot += 6 * push; lids = r > 3.0 && r < 3.9 ? 0.1 : lids;
    if (r > FLIP[1]) lids = 0;
    if (r > 5.0) lids = 0.55;
  } else {
    lids = t > COIN[1] ? 0 : 0.5;
    if (t > 14.3) lids = 1;
  }
  lids = blink(r, [1.0, 2.2, 7.9, 9.6], lids);
  const laugh = laughAt(t, 14.3, 0.6);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x: FR.x, y: y - 6 * laugh, rot, pose: 'stand', squash: squash + 0.03 * laugh, lids, look, flipL, flipR: flipR + 20 * laugh, mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const wp = finTip(m, -1, 110), head = toWorld(m, 0, -330);
  let mid = greenPenguin(f) + penguin(m);
  if (t >= 13) mid += sweatDrop(m, t, 14.25);
  let front = bill(r);
  if (r >= WALLET_IN) front += wallet(wp, walletRot(r), r >= OPEN ? clamp((r - OPEN) / 0.15) : 0, E.back(clamp((r - WALLET_IN) / 0.3)));
  front += dust(wp, r, FLIP[1]) + coin(r, wp) + moth(r, wp, head);
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.13, b: 4.1, en: 'Your turn!', text: '換你付囉！' },
  { a: 4.68, b: 6.3, en: "I'm broke.", text: '我沒錢了。' },
  { a: 14.13, b: 15, en: "I'm broke!", text: '我破產了啦！' },
];
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,1690) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    s += `<text y="-44" font-size="68" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.en}</text>`;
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I'm <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">broke</tspan>.</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(92, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(86, -40)}<text y="44" font-size="54" fill="${INK}">＝ 我沒錢了</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">口語：身上一毛都不剩</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(92, -6)}<text y="80" font-size="54" fill="${INK}">我沒錢了</text>`, { w: 700, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'broke <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">不肉可</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">沒錢吃不到肉，好可憐</text></g>`;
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
  const ev = [['rustle', 0.4, 0.4], ['rustle', WALLET_IN, 0.3], ['slide', SLIDE[0], SLIDE[1]], ['tap', SLIDE[1]], ['latch', OPEN], ['whoosh', FLIP[0]],
    ['poof', FLIP[1] + 0.02], ['flutter', FLIP[1] + 0.1], ['flutter', 5.2], ['sigh', 5.0],
    ['cardpop', 7.0], ['subpop', 7.15], ['flutter', 7.6], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['latch', r(OPEN)], ['poof', r(FLIP[1] + 0.02)],
    ['reveal', 13.0], ['rustle', SHAKE[0], 0.45], ['coin', COIN[1]], ['coin', 13.95], ['rustle', 13.95, 0.5], ['coin', 14.8], ['sweat', 14.25], ['endchime', 14.6]];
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
