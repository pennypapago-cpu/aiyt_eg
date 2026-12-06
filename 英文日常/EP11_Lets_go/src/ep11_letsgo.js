// 英文日常 EP11《出發堆雪人，該說 Let's go!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP10 後面，同一間咖啡廳。報名表兩格都蓋好了，兩隻喝完熱可可，朋友戴上毛帽問 Ready?
// 小幕舉翅膀喊 Let's go!，兩隻往右衝出畫面去堆雪人；教單字時小幕從右邊探頭回來
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep11_letsgo.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep11_letsgo.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep11_letsgo.js events                     只寫出音效事件 events.json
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
const CAM = {
  A: t => ({ cx: track(t, [[0, 530], [0.867, 524]]), cy: 1250, z: track(t, [[0, 3.6], [0.867, 3.75]]) }),   // 空杯放下
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: 1055, z: 1.95 }),          // 朋友戴毛帽
  C: () => ({ cx: 540, cy: 1045, z: 1.85 }),                                          // 雙人中景
  D: t => ({ cx: 720, cy: 1118, z: track(t, [[7, 2.6], [11, 2.66]]) }),             // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.62, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 700, y: 1352 };
const RAISE = 4.45, RUN = 4.9, REP = 4.55, PEEK = 6.45, PEEK_X = 836;   // 舉翅膀、開跑；重播 4.55–5.3；6.45 從右邊探頭回來
const STEP = 0.13;
function finTip(o, side = 1) {
  const s = o.s || 0.62, f = side > 0 ? o.flipR : o.flipL;
  const th = (18 + f) * Math.PI / 180, lx = side * (150 + 123 * Math.sin(th)), ly = -190 + 123 * Math.cos(th);
  const r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
const BOX2 = finTip({ x: MU.x, y: MU.y, flipL: 30, flipR: 8 }, -1), BOX1 = { x: BOX2.x - 60, y: BOX2.y };
// 跑步：x 往右加速，身體前傾、一蹬一蹬
function runPose(t, t0, x0, x1, dur) {
  const k = clamp((t - t0) / dur), x = x0 + (x1 - x0) * k * k;
  const on = t > t0 && t < t0 + dur, ph = (t - t0) / STEP;
  return { x, hop: on ? Math.abs(Math.sin(ph * Math.PI)) * 22 : 0, lean: on ? 9 + Math.sin(ph * Math.PI) * 4 : 0 };
}
function muWorld(t) {
  const up = track(t, [[RAISE, 0], [RAISE + 0.15, 1, 'out'], [RUN, 1], [RUN + 0.15, 0, 'io']]);
  const run = runPose(t, RUN, MU.x, 1320, 0.95);
  let x = run.x, y = MU.y - run.hop, rot = run.lean, flipL = t > RUN ? 46 : 8, flipR = 8 + 142 * up;
  if (t > RUN) flipR = Math.max(flipR, 46);
  // 6.45 探頭回來：從右邊滑進來、身體往左歪
  const peek = track(t, [[PEEK, 0], [PEEK + 0.45, 1, 'out']]);
  if (t >= PEEK) { x = 1320 + (PEEK_X - 1320) * peek; y = MU.y; rot = -12 * peek + track(t, [[PEEK + 0.45, 0], [PEEK + 0.6, 3, 'out'], [PEEK + 0.85, 0, 'io']]); flipL = 8 + 60 * peek; flipR = 8; }
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[RAISE, 0], [RAISE + 0.12, -0.05, 'out'], [RUN - 0.08, 0, 'io'], [RUN - 0.02, 0.06, 'out'], [RUN + 0.1, 0, 'io']]);
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io']]);
  lids = blink(t, [1.8, 2.9, 3.9, 8.6, 10.2], lids);
  const look = track(t, [[0, 0], [0.6, 0], [0.8, -0.6, 'io'], [1.5, -0.6], [1.7, -1, 'io'], [RUN - 0.1, -1], [RUN, 1, 'io'], [PEEK, 1], [PEEK + 0.3, -0.4, 'io'], [7.0, -0.4], [7.3, 0, 'io']]);
  return { x, y, rot, pose: 'stand', squash: sq, lids, look, flipL, flipR, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播舉翅膀→衝出去
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.lids = t < 13 ? blink(t, [12.3], 0) : blink(t, [13.7], 0);
  if (t >= 13) { const u = track(t, [[13.0, 0], [13.25, 1, 'out']]); m.flipL = 8 + 52 * (1 - u) + u * (120 + 18 * Math.sin((t - 13.25) * 2 * Math.PI * 2.2)); }   // 揭曉：揮翅膀招呼你一起來
  return m;
}
const footprint = (x, y, col) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})" fill="${col}" opacity=".92"><ellipse cx="0" cy="6" rx="9" ry="8"/><ellipse cx="-9" cy="-7" rx="4" ry="7" transform="rotate(-25,-9,-7)"/><ellipse cx="0" cy="-10" rx="4" ry="7"/><ellipse cx="9" cy="-7" rx="4" ry="7" transform="rotate(25,9,-7)"/></g>`;
// 報名表（EP10 蓋好的，兩格都有腳印）
function board() {
  const L = BOX1.x - 48, R = BOX2.x + 44, top = 1196, bot = 1310;
  let s = `<g font-family="DejaVu Sans" text-anchor="middle">`;
  s += `<path d="M${L},${bot} L${L + 6},${top} L${R - 6},${top} L${R},${bot} Z" fill="#fffdf6" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="${(L + R) / 2 - 22}" y="${top - 10}" width="44" height="16" rx="4" fill="#9aa3ad" stroke="${INK}" stroke-width="4"/>`;
  s += `<text x="${(L + R) / 2}" y="${top + 30}" font-size="17" font-weight="bold" fill="${INK}">SNOWMAN</text><text x="${(L + R) / 2}" y="${top + 50}" font-size="17" font-weight="bold" fill="${INK}">TEAM ☃</text>`;
  for (const bx of [BOX1, BOX2]) s += `<rect x="${(bx.x - 19).toFixed(1)}" y="${(bx.y - 19).toFixed(1)}" width="38" height="38" rx="4" fill="none" stroke="#8a7a6c" stroke-width="3" stroke-dasharray="6 4"/>`;
  return s + footprint(BOX1.x, BOX1.y, '#5f9e62') + footprint(BOX2.x, BOX2.y, C.scarf) + '</g>';
}
// 毛帽（紅色，白色毛球），跟著朋友頭頂
function hat(f, t) {
  const k = track(t, [[HAT, 0], [HAT + 0.28, 1, 'in']]);
  if (t < HAT - 0.01) return '';
  const s = f.s || 0.62, top = f.y - 415 * s * (1 - (f.squash || 0)), r = ((f.rot || 0)) * Math.PI / 180;
  const hx = f.x + Math.sin(r) * 415 * s, hy = top + (1 - Math.cos(r)) * 0 - (1 - k) * 220;
  return `<g transform="translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(${(f.rot || 0).toFixed(1)}) scale(${s})">
    <path d="M-118,40 C-118,-60 -60,-118 0,-118 C60,-118 118,-60 118,40 Z" fill="#c8473c" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M-60,-90 L-60,30 M-20,-112 L-20,30 M20,-112 L20,30 M60,-90 L60,30" stroke="#a9362d" stroke-width="6"/>
    <rect x="-128" y="18" width="256" height="48" rx="20" fill="#f3e6d2" stroke="${INK}" stroke-width="${SW}"/>
    <circle cx="0" cy="-128" r="30" fill="#fffaf0" stroke="${INK}" stroke-width="${SW}"/></g>`;
}

// ---------------- 喝完的空杯 ----------------
function cup(x, t) {
  const y = 1318 - track(t, [[0, 34], [0.4, 0, 'in']]);
  let s = `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">`;
  s += `<path d="M-30,-62 L31,-62 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<ellipse cx="0.5" cy="-62" rx="30" ry="7" fill="#d9c2a8" stroke="${INK}" stroke-width="3"/>`;
  return s + '</g>';
}
function counterStuff(t) { return cup(FR.x - 40, t) + cup(MU.x + 80, t - 0.1); }

function simTail(poseAt, t0, t1, init) {
  const dt = 1 / 240, out = [];
  let [a, v] = init || [0, 0];
  const sample = t => { const p = poseAt(t); return [p.rot + (p.sway || 0), p.x, p.squash]; };
  let prev = sample(t0), prev2 = sample(t0 - dt);
  for (let t = t0; t <= t1 + 1e-9; t += dt) {
    const cur = sample(t + dt);
    const rotAcc = (cur[0] - 2 * prev[0] + prev2[0]) / (dt * dt), xAcc = (cur[1] - 2 * prev[1] + prev2[1]) / (dt * dt), sqVel = (cur[2] - prev2[2]) / (2 * dt);
    const acc = -190 * a - 7 * v - 0.5 * rotAcc + 0.12 * xAcc - 260 * sqVel;
    v += acc * dt; a = clamp(a + v * dt, -32, 32);
    out.push([a, v]); prev2 = prev; prev = cur;
  }
  return { at: t => out[clamp(Math.round((t - t0) / dt), 0, out.length - 1)] };
}
const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(REP + 0.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(REP + t - 11)[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 380, y: 1352 };
const HAT = 1.15, FRUN = 5.12;   // 戴毛帽、跟著跑
function friendWorld(t) {
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io']]);
  lids = blink(t, [1.9, 2.7, 4.2], lids);
  const look = track(t, [[0, 0], [0.6, 0], [0.8, 1, 'io']]);
  // 1.0 舉雙翅把帽子往下戴；1.45 拉一下帽緣
  const don = track(t, [[0.95, 0], [1.1, 1, 'out'], [1.45, 1], [1.7, 0, 'io']]);
  const run = runPose(t, FRUN, FR.x, 1300, 1.0);
  const rot = t > FRUN ? run.lean : Math.sin(t * 1.3) + track(t, [[3.1, 0], [3.25, 5, 'out'], [3.7, 0, 'io']]);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[HAT + 0.26, 0], [HAT + 0.32, 0.06, 'out'], [HAT + 0.55, 0, 'io']]);
  const fl = t > FRUN ? 46 : 8 + 150 * don;
  return { x: run.x, y: FR.y - run.hop, rot, pose: 'stand', lids, look, squash: sq, flipL: fl, flipR: fl, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  return friendWorld(9);   // 已經跑出畫面
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
    return frameCafe({ t, mid: board() + greenPenguin(f) + hat(f, t >= 11 ? 9 : t) + penguin(m), front: counterStuff(t), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.1, en: 'Ready?', text: '準備好了嗎？' },
  { a: 4.57, b: 6.0, en: 'Let’s go!', text: '走吧！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Let’s go</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(96, 34)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 走吧！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">Let’s＝Let us，我們一起</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">走吧！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Let’s go <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">雷斯狗</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">雷斯狗衝出門：走囉！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const steps = (t0, n, pan) => Array.from({ length: n }, (_, i) => ['step', +(t0 + i * STEP).toFixed(3)]);
  const ev = [['mugthunk', 0.4], ['mugthunk', 0.5],
    ['rustle', 0.95, 0.4], ['flop', HAT + 0.28],
    ['rustle', RAISE, 0.2], ...steps(RUN + 0.05, 7), ...steps(FRUN + 0.05, 7), ['whoosh', RUN + 0.3],
    ...steps(PEEK + 0.05, 3),
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.0, 0.2], ...steps(11 + RUN - REP + 0.05, 3), ['whoosh', 11 + RUN - REP + 0.3], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['rustle', 13.1, 0.4], ['ding', 14.15]];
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
