// 英文日常 EP24《朋友請客，要說 I owe you one.》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP23 後面：小幕沒錢，朋友掏出綠錢包把零錢放上帳單 I got this.，小幕感動舉起一隻翅膀 Thanks! I owe you one.
// 揭曉：朋友拉開一長條「小幕欠我」記帳單，補上第十筆：You owe me ten!
//
// 用法：
//   node ep24_owe.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep24_owe.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep24_owe.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 540], [0.867, 548]]), cy: 1262, z: track(t, [[0, 3.3], [0.867, 3.45]]) }),   // 帳單特寫，零錢放上去
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: track(t, [[0.867, 1140], [3, 1160]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),
  C: () => ({ cx: 540, cy: 1150, z: 2.0 }),
  D: t => t < 13 ? ({ cx: 650, cy: 1110, z: track(t, [[7, 2.5], [11, 2.58]]) })
    : ({ cx: track(t, [[13, 650], [13.3, 520, 'io']]), cy: track(t, [[13, 1110], [13.3, 1170, 'io']]), z: track(t, [[13, 2.58], [13.3, 1.95, 'io']]) }),
};
const VO = { cf1: 3.1, c01: 3.95, c03: 4.45, n01: 7.42, r01: 9.15, cf2: 13.95 };
const REP = 3.9;

// ---------------- 位置與動作時間 ----------------
const MU = { x: 700, y: 1352 }, FR = { x: 380, y: 1352 };
const WALLET_IN = 1.3, COINS = [0.25, 0.5, 2.2], PAT = 3.3, ONE = [4.4, 4.6], SCROLL = [13.1, 13.6], MARK = 14.35;
function bill() {
  return `<g transform="translate(560,1300) rotate(-2)"><rect x="-48" y="-14" width="96" height="22" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>
    <path d="M-38,-6 h44 M-38,1 h30" stroke="#9a8a7a" stroke-width="3"/><text x="34" y="4" font-size="15" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="${INK}">$8</text></g>`;
}
function coins(t) {   // 一枚一枚放上帳單（A 鏡、B 鏡各放幾枚）
  let s = '';
  [[0.25, 548, 0], [0.5, 572, 0], [2.2, 560, -12]].forEach(([t0, x, dy]) => {
    const k = clamp((t - t0) / 0.18); if (k <= 0) return;
    const y = 1280 + dy - 40 * (1 - E.out(k));
    s += `<g transform="translate(${x},${y.toFixed(1)})"><ellipse rx="15" ry="6" fill="#f3c64a" stroke="${INK}" stroke-width="3.5"/><path d="M-15,0 v6 a15,6 0 0 0 30,0 v-6" fill="#d9a62a" stroke="${INK}" stroke-width="3.5"/></g>`;
  });
  return s;
}
function greenWallet(p, k) {
  if (k <= 0) return '';
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${E.back(k).toFixed(3)})"><rect x="-36" y="-24" width="72" height="48" rx="9" fill="${GREEN}" stroke="${INK}" stroke-width="5"/><path d="M-36,-5 h72" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-5" r="6" fill="#f3c64a" stroke="${INK}" stroke-width="3"/></g>`;
}
function heart(t, t0, x, y) {   // 道謝的小愛心
  const u = (t - t0) / 0.9; if (u < 0 || u > 1) return '';
  return `<path transform="translate(${x},${(y - 60 * u).toFixed(1)}) scale(${(0.6 + 0.6 * E.back(Math.min(1, u * 3))).toFixed(3)})" d="M0,10 C-22,-6 -14,-24 0,-12 C14,-24 22,-6 0,10 Z" fill="#f2a89f" stroke="${INK}" stroke-width="3.5" opacity="${Math.min(1, (1 - u) * 3).toFixed(2)}"/>`;
}
function scroll(t, tip) {   // 揭曉：朋友拉開一長條「小幕欠我」記帳單，上面畫滿正字
  if (t < SCROLL[0]) return '';
  const k = E.out(clamp((t - SCROLL[0]) / (SCROLL[1] - SCROLL[0]))), h = 40 + 330 * k, x = tip.x - 70, y = tip.y - 10, w = 150;
  let s = `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h.toFixed(1)}" fill="#fffaf0" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="${(x - 8).toFixed(1)}" y="${(y - 14).toFixed(1)}" width="${w + 16}" height="22" rx="10" fill="#d9c3a8" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="${(x - 8).toFixed(1)}" y="${(y + h - 8).toFixed(1)}" width="${w + 16}" height="22" rx="10" fill="#d9c3a8" stroke="${INK}" stroke-width="5"/>`;
  if (k > 0.25) s += `<text x="${(x + w / 2).toFixed(1)}" y="${(y + 40).toFixed(1)}" font-size="26" font-weight="bold" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${INK}">小幕欠我</text>`;
  const rows = Math.floor((h - 70) / 58);
  for (let i = 0; i < Math.min(rows, 5); i++) {
    const cy = y + 72 + i * 58, n = i < 1 ? 5 : i === 1 ? 4 : 0;
    if (i >= 2) continue;
    for (let j = 0; j < Math.min(n, 4); j++) s += `<path d="M${(x + 34 + j * 18).toFixed(1)},${(cy - 18).toFixed(1)} v36" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    if (n === 5) s += `<path d="M${(x + 24).toFixed(1)},${(cy + 14).toFixed(1)} L${(x + 102).toFixed(1)},${(cy - 14).toFixed(1)}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  }
  // 14.35 秒補上第十筆（第二組的斜線，紅筆）
  if (rows >= 2) { const cy = y + 72 + 58, u = clamp((t - MARK) / 0.15); if (u > 0) s += `<path d="M${(x + 24).toFixed(1)},${(cy + 14).toFixed(1)} L${(x + 24 + 78 * u).toFixed(1)},${(cy + 14 - 28 * u).toFixed(1)}" stroke="#d24b3a" stroke-width="6" stroke-linecap="round"/>`; }
  return s + '</g>';
}

// ---------------- 小幕（還沒拿回圍巾）＋朋友（綠圍巾）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.4, look = -1, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.2) * 0.8 + 2, y = MU.y, squash = Math.sin(r * 2) * 0.008;
  if (r < 13) {
    if (r < 3.0) { lids = 0.45; flipL = 8 + 10 * Math.sin(r * 4); }   // 不好意思
    if (r > 3.85) { lids = 0.05; rot = Math.sin(r * 1.2) * 0.8 - 3; y -= 12 * hop(r, 3.9); }
    const one = track(r, [[ONE[0], 0], [ONE[1], 1, 'out'], [6.3, 1], [6.6, 0]]);
    flipR = 8 + 150 * one;   // 舉起一隻翅膀：一次
  } else {
    lids = 0.1; flipR = 8;
    if (t > 13.6) { lids = 0; y -= 14 * hop(t, 13.6); }
    if (t > 14.1) { lids = 0.5; flipR = 8 + 140 * clamp((t - 14.1) / 0.2) + Math.sin(t * 16) * 8; rot = -3; }   // 抓頭
  }
  lids = blink(r, [1.0, 2.5, 8.3, 10.0], lids);
  const talk = t < 11 ? Math.max(mouthFrom('c01', t), mouthFrom('c03', t)) : 0;
  return { x: MU.x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'none', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (r < 13) {
    const put = Math.max(track(r, [[0, 1], [0.6, 1], [0.8, 0]]), track(r, [[WALLET_IN, 0], [WALLET_IN + 0.2, 1], [2.4, 1], [2.7, 0]]));
    flipR = 8 + 40 * put; rot += 5 * put;
    if (r > 3.0) { lids = 0.15; const k = track(r, [[PAT, 0], [PAT + 0.15, 1], [3.8, 1], [3.95, 0]]); flipR = 8 + 30 * k; rot -= 2 * k; }   // 拍拍胸口：我來
    if (r > 4.6) lids = 0.2;
  } else {
    flipR = 8 + 150 * track(t, [[SCROLL[0] - 0.05, 0], [SCROLL[0] + 0.15, 1, 'out']]);
    lids = t > 13.7 ? 0.05 : 0.3;
    flipL = 8 + 60 * track(t, [[14.2, 0], [14.35, 1], [14.5, 0.6]]);   // 拿筆畫一筆
    if (t > 14.6) lids = 1;
  }
  lids = blink(r, [1.7, 2.3, 7.9, 9.6], lids);
  const laugh = laughAt(t, 14.6);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x: FR.x, y: y - 5 * laugh, rot, pose: 'stand', squash: squash + 0.02 * laugh, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let mid = greenPenguin(f) + penguin(m);
  if (t >= 13) mid += sweatDrop(m, t, 14.2);
  let front = bill() + coins(r);
  if (r < 13) front += greenWallet(finTip(f, 1, 105), track(r, [[WALLET_IN, 0], [WALLET_IN + 0.25, 1], [2.6, 1], [2.85, 0]]));
  if (r < 13) front += heart(r, 4.0, MU.x - 20, 1110) + heart(r, 4.3, MU.x + 40, 1090);
  if (t >= 13) front += scroll(t, finTip(f, 1, 120));
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 3.85, en: 'I got this.', text: '我來付。' },
  { a: 3.93, b: 6.3, en: 'Thanks! I owe you one.', text: '謝啦！欠你一次。' },
  { a: 13.93, b: 15, en: 'You owe me ten!', text: '你已經欠我十次了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">owe you one</tspan>.</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(74, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(70, -40)}<text y="44" font-size="54" fill="${INK}">＝ 我欠你一次（人情）</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">別人幫忙或請客時說，表示會還</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 760, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(74, -6)}<text y="80" font-size="54" fill="${INK}">我欠你一次（人情）</text>`, { w: 760, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'owe you one <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">歐優萬</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">我欠你一萬！</text></g>`;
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
  const ev = [['coin', COINS[0] + 0.15], ['coin', COINS[1] + 0.15], ['rustle', WALLET_IN, 0.3], ['latch', WALLET_IN + 0.5], ['coin', COINS[2] + 0.15], ['tap', PAT], ['tap', PAT + 0.2],
    ['notepop', 4.0], ['rustle', ONE[0], 0.25],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['notepop', r(4.0)],
    ['reveal', 13.0], ['unroll', SCROLL[0]], ['peel', MARK], ['sweat', 14.2], ['endchime', 14.6]];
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
