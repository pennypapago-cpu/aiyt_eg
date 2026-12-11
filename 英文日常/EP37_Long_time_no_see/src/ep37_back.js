// 英文日常 EP37《好久不見，要說 Long time no see!》15 秒直式 Shorts（1080×1920，30fps）
// 回到咖啡店，戴草帽的老同事（藍圍巾）旅行回來：Hey, guys! I'm back!，小幕：Long time no see!，衝過去抱
// 揭曉：小知識板 long time＝好久、no see＝不見（據說是中文「好久不見」直譯來的），老同事：I missed you!
//
// 用法：
//   node ep37_back.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep37_back.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep37_back.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 640], [0.867, 646]]), cy: 1190, z: track(t, [[0, 3.1], [0.867, 3.25]]) }),   // 小幕擦杯子
  B: t => ({ cx: track(t, [[0.867, 600], [3, 620]]), cy: track(t, [[0.867, 1140], [3, 1150]]), z: track(t, [[0.867, 1.9], [3, 1.97]]) }),
  C: () => ({ cx: 640, cy: 1150, z: 2.0 }),
  D: t => t < 13 ? ({ cx: 650, cy: 1110, z: track(t, [[7, 2.5], [11, 2.58]]) })
    : ({ cx: track(t, [[13, 650], [13.3, 700, 'io']]), cy: track(t, [[13, 1110], [13.3, 1120, 'io']]), z: track(t, [[13, 2.58], [13.3, 2.0, 'io']]) }),
};
const VO = { ct1: 0.95, c01: 3.3, n01: 7.42, r01: 9.15, ct2: 13.75 };
const REP = 3.2;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 330, y: 1352 }, MU = { x: 640, y: 1352 }, TH0 = { x: 1200, y: 1352 }, TH = { x: 880, y: 1352 };
const ENTER = [0.9, 1.9], TURN = 2.2, RUN = [4.2, 4.6], HUG = 4.6;
const BLUE = '#5fa6d9', BLUE_DARK = '#3f7fae';
function bluePenguin(o) { return penguin(o).split(C.scarf).join(BLUE).split(C.scarfDark).join(BLUE_DARK); }
function strawHat(o) {   // 老同事剛旅行回來：草帽
  return local(o, `<g transform="translate(0,-430) rotate(-8)"><ellipse cx="0" cy="18" rx="170" ry="34" fill="#e8c77a" stroke="${INK}" stroke-width="8"/><path d="M-90,18 q0,-110 90,-110 q90,0 90,110 Z" fill="#e8c77a" stroke="${INK}" stroke-width="8"/><path d="M-88,-6 q88,26 176,0" fill="none" stroke="#c94a3e" stroke-width="18"/></g>`);
}
function mugCloth(o, t) {   // 小幕手上的杯子和抹布
  const p = finTip(o, 1, 110);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(Math.sin(t * 10) * 6).toFixed(1)})"><path d="M-26,-40 h52 v50 q0,18 -26,18 q-26,0 -26,-18 Z" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><path d="M26,-28 q22,0 22,16 q0,16 -22,16" fill="none" stroke="${INK}" stroke-width="5"/>
    <path d="M-34,-14 q20,-16 44,0 q14,12 0,30 q-30,8 -44,-6 Z" fill="#8fc1e0" stroke="${INK}" stroke-width="4"/></g>`;
}
function hearts(t, t0, x, y) {
  let s = '';
  for (let i = 0; i < 3; i++) { const u = (t - t0 - i * 0.35) / 1.2; if (u < 0 || u > 1) continue; s += `<path transform="translate(${(x + (i - 1) * 50 + Math.sin(u * 6 + i) * 12).toFixed(1)},${(y - 160 * u).toFixed(1)}) scale(${(0.8 + 0.4 * u).toFixed(2)})" d="M0,10 C-26,-8 -18,-30 0,-18 C18,-30 26,-8 0,10 Z" fill="#e2574c" stroke="${INK}" stroke-width="4" opacity="${(1 - u * u).toFixed(2)}"/>`; }
  return s;
}
function mapBoard(t) {   // 揭曉：英文逐字對中文
  const k = E.back(clamp((t - 13.15) / 0.35)); if (k <= 0) return '';
  return `<g transform="translate(700,1345) scale(${k.toFixed(3)}) rotate(-2)" font-family="${FONT}" text-anchor="middle"><rect x="-150" y="-62" width="300" height="124" rx="12" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><rect x="-24" y="-74" width="48" height="16" fill="#f3c64a" opacity=".8"/>
    <text x="-70" y="-14" font-size="28" font-weight="bold" fill="${INK}">long time</text><text x="72" y="-14" font-size="28" font-weight="bold" fill="${INK}">no see</text>
    <text x="-70" y="32" font-size="34" font-weight="bold" fill="#c94a3e">好久</text><text x="72" y="32" font-size="34" font-weight="bold" fill="#c94a3e">不見</text>
    <path d="M-70,-4 v8 M72,-4 v8" stroke="${INK}" stroke-width="3"/></g>`;
}

// ---------------- 三隻企鵝 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, mouth = 0;
  if (r > TURN) { lids = 0; flipR = 8 + 120 * clamp((r - TURN - 0.4) / 0.2) + (r > TURN + 0.6 ? 14 * Math.sin(r * 12) : 0); }   // 揮手
  if (r > 5.2 && r < 13) { flipR = 8; lids = 1; mouth = 0.2; }
  if (t >= 13) { lids = 1; flipR = 8; mouth = 0.2; y -= 4 * laughAt(t, 13.5); }
  lids = blink(r, [1.4, 8.1, 9.8], lids);
  return { x: FR.x, y, rot, pose: 'stand', squash: 0, lids, look, flipL, flipR, mouth, tail: 0 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.4, look = -0.3, mouth = 0, flipL = 8, flipR = 70, rot = Math.sin(r * 1.2) * 0.8, x = MU.x, y = MU.y, squash = 0;
  if (r < 13) {
    if (r > TURN) { look = 1; lids = 0; flipR = 8; y -= 18 * hop(r, TURN, 0.3); }   // 轉頭，嚇一跳
    if (r > VO.c01 - 0.1) { flipL = 140; flipR = 140; y -= 16 * hop(r, VO.c01, 0.3); squash = -0.03; }
    if (r > RUN[0]) { const u = E.io(clamp((r - RUN[0]) / (RUN[1] - RUN[0]))); x = MU.x + 50 * u; }
    if (r > HUG) { flipL = 120; flipR = 120; lids = 1; rot = 8; mouth = 0.2; }
  } else { x = MU.x + 50; flipL = 120; flipR = 120; lids = 1; rot = 8 + 3 * Math.sin(t * 5); mouth = 0.2; }
  lids = blink(r, [1.0, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}
function thAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = -1, mouth = 0, flipL = 8, flipR = 8, rot = 0, x = TH.x, y = TH.y;
  if (r < 13) {
    const w = clamp((r - ENTER[0]) / (ENTER[1] - ENTER[0])); x = TH0.x + (TH.x - TH0.x) * E.out(w);
    if (r < ENTER[1]) { y -= 12 * Math.abs(Math.sin(w * Math.PI * 4)); rot = -4 * Math.sin(w * Math.PI * 4); }
    if (r > ENTER[1]) { flipL = 140 + 12 * Math.sin(r * 12); }   // 揮手
    if (r > HUG - 0.2) { flipL = 120; flipR = 120; lids = 1; rot = -8; mouth = 0.2; x = TH.x - 30; }
  } else { x = TH.x - 30; flipL = 120; flipR = 120; lids = t > VO.ct2 + 0.6 ? 1 : 0; rot = -8 - 3 * Math.sin(t * 5); }
  lids = blink(r, [2.6, 8.6], lids);
  const talk = Math.max(t < 11 ? mouthFrom('ct1', t) : 0, mouthFrom('ct2', t));
  return { x, y, rot, pose: 'stand', squash: 0, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'on', tail: 0 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t)), h = Object.assign({ s: 0.62 }, thAt(t));
  let mid = greenPenguin(f) + bluePenguin(h) + strawHat(h) + penguin(m);
  if (r < TURN) mid += mugCloth(m, r);
  let front = '';
  if (r > HUG && r < 13) front += hearts(r, HUG + 0.1, 760, 1060);
  if (t >= 13) front += hearts(t, 13.2, 760, 1060) + mapBoard(t);
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 0.93, b: 3.1, en: "Hey, guys! I'm back!", text: '嘿！我回來了！' },
  { a: 3.28, b: 5.3, en: 'Long time no see!', text: '好久不見！' },
  { a: 13.73, b: 15, en: 'I missed you!', text: '好想你們！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Long time no <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">see</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(78, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(74, -40)}<text y="44" font-size="54" fill="${INK}">＝ 好久不見！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">據說是中文「好久不見」直譯來的</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 800, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(78, -6)}<text y="80" font-size="54" fill="${INK}">好久不見！</text>`, { w: 800, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'no see <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">不見</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">逐字：long time 好久，no see 不見</text></g>`;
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
  const ev = [['rustle', 0, 0.8], ['jingle', 0.75], ['fstep', 1.05], ['fstep', 1.3], ['fstep', 1.55], ['fstep', 1.8], ['whoosh', TURN], ['clink', TURN + 0.05], ['sparkle', VO.c01 + 0.2], ['step', 4.3], ['flop', HUG], ['flutter', HUG + 0.2],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['flop', r(HUG)],
    ['reveal', 13.0], ['zoom', 13.05], ['notepop', 13.2], ['sparkle', 13.3], ['endchime', 14.7]];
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
