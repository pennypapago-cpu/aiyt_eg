// 英文日常 EP26《踩到積木，要說 Ouch!》15 秒直式 Shorts（1080×1920，30fps）
// 第二批開始：兩隻回到小幕家客廳（frame2）。小幕開門走進來，一腳踩到地毯上的積木，痛到單腳跳 Ouch!，朋友在門口 Careful!
// 揭曉：小幕單腳跳開又踩到第二顆積木，朋友衝過來也踩到第三顆，兩隻一起 Ouch!
//
// 用法：
//   node ep26_ouch.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep26_ouch.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep26_ouch.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 640], [0.867, 646]]), cy: 1250, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 地毯上的積木
  B: t => ({ cx: track(t, [[0.867, 760], [3, 740]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),      // 客廳全景，開門回家
  C: () => ({ cx: 800, cy: 1010, z: 1.45 }),
  D: t => t < 13 ? ({ cx: 660, cy: 1120, z: track(t, [[7, 2.35], [11, 2.42]]) })
    : ({ cx: track(t, [[13, 660], [13.3, 680, 'io']]), cy: track(t, [[13, 1120], [13.3, 1060, 'io']]), z: track(t, [[13, 2.42], [13.3, 1.6, 'io']]) }),
};
const VO = { c01: 3.42, cf1: 4.7, n01: 7.42, r01: 9.15, c02: 13.5, cf2: 13.85 };
const REP = 3.0;

// ---------------- 位置與動作時間 ----------------
const DOOR = { x: 1010, y: 1196 }, MU1 = { x: 640, y: 1300 }, MU2 = { x: 500, y: 1310 }, FR1 = { x: 1000, y: 1215 }, FR3 = { x: 790, y: 1295 };
const OPEN = [0.95, 1.3], WALK = [1.2, 3.25], STEP = 3.3, FR_IN = [2.3, 2.9], HOP2 = [13.15, 13.45], RUN = [13.35, 13.75];
const BLOCKS = [[MU1.x - 30, 1306, '#d24b3a'], [MU2.x - 30, 1316, '#4f86c6'], [FR3.x - 30, 1301, '#f3c64a'], [410, 1340, '#5f9e62'], [590, 1352, '#4f86c6'], [900, 1340, '#d24b3a']];
function block(x, y, col, sq = 0) {   // 玩具積木（有凸點）
  return `<g transform="translate(${x},${y}) scale(1,${(1 - sq).toFixed(3)})"><path d="M-20,-22 l8,-8 h32 l-8,8 Z" fill="${col}" stroke="${INK}" stroke-width="3.5" opacity=".85"/><rect x="-20" y="-22" width="32" height="24" rx="3" fill="${col}" stroke="${INK}" stroke-width="3.5"/><path d="M12,-22 l8,-8 v22 l-8,10 Z" fill="${col}" stroke="${INK}" stroke-width="3.5" opacity=".75"/>
    <ellipse cx="-8" cy="-27" rx="5" ry="2.5" fill="#fff" opacity=".6"/><ellipse cx="6" cy="-27" rx="5" ry="2.5" fill="#fff" opacity=".6"/></g>`;
}
function pain(x, y, t, t0) {   // 痛的爆線＋星星
  const u = (t - t0) / 0.6; if (u < 0 || u > 1) return '';
  let s = `<g transform="translate(${x},${y})" stroke="#d24b3a" stroke-width="7" stroke-linecap="round" opacity="${(1 - u * u).toFixed(2)}">`;
  for (let i = 0; i < 6; i++) { const a = -Math.PI + i * Math.PI / 5, r0 = 30 + 40 * u; s += `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0 * 0.7).toFixed(1)} l${(Math.cos(a) * 26).toFixed(1)},${(Math.sin(a) * 18).toFixed(1)}"/>`; }
  return s + '</g>';
}
function tear(o, t, t0) {
  const u = ((t - t0) % 0.6) / 0.6; if (t < t0) return '';
  return local(o, `<path transform="translate(-60,${-250 + 60 * u})" d="M0,-14 q10,14 0,22 q-10,-8 0,-22 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="3.5" opacity="${(1 - u).toFixed(2)}"/><path transform="translate(60,${-250 + 60 * ((u + 0.5) % 1)})" d="M0,-14 q10,14 0,22 q-10,-8 0,-22 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="3.5" opacity="${(1 - (u + 0.5) % 1).toFixed(2)}"/>`);
}
function hopping(t, t0, amp = 46) {   // 單腳跳：彈跳高度、左右晃
  const p = (t - t0) * 2.6; return { dy: -amp * Math.abs(Math.sin(p * Math.PI)), rot: 10 * Math.sin(p * Math.PI * 0.5) };
}

// ---------------- 小幕（黃圍巾回來了）＋朋友（綠圍巾）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x, y, lids = 0.2, look = -1, mouth = 0, flipL = 8, flipR = 8, rot = 0, squash = Math.sin(r * 2) * 0.008;
  if (r < WALK[0]) { x = DOOR.x; y = DOOR.y; }
  else if (r < WALK[1]) { const k = (r - WALK[0]) / (WALK[1] - WALK[0]); x = DOOR.x + (MU1.x - DOOR.x) * k; y = DOOR.y + (MU1.y - DOOR.y) * k - 10 * Math.abs(Math.sin(k * 14)); rot = 4 * Math.sin(k * 14); flipL = flipR = 12 + 8 * Math.sin(k * 14); lids = 0.15; }
  else if (r < STEP) { x = MU1.x; y = MU1.y; }
  else if (r < 13) {
    x = MU1.x; const h = hopping(r, STEP + 0.05), k = clamp((r - STEP) / 0.1);
    y = MU1.y + h.dy * k - 6; rot = h.rot * k; lids = 1; squash -= 0.06 * hop(r, STEP, 0.12);
    flipL = 8 + 120 * k + 20 * Math.sin(r * 20); flipR = 8 + 120 * k + 20 * Math.sin(r * 20 + 1);
    if (r > 5.6) { const e = clamp((r - 5.6) / 0.4); lids = 1 - 0.45 * e; }
  } else {
    if (t < HOP2[0]) { x = MU1.x; const h = hopping(t, 13); y = MU1.y + h.dy; rot = h.rot; }
    else if (t < HOP2[1]) { const k = (t - HOP2[0]) / (HOP2[1] - HOP2[0]); x = MU1.x + (MU2.x - MU1.x) * k; y = MU1.y + (MU2.y - MU1.y) * k - 70 * Math.sin(k * Math.PI); rot = -10; }
    else { x = MU2.x; const h = hopping(t, HOP2[1] + 0.1, 60); y = MU2.y + h.dy; rot = -h.rot; squash -= 0.08 * hop(t, HOP2[1], 0.12); }
    lids = t > HOP2[1] ? 1 : 0.6; flipL = 128 + 20 * Math.sin(t * 20); flipR = 128 + 20 * Math.sin(t * 20 + 1);
  }
  lids = blink(r, [0.5, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  const ouch = (r > STEP && r < 13) || t > HOP2[1] ? 0.25 : 0;
  return { x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : ouch, scarf: 'messy', tail: Math.sin(r * 2.2) * 3 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x = FR1.x, y = FR1.y, lids = 0.3, look = -1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, squash = Math.sin(r * 2.1 + 1) * 0.008, vis = 1;
  if (r < 13) {
    if (r < FR_IN[0]) vis = 0;
    else if (r < FR_IN[1]) { const k = (r - FR_IN[0]) / (FR_IN[1] - FR_IN[0]); y = DOOR.y + (FR1.y - DOOR.y) * k - 8 * Math.abs(Math.sin(k * 8)); }
    if (r > STEP + 0.1) { lids = 0.05; flipL = 8 + 40 * clamp((r - STEP - 0.1) / 0.2); }
    if (r > 4.6) { lids = 0.25; flipL = 8 + 60 * track(r, [[4.6, 0], [4.8, 1], [5.8, 1], [6.1, 0]]); }
  } else {
    if (t < RUN[0]) { lids = 0.25; }
    else if (t < RUN[1]) { const k = (t - RUN[0]) / (RUN[1] - RUN[0]); x = FR1.x + (FR3.x - FR1.x) * k; y = FR1.y + (FR3.y - FR1.y) * k - 12 * Math.abs(Math.sin(k * 9)); rot = -6; lids = 0.05; flipL = flipR = 40; }
    else { x = FR3.x; const h = hopping(t, RUN[1] + 0.05, 50); y = FR3.y + h.dy; rot = h.rot; lids = 1; flipL = 128 + 20 * Math.sin(t * 21); flipR = 128 + 20 * Math.sin(t * 21 + 2); squash -= 0.08 * hop(t, RUN[1], 0.12); }
  }
  lids = blink(r, [3.0, 8.0, 9.7], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : (t > RUN[1] ? 0.25 : 0), tail: Math.sin(r * 2.4) * 2, vis };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let front = BLOCKS.map(([x, y, c], i) => block(x, y, c, i === 0 && r > STEP && r < STEP + 0.15 ? 0.1 : 0)).join('');
  const peng = [[f.y, f.vis ? greenPenguin(f) : ''], [m.y + (r > STEP || t >= 13 ? 40 : 0), penguin(m)]].sort((a, b) => a[0] - b[0]).map(p => p[1]).join('');
  front += peng;
  if (r < 13) front += pain(MU1.x - 20, MU1.y - 10, r, STEP) + (r > STEP ? tear(m, r, STEP + 0.3) : '');
  else front += pain(MU2.x - 20, MU2.y - 10, t, HOP2[1]) + pain(FR3.x - 20, FR3.y - 10, t, RUN[1]) + tear(m, t, 13) + (t > RUN[1] ? tear(f, t, RUN[1] + 0.2) : '');
  const doorOpen = clamp((r - OPEN[0]) / (OPEN[1] - OPEN[0]));
  return frame2({ roomOpts: { time: [19, 30], note: null, lampOn: true, doorOpen, shoes: 'door', mat: 'none' }, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.4, b: 4.5, en: 'Ouch!', text: '好痛！' },
  { a: 4.68, b: 5.8, en: 'Careful!', text: '小心點！' },
  { a: 13.48, b: 13.83, en: 'Ouch!', text: '好痛！' },
  { a: 13.85, b: 15, en: 'Ouch!', text: '好痛！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Ouch</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="44" font-size="54" fill="${INK}">＝ 好痛！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">突然撞到、踩到時脫口而出</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 680, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="80" font-size="54" fill="${INK}">好痛！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Ouch <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">凹去</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">好痛！腳底凹下去了</text></g>`;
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
  const ev = [['latch', OPEN[0] - 0.05], ['creak', OPEN[0]], ['step', 1.4], ['step', 1.8], ['step', 2.2], ['step', 2.6], ['fstep', 2.5], ['step', 3.0], ['clink', STEP], ['thud', STEP + 0.02],
    ['land', 3.75], ['land', 4.13], ['land', 4.52], ['land', 4.9], ['land', 5.29], ['land', 5.67],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['clink', r(STEP)], ['thud', r(STEP + 0.02)],
    ['reveal', 13.0], ['clink', HOP2[1]], ['thud', HOP2[1] + 0.02], ['fstep', 13.45], ['fstep', 13.6], ['clink', RUN[1]], ['thud', RUN[1] + 0.02], ['land', 14.3], ['land', 14.68], ['endchime', 14.5]];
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
