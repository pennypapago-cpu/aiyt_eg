// 英文日常 EP39《晚到總比不到好，要說 Better late than never!》15 秒直式 Shorts（1080×1920，30fps）
// 已經過了十二點，老同事（藍圍巾）喘著氣衝進門：Sorry I'm late!，小幕：Better late than never!
// 揭曉：大家為他重新倒數一次：Three, two, one, Happy New Year!，彩紙落下
//
// 用法：
//   node ep39_late.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep39_late.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep39_late.js events                     只寫出音效事件 events.json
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

Object.assign(ENV, read('vo_third_env.json'));   // 老同事（Andrew）的嘴型
const CAM = {
  A: t => ({ cx: 790, cy: 540, z: track(t, [[0, 3.2], [0.867, 3.4]]) }),   // 時鐘：已經過了十二點
  B: t => ({ cx: track(t, [[0.867, 640], [3, 660]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 660, cy: 1000, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 640, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })
    : ({ cx: track(t, [[13, 640], [13.3, 640, 'io']]), cy: track(t, [[13, 1040], [13.3, 990, 'io']]), z: track(t, [[13, 2.37], [13.3, 1.5, 'io']]) }),
};
const VO = { ct1: 2.3, c01: 3.45, n01: 7.42, r01: 9.15, c02: 13.25 };
const REP = 3.3;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 410, y: 1288 }, MU = { x: 630, y: 1295 }, THD = { x: 1010, y: 1222 }, TH = { x: 850, y: 1292 };
const DOOR = [1.05, 1.3], RUN = [1.3, 2.2], PAT = [4.4, 5.6], NUMS = [13.3, 13.58, 13.86], HNY = 14.12;
const BLUE = '#5fa6d9', BLUE_DARK = '#3f7fae';
function bluePenguin(o) { return penguin(o).split(C.scarf).join(BLUE).split(C.scarfDark).join(BLUE_DARK); }
function partyHat(o) {
  return local(o, `<g transform="translate(20,-420) rotate(12)"><path d="M-70,10 L0,-170 L70,10 Z" fill="#5fa6d9" stroke="${INK}" stroke-width="8"/><path d="M-46,-50 L46,-50 M-24,-110 L24,-110" stroke="#f3c64a" stroke-width="14"/><circle cx="0" cy="-176" r="22" fill="#e2574c" stroke="${INK}" stroke-width="6"/></g>`);
}

function confettiFloor() {   // 地上剛撒完的彩紙
  let s = ''; const cs = ['#e2574c', '#f3c64a', '#5fa6d9', '#7cc06e'];
  for (let i = 0; i < 26; i++) { const x = 300 + ((i * 97) % 640), y = 1300 + ((i * 37) % 70); s += `<rect x="${x}" y="${y}" width="12" height="7" fill="${cs[i % 4]}" transform="rotate(${(i * 47) % 180} ${x} ${y})"/>`; }
  return s;
}
function confetti(t, t0) {   // 揭曉：彩紙從天而降
  if (t < t0) return '';
  let s = ''; const cs = ['#e2574c', '#f3c64a', '#5fa6d9', '#7cc06e', '#c98ae0'];
  for (let i = 0; i < 46; i++) { const u = t - t0 - (i % 7) * 0.04, x = 250 + ((i * 131) % 800) + 30 * Math.sin(u * 5 + i), y = 640 + u * (420 + (i % 5) * 60); if (u < 0) continue; s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="16" height="9" fill="${cs[i % 5]}" transform="rotate(${((i * 53 + u * 400) % 360).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
  return s;
}
function bigNum(t) {   // 揭曉：3、2、1 跳出來
  let s = '';
  const items = [['3', NUMS[0]], ['2', NUMS[1]], ['1', NUMS[2]]];
  for (const [n, a] of items) { const u = (t - a) / 0.28; if (u < 0 || u > 1) continue; const k = 0.6 + 0.6 * E.out(clamp(u * 2)); s += `<text x="640" y="1010" font-family="${FONT}" font-size="${(210 * k).toFixed(0)}" font-weight="bold" text-anchor="middle" fill="#f3c64a" stroke="${INK}" stroke-width="10" paint-order="stroke" opacity="${(1 - Math.max(0, u - 0.7) / 0.3).toFixed(2)}">${n}</text>`; }
  const k = E.back(clamp((t - HNY) / 0.3));
  if (k > 0) s += `<g transform="translate(640,905) scale(${k.toFixed(3)}) rotate(-3)" font-family="${FONT}" text-anchor="middle"><rect x="-260" y="-58" width="520" height="100" rx="16" fill="#c94a3e" stroke="${INK}" stroke-width="7"/><text y="14" font-size="50" font-weight="bold" fill="#fffaf0">HAPPY NEW YEAR</text></g>`;
  return s;
}
function pant(o, t) {   // 喘氣的白氣
  if (t < RUN[1] || t > 4.2) return '';
  const u = ((t - RUN[1]) * 2) % 1;
  return local(o, `<g opacity="${(1 - u).toFixed(2)}"><circle cx="${(-60 - 60 * u).toFixed(1)}" cy="${(-240 - 20 * u).toFixed(1)}" r="${(16 + 16 * u).toFixed(1)}" fill="#fffaf0" stroke="${INK}" stroke-width="4"/></g>`);
}

// ---------------- 三隻企鵝 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.4, look = 1, rot = Math.sin(r * 1.1) * 1, flipL = 10, flipR = 10, y = FR.y, mouth = 0;
  if (r > DOOR[0] && r < 13) { lids = 0; }
  if (r > PAT[0] && r < 13) { lids = 1; mouth = 0.2; rot = 3 * Math.sin(r * 5); }   // 點頭
  if (t >= 13) { lids = 0; flipL = 140 + 10 * Math.sin(t * 10); flipR = 20; mouth = mouthFrom('c02', t) * 0.8; if (t > HNY) { lids = 1; y -= 16 * hop(t, HNY, 0.3); flipR = 140; } }
  lids = blink(r, [2.6, 8.1, 9.8], lids);
  return { x: FR.x, y, pose: 'stand', rot, squash: 0, lids, look, flipL, flipR, mouth, tail: Math.sin(r * 2.4) * 2 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.4, look = -0.5, rot = Math.sin(r * 1.3) * 1.5, flipL = 10, flipR = 10, mouth = 0, y = MU.y;
  if (r < 13) {
    if (r > DOOR[0]) { look = 1; lids = 0; y -= 14 * hop(r, DOOR[0] + 0.05, 0.3); }
    if (r > VO.c01 - 0.1) { flipL = 130; rot = 3; }
    if (r > PAT[0]) { flipL = 10; flipR = 70 + 12 * Math.sin(r * 14); rot = 6; lids = 0.2; }   // 拍拍老同事
  } else { look = 1; lids = 0; flipL = 20; flipR = 140 + 10 * Math.sin(t * 10); if (t > HNY) { lids = 1; y -= 20 * hop(t, HNY, 0.3); flipL = 140; } }
  lids = blink(r, [1.7, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : mouthFrom('c02', t);
  return { x: MU.x, y, pose: 'stand', rot, squash: 0, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: Math.sin(r * 2.4) * 2 };
}
function thAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.5, look = -1, rot = 0, flipL = 10, flipR = 10, mouth = 0, x = TH.x, y = TH.y, s = 0.62, squash = 0, vis = true;
  if (r < 13) {
    if (r < DOOR[0] + 0.05) vis = false;
    const w = clamp((r - RUN[0]) / (RUN[1] - RUN[0]));
    x = THD.x + (TH.x - THD.x) * E.out(w); y = THD.y + (TH.y - THD.y) * E.out(w); s = 0.56 + 0.06 * E.out(w);
    if (r < RUN[1]) { y -= 14 * Math.abs(Math.sin(w * Math.PI * 4)); rot = -6; flipL = 60 + 40 * Math.sin(w * 20); flipR = 60 - 40 * Math.sin(w * 20); lids = 0; }
    if (r > RUN[1]) { squash = 0.04 * Math.sin((r - RUN[1]) * 12); lids = 0.6; rot = 8; flipL = 30; flipR = 30; }   // 彎腰喘氣
    if (r > PAT[0]) { lids = 1; rot = 0; squash = 0; mouth = 0.2; }
  } else { lids = 0; look = -1; flipL = 20; flipR = 20; if (t > HNY) { lids = 1; y -= 20 * hop(t, HNY + 0.05, 0.3); flipL = 140; flipR = 140; mouth = 0.3; } }
  lids = blink(r, [8.6], lids);
  const talk = t < 11 ? mouthFrom('ct1', t) : 0;
  return { x, y, s, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'on', tail: 0, vis };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t)), h = thAt(t);
  const door = r < 13 ? clamp((r - DOOR[0]) / (DOOR[1] - DOOR[0])) * (1 - clamp((r - 2.6) / 0.3)) : 0;
  let behind = '', front = confettiFloor() + greenPenguin(f) + partyHat(f) + penguin(m) + partyHat(m);
  if (h.vis) { const hh = bluePenguin(h) + (t >= 13 ? partyHat(h) : '') + pant(h, r) + (r < 13 ? sweatDrop(h, r, RUN[1] + 0.1) : ''); if (r < RUN[0] + 0.3) behind += hh; else front += hh; }
  if (t >= 13) front += confetti(t, HNY) + bigNum(t);
  return frame2({ roomOpts: { time: [0, 3], note: null, lampOn: true, doorOpen: door, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 2.28, b: 3.3, en: "Sorry I'm late!", text: '抱歉我遲到了！' },
  { a: 3.43, b: 5.6, en: 'Better late than never!', text: '晚到總比不到好！' },
  { a: 13.23, b: 15, en: 'Three, two, one, Happy New Year!', text: '三、二、一，新年快樂！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Better <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">late</tspan> than never!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(64, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(64, -40)}<text y="44" font-size="54" fill="${INK}">＝ 晚到總比不到好</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">安慰遲到的人：來了就好</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 930, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(64, -6)}<text y="80" font-size="54" fill="${INK}">晚到總比不到好</text>`, { w: 930, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'late <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">累特</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">累到特別晚才到，來了就好！</text></g>`;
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
  const ev = [['tick', 0.2], ['tick', 0.7], ['latch', DOOR[0] - 0.05], ['creak', DOOR[0]], ['fstep', 1.45], ['fstep', 1.7], ['fstep', 1.95], ['fstep', 2.2], ['sigh', 2.5], ['tap', PAT[0] + 0.1], ['tap', PAT[0] + 0.5], ['tap', PAT[0] + 0.9],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['zoom', 13.05], ['tagpop', NUMS[0]], ['tagpop', NUMS[1]], ['tagpop', NUMS[2]], ['poof', HNY], ['sparkle', HNY + 0.05], ['land', HNY + 0.3], ['endchime', 14.7]];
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
