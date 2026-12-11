// 英文日常 EP40《今天就到這，要說 Let's call it a day.》15 秒直式 Shorts（1080×1920，30fps）
// 跨年派對後半夜一點半，朋友掃地、小幕提垃圾袋，朋友：There's still so much to clean...，小幕：Let's call it a day!
// 揭曉：兩隻靠在一起在沙發上睡著，蓋著毯子；老同事接手打掃，關燈：Good night, guys.（諧音：靠一個 day）
//
// 用法：
//   node ep40_day.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep40_day.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep40_day.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 560], [0.867, 572]]), cy: 1280, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 派對後滿地彩紙和杯子
  B: t => ({ cx: track(t, [[0.867, 620], [3, 600]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 600, cy: 1000, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 690, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })
    : ({ cx: track(t, [[13, 600], [13.3, 500, 'io']]), cy: track(t, [[13, 1000], [13.3, 980, 'io']]), z: track(t, [[13, 1.7], [13.3, 1.35, 'io']]) }),
};
const VO = { cf1: 2.2, c01: 3.95, n01: 7.42, r01: 9.15, ct1: 13.75 };
const REP = 3.8;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 470, y: 1288 }, MU = { x: 700, y: 1295 }, S1 = { x: 230, y: 1048 }, S2 = { x: 450, y: 1048 }, TH = { x: 720, y: 1290 };
const DROP = [4.4, 4.8], YAWN = [5.2, 6.2];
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
function blanket(o) {   // 蓋在腿上的格子毯
  return local(o, `<path d="M-210,-120 Q0,-150 210,-120 L230,10 Q0,40 -230,10 Z" fill="#c94a3e" stroke="${INK}" stroke-width="8"/><path d="M-120,-134 L-130,25 M0,-140 L0,32 M120,-134 L130,25 M-220,-60 Q0,-80 220,-60" stroke="#9c352c" stroke-width="10" fill="none"/>`);
}
function mess() {   // 派對後的杯子和消氣的氣球
  return `<g><path d="M840,1330 l-8,-40 h34 l-8,40 Z" fill="#e2574c" stroke="${INK}" stroke-width="4" transform="rotate(80 845 1315)"/><path d="M360,1340 l-8,-40 h34 l-8,40 Z" fill="#5fa6d9" stroke="${INK}" stroke-width="4"/>
    <path d="M920,1300 q-30,-10 -24,-36 q8,-22 30,-10 q20,14 -6,46 Z" fill="#c98ae0" stroke="${INK}" stroke-width="4"/><path d="M920,1300 q10,20 -10,30" fill="none" stroke="${INK}" stroke-width="3"/></g>`;
}
function broom(o) {   // 朋友的掃把
  const p = finTip(o, -1, 100);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(-20 + (o.sweep || 0)).toFixed(1)})"><path d="M0,-120 L0,150" stroke="#8a5a38" stroke-width="12" stroke-linecap="round"/><path d="M-34,150 L34,150 L48,220 L-48,220 Z" fill="#e8c77a" stroke="${INK}" stroke-width="5"/><path d="M-20,160 l-6,56 M0,160 v58 M20,160 l6,56" stroke="#c4a35c" stroke-width="4"/></g>`;
}
function bag(p, rot) {   // 垃圾袋
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)})"><path d="M-10,0 q-60,30 -56,90 q4,40 66,40 q62,0 66,-40 q4,-60 -56,-90 Z" fill="#4f6b52" stroke="${INK}" stroke-width="5"/><path d="M-10,0 l-10,-16 M10,0 l10,-16" stroke="${INK}" stroke-width="5"/></g>`;
}
function zzz(t, x, y) {
  let s = '';
  for (let i = 0; i < 3; i++) { const u = ((t - 13) * 0.6 + i / 3) % 1; s += `<text x="${(x + 60 * u).toFixed(1)}" y="${(y - 90 * u).toFixed(1)}" font-family="${FONT}" font-size="${(40 + 24 * u).toFixed(0)}" font-weight="bold" fill="#6fa8c9" stroke="${INK}" stroke-width="4" paint-order="stroke" opacity="${(1 - u).toFixed(2)}">z</text>`; }
  return s;
}

// ---------------- 角色 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  if (t >= 13) return { x: S1.x, y: S1.y, pose: 'sit', sink: 1, rot: 14 + Math.sin(t * 1.5) * 1, squash: Math.sin(t * 2) * 0.012, lids: 1, look: 1, flipL: 8, flipR: 8, mouth: 0, tail: 0 };
  let lids = 0.4, look = 1, rot = Math.sin(r * 1.1) * 1, flipL = 60, flipR = 10, mouth = 0, sweep = 0;
  if (r < YAWN[0]) sweep = 18 * Math.sin(r * 6);   // 掃地
  if (r > VO.c01 + 0.5) { lids = 0.6; }
  if (r > YAWN[0] + 0.3) { lids = 0.8; mouth = r < YAWN[1] + 0.3 ? 0.5 * Math.sin(clamp((r - YAWN[0] - 0.3) / 1.0) * Math.PI) : 0; }
  lids = blink(r, [1.3, 8.1, 9.8], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x: FR.x, y: FR.y, pose: 'stand', rot, squash: 0, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, tail: 0, sweep };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  if (t >= 13) return { x: S2.x, y: S2.y, pose: 'sit', sink: 1, rot: -14 + Math.sin(t * 1.5 + 1) * 1, squash: Math.sin(t * 2 + 1) * 0.012, lids: 1, look: -1, flipL: 8, flipR: 8, mouth: 0, scarf: 'messy', tail: 0 };
  let lids = 0.55, look = -0.5, rot = Math.sin(r * 1.3) * 1.5, flipL = 10, flipR = 70, mouth = 0, y = MU.y, squash = 0;
  if (r > 1.0 && r < 2.0) { mouth = 0.4 * Math.sin((r - 1.0) * Math.PI); lids = 0.8; }   // 打呵欠
  if (r > VO.c01 - 0.1) { lids = 0.2; look = -1; flipL = 10 + 120 * E.back(clamp((r - VO.c01 + 0.1) / 0.2)); }
  if (r > DROP[0]) { flipR = 70 - 60 * clamp((r - DROP[0]) / 0.15); }
  if (r > YAWN[0]) { flipR = 150; flipL = 150; lids = 1; mouth = r < YAWN[1] ? 0.5 * Math.sin(clamp((r - YAWN[0]) / 1.0) * Math.PI) : 0; squash = -0.04 * Math.sin(clamp((r - YAWN[0]) / 1.0) * Math.PI); }   // 伸懶腰
  if (r > YAWN[1]) { flipR = 10; flipL = 10; lids = 0.7; }
  lids = blink(r, [2.6, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x: MU.x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}
function thAt(t) {
  const talk = mouthFrom('ct1', t);
  return { x: TH.x, y: TH.y, s: 0.62, pose: 'stand', rot: -3, squash: 0, lids: t > 14.4 ? 1 : 0.3, look: -1, flipL: 40, flipR: 10, mouth: talk > 0.05 ? talk : 0.1, scarf: 'on', tail: 0 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let behind = '', front = confettiFloor() + mess();
  if (t < 13) {
    front += greenPenguin(f) + broom(f) + penguin(m);
    const hp = finTip(m, 1, 100), u = clamp((r - DROP[0]) / (DROP[1] - DROP[0]));
    const bp = r < DROP[0] ? { x: hp.x, y: hp.y + 10 } : { x: hp.x + (MU.x + 130 - hp.x) * u, y: hp.y + 10 + (1240 - hp.y - 10) * E.io(u) };
    front += bag(bp, r < DROP[0] ? 0 : 30 * E.io(u));
  } else {
    behind += greenPenguin(f) + penguin(m) + blanket({ x: 340, y: 1120, s: 0.95, rot: 0 }) + zzz(t, 380, 760);
    const h = thAt(t);
    front += bluePenguin(h) + broom(Object.assign({ sweep: 0 }, h)) + bag({ x: 830, y: 1215 }, 10);
  }
  return frame2({ roomOpts: { time: t < 13 ? [1, 30] : [2, 10], note: null, lampOn: t < 13, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 2.18, b: 3.9, en: "There's still so much to clean...", text: '還有好多要收……' },
  { a: 3.93, b: 5.9, en: "Let's call it a day!", text: '今天就到這吧！' },
  { a: 13.73, b: 15, en: 'Good night, guys.', text: '晚安啦，你們。' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Let's call it a <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">day</tspan>.</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(70, -40)}<text y="44" font-size="54" fill="${INK}">＝ 今天就到這吧</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">結束今天的工作、收工</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 860, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(74, -6)}<text y="80" font-size="54" fill="${INK}">今天就到這吧</text>`, { w: 860, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'call it a day <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">靠一個 day</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">靠著靠著，今天就到這</text></g>`;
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
  const ev = [['rustle', 0.1, 1.9], ['yawn', 1.0], ['rustle', 2.3, 1.4], ['whoosh', VO.c01], ['bagthud', DROP[1]], ['stretch', YAWN[0]], ['yawn', YAWN[0] + 0.3],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['bagthud', r(DROP[1])],
    ['reveal', 13.0], ['snore', 13.2], ['endchime', 14.7]];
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
