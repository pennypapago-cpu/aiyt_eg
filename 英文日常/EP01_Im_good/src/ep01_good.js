// 英文日常 EP01《滑倒了還說 I'm good？》15 秒直式 Shorts（1080×1920，30fps）
// 角色與客廳沿用「日常讀一幕」的 scene.js（不改原配置）；本檔只加：水窪、水花、綠圍巾朋友、笑眼、字卡。
// 所有動作由時間軸逐格決定。鏡頭依分鏡切成 A／B／C／D。
//
// 用法：
//   node ep01_good.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep01_good.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep01_good.js events                     只寫出音效事件 events.json
// frames 可用逗號列出格號，例如 24,25,26,27（抽格檢查用）
const fs = require('fs'), path = require('path');
const { frame, penguin, W, H, C, INK } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';   // 朋友的綠圍巾
const WATER = '#9ccbe0', WATER_DARK = '#6fa7c2';

// ---------------- 鏡頭表（以格號為準）----------------
// 邊界：0.00｜0.867｜3.00｜7.00｜11.00｜13.00｜15.00 秒
// 0.85 秒在 30fps 落在第 25.5 格，切點取第 26 格（0.867 秒）
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 505], [0.25, 507], [0.867, 600, 'in']]), cy: 1198, z: 9.5 }),       // 腳部特寫
  B: t => ({ cx: track(t, [[0.867, 612], [3, 622]]), cy: 1112, z: 1.9 }),      // 全身
  C: () => ({ cx: 525, cy: 1100, z: 1.5 }),                                      // 雙人中景
  D: t => ({ cx: 640, cy: 1092, z: track(t, [[7, 2.25], [11, 2.32]]) }),       // 中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.62, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };

// ---------------- 小幕（黃圍巾）----------------
const PUD = { x: 500, y: 1257 };     // 水窪中心
// 水平位置：走 → 腳踩進水窪（0.25s，右腳 x+36 對到水窪）→ 加速滑 → 減速，1.45s 坐地
function muX(t) {
  if (t < 0.25) return 426 + 152 * t;                         // 走路 152 px/s
  if (t < 0.85) { const d = t - 0.25; return 464 + 152 * d + 0.5 * 180 * d * d; }   // 滑：加速到 260 px/s
  const x85 = 464 + 152 * 0.6 + 0.5 * 180 * 0.36;
  if (t < 1.45) { const d = t - 0.85; return x85 + 260 * d - 0.5 * (260 / 0.6) * d * d; }  // 減速到停
  return x85 + 260 * 0.6 / 2;
}
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.09) lids = Math.max(lids, 1 - d / 0.09); } return lids; };

function muWorld(t) {   // 0–11 秒的原始時間軸（11 秒之後由 muDisplay 處理重播）
  const pose = t < 1.45 ? 'stand' : t < 4.45 ? 'sit' : 'stand';
  const y = t < 1.2 ? 1255 : t < 1.45 ? track(t, [[1.2, 1255], [1.45, 1268, 'in']]) : t < 4.45 ? 1268 : track(t, [[4.45, 1268], [4.62, 1255, 'out']]);
  const walk = t < 0.3 ? clamp((0.3 - t) / 0.1) : 0;
  const sway = Math.sin(t * 2 * Math.PI * 2.6) * 7 * walk, bob = -Math.abs(Math.sin(t * 2 * Math.PI * 2.6)) * 8 * walk;
  const rot = track(t, [[0.25, 0], [0.85, -12, 'in'], [1.2, -24, 'lin'], [1.45, -32, 'in'], [1.55, -7, 'out'], [1.75, -1, 'io'], [2.0, 0, 'io'],
    [4.75, 0], [4.92, -3, 'io'], [5.3, -3], [5.5, 0, 'io'],
    [8.98, 0], [9.11, 2.5, 'out'], [9.38, 0, 'io']]);
  const sink = track(t, [[4.05, 0], [4.22, 0.7, 'io']]);
  const sq = track(t, [[1.45, 0], [1.5, 0.17, 'out'], [1.62, -0.05, 'io'], [1.75, 0.02, 'io'], [1.9, 0, 'io'],
    [4.05, 0], [4.25, 0.07, 'io'], [4.42, 0.12, 'io'], [4.56, -0.08, 'out'], [4.75, 0, 'io'],
    [4.88, -0.03, 'io'], [5.2, -0.03], [5.36, 0, 'io'], [5.45, 0], [5.52, 0.04, 'out'], [5.68, -0.02, 'io'], [5.85, 0, 'io']]) + Math.sin(t * 2.3) * 0.012;
  const arms = track(t, [[0.6, 0], [0.95, 100, 'out'], [1.45, 112, 'io'], [1.6, 70, 'out'], [1.95, 12, 'io'], [2.3, 6],
    [4.05, 6], [4.22, 30, 'io'], [4.45, 34], [4.6, 8, 'io'], [4.75, 4]]);
  const flipR = Math.max(arms, track(t, [[4.75, 0], [4.9, 62, 'out'], [5.02, 48, 'io'], [5.14, 60, 'io'], [5.3, 4, 'io']]));
  let lids = track(t, [[1.45, 0], [1.5, 0.6, 'out'], [1.62, 0.1, 'io'], [1.86, 0.1], [1.93, 1, 'in'], [2.0, 1], [2.1, 0.45, 'out'], [2.3, 0.45], [2.42, 0, 'out'],
    [4.05, 0], [4.25, 0.42, 'io'], [4.48, 0.42], [4.65, 0, 'out'], [4.75, 0], [4.92, 0.32, 'io'], [5.3, 0.32], [5.4, 0.05, 'io'], [7.4, 0.05], [7.6, 0.12, 'io']]);
  lids = blink(t, [8.3, 10.25], lids);
  const look = track(t, [[0, 0.6], [0.35, 0.6], [0.6, 0, 'io'], [1.7, 0], [2.02, -0.7, 'out'], [2.3, -0.7], [2.42, -1, 'out'],
    [4.05, -1], [4.22, 0, 'io'], [5.3, 0], [5.4, -1, 'out'], [7.15, -1], [7.45, 0, 'io']]);
  const smile = track(t, [[5.38, 0], [5.5, 1, 'out'], [6.85, 1], [7.35, 0, 'io']]);
  return { x: muX(t), y: y + bob, rot, sway, pose, sink, squash: sq, flipL: arms, flipR, lids, look, smile, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });  // 重播 4.05–4.75 的撐地起身
  const m = muWorld(4.75);                                                       // 站定
  m.squash = Math.sin(t * 2.3) * 0.012 + track(t, [[13.25, 0], [13.33, 0.05, 'out'], [13.5, -0.03, 'io'], [13.72, 0, 'io']]);
  m.flipR = m.flipL = 4;
  m.lids = blink(t, [12.35], t < 13 ? 0 : track(t, [[13, 0], [13.2, 0.05]]));
  m.look = 0;
  m.rot = track(t, [[13.3, 0], [13.42, -3, 'out'], [13.75, 0, 'io']]);
  m.smile = track(t, [[13.22, 0], [13.36, 1, 'out']]);
  m.mouth = mouthFrom('c02', t);
  return m;
}

// 圍巾尾端：用彈簧跟著身體轉動與水平加速度，身體停下後還會晃幾幀
function simTail(poseAt, t0, t1, init) {
  const dt = 1 / 240, out = [];
  let [a, v] = init || [0, 0];
  const sample = t => { const p = poseAt(t); return [p.rot + (p.sway || 0), p.x, p.squash]; };
  let prev = sample(t0), prev2 = sample(t0 - dt);
  for (let t = t0; t <= t1 + 1e-9; t += dt) {
    const cur = sample(t + dt);
    const rotAcc = (cur[0] - 2 * prev[0] + prev2[0]) / (dt * dt), xAcc = (cur[1] - 2 * prev[1] + prev2[1]) / (dt * dt), sqVel = (cur[2] - prev2[2]) / (2 * dt);
    const K = 190, D = 7;
    const acc = -K * a - D * v - 0.55 * rotAcc + 0.12 * xAcc - 260 * sqVel;
    v += acc * dt; a = clamp(a + v * dt, -32, 32);
    out.push([a, v]); prev2 = prev; prev = cur;
  }
  return { at: t => out[clamp(Math.round((t - t0) / dt), 0, out.length - 1)] };
}
const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(4.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(4.05 + t - 11)[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾）----------------
function friendWorld(t) {
  const rot = track(t, [[3.0, 13], [4.08, 13], [4.75, 3, 'io']]) + Math.sin(t * 1.7) * 0.6;
  let lids = track(t, [[3.0, 0.3], [4.08, 0.3], [4.6, 0, 'io']]);
  lids = blink(t, [3.78, 6.36, 6.56], lids);
  const reach = track(t, [[3.0, 30], [3.9, 30], [4.4, 4, 'io']]);
  return { x: 380, y: 1255, rot, lids, look: -1, flip: true, squash: 0.03 + Math.sin(t * 2.1 + 1) * 0.012, flipL: reach, flipR: 4,
    tail: Math.sin(t * 2.4) * 2, mouth: mouthFrom('cf1', t) };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(4.75); f.lids = blink(t, [12.6], 0); f.rot = 3 + Math.sin(t * 1.7) * 0.6; return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// 笑眼：從下往上推的下眼瞼，留下 ^ 形的眼睛（不動嘴，只動眼）
function smileEyes(o) {
  const k = o.smile || 0; if (k < 0.02) return '';
  const sit = o.pose === 'sit', sink = o.sink || 0, sq = o.squash || 0;
  const sy = 1 - sq - (sit ? 0.06 + sink * 0.06 : 0), sx = 1 + sq * 0.6 + (sit ? sink * 0.04 : 0);
  let g = `<g transform="translate(${o.x},${o.y}) rotate(${(o.rot || 0) + (o.sway || 0)}) scale(${(o.flip ? -1 : 1) * o.s * sx},${o.s * sy})">`;
  for (const cx of [-56, 56]) {
    const cy = -276, ly = cy + 16 - k * 25;
    g += `<path d="M${cx - 24},${cy + 24} L${cx - 24},${ly + 7} Q${cx},${ly - 13} ${cx + 24},${ly + 7} L${cx + 24},${cy + 24} Z" fill="${C.cream}"/>`;
    g += `<path d="M${cx - 19},${ly + 5} Q${cx},${ly - 11} ${cx + 19},${ly + 5}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    g += `<ellipse cx="${cx * 1.62}" cy="-236" rx="22" ry="12" fill="${C.blush}" opacity="${(0.5 * k).toFixed(2)}"/>`;
  }
  return g + '</g>';
}

// ---------------- 道具：水窪、水花、碰地 ----------------
function puddle(t) {
  const { x, y } = PUD;
  let s = `<path d="M${x - 66},${y} C${x - 70},${y - 14} ${x - 30},${y - 19} ${x - 4},${y - 15} C${x + 26},${y - 21} ${x + 70},${y - 13} ${x + 64},${y + 1} C${x + 70},${y + 15} ${x + 20},${y + 19} ${x - 8},${y + 16} C${x - 40},${y + 20} ${x - 64},${y + 12} ${x - 66},${y} Z" fill="${WATER}" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M${x - 40},${y - 6} q14,-5 28,-3 M${x + 18},${y + 5} q12,-3 24,-1" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
  // 漣漪
  if (t > 0.25 && t < 1.6) for (let i = 0; i < 2; i++) {
    const k = clamp((t - 0.25 - i * 0.18) / 0.9); if (k <= 0) continue;
    s += `<ellipse cx="${x + 10}" cy="${y}" rx="${14 + k * 56}" ry="${4 + k * 13}" fill="none" stroke="#fff" stroke-width="${3 * (1 - k) + 0.5}" opacity="${(0.9 * (1 - k)).toFixed(2)}"/>`;
  }
  // 滑過的水痕：從水窪拉到腳下
  if (t > 0.27) {
    const fx = Math.min(muX(t) + 20, muX(1.45) - 10), o = t < 3 ? 0.75 : 0.6;
    s += `<path d="M${x + 40},${y + 2} L${fx},${y + 6}" stroke="${WATER}" stroke-width="12" stroke-linecap="round" opacity="${o}"/>`;
    s += `<path d="M${x + 50},${y - 1} L${fx - 10},${y + 2}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="${o * 0.7}"/>`;
  }
  return s;
}
// 水花：腳踩進去的瞬間往上、往右噴；滑行時腳邊持續帶起小水滴
const DROPS = (() => {
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = [];
  for (let i = 0; i < 12; i++) d.push({ t0: 0.25, x0: 500 + (r() - 0.3) * 30, vx: -90 + r() * 420, vy: -(170 + r() * 260), r: 5 + r() * 5 });
  for (let i = 0; i < 10; i++) { const t0 = 0.36 + i * 0.1; d.push({ t0, foot: true, vx: 60 + r() * 160, vy: -(80 + r() * 150), r: 3.5 + r() * 3 }); }
  for (let i = 0; i < 8; i++) d.push({ t0: 1.45, x0: 600 + r() * 110, vx: (r() - 0.5) * 260, vy: -(90 + r() * 140), r: 3.5 + r() * 3.5 });
  return d;
})();
function splash(t) {
  let s = '';
  for (const d of DROPS) {
    const dt = t - d.t0; if (dt < 0 || dt > 0.7) continue;
    const x0 = d.foot ? muX(d.t0) + 40 : d.x0, y0 = 1250;
    const x = x0 + d.vx * dt, y = y0 + d.vy * dt + 0.5 * 1500 * dt * dt;
    if (y > 1262) continue;
    const vy = d.vy + 1500 * dt, ang = Math.atan2(vy, d.vx) * 180 / Math.PI;
    s += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})"><path d="M${-d.r * 1.7},0 C${-d.r * 0.6},${-d.r * 0.55} ${-d.r * 0.2},${-d.r} ${d.r * 0.4},${-d.r} A${d.r},${d.r} 0 0 1 ${d.r * 0.4},${d.r} C${-d.r * 0.2},${d.r} ${-d.r * 0.6},${d.r * 0.55} ${-d.r * 1.7},0 Z" fill="${WATER}" stroke="${INK}" stroke-width="2"/><circle cx="${d.r * 0.35}" cy="${-d.r * 0.35}" r="${d.r * 0.28}" fill="#fff"/></g>`;
  }
  // 踩進去的水冠
  if (t > 0.25 && t < 0.55) {
    const k = (t - 0.25) / 0.3, h = Math.sin(Math.PI * k) * 26;
    s += `<path d="M${470},1254 q6,${-h} 14,${-h * 0.4} q8,${-h * 1.2} 16,${-h * 0.3} q8,${-h} 14,0" fill="${WATER}" stroke="${INK}" stroke-width="3" opacity="${(1 - k * 0.6).toFixed(2)}"/>`;
  }
  return s;
}
function impactFx(t) {   // 屁股碰地：灰塵小團＋短線
  const a = 1.45; if (t < a || t > a + 0.5) return '';
  const k = (t - a) / 0.5, o = 1 - clamp((k - 0.4) / 0.6);
  let s = `<g opacity="${o.toFixed(2)}">`;
  for (const [dx, r] of [[-120, 16], [-80, 12], [95, 14], [130, 11]]) s += `<circle cx="${665 + dx + Math.sign(dx) * k * 40}" cy="${1262 - k * 18}" r="${r * (0.6 + k)}" fill="#efe2c9" stroke="${INK}" stroke-width="3"/>`;
  for (const ang of [-150, -125, -55, -30]) { const r0 = 150, rad = ang * Math.PI / 180; s += `<path d="M${665 + Math.cos(rad) * r0},${1215 + Math.sin(rad) * r0 * 0.6} l${Math.cos(rad) * 34},${Math.sin(rad) * 20}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`; }
  return s + '</g>';
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  let extra = puddle(t >= 11 ? 4.05 : t);
  if (t >= 3) { const f = Object.assign({ s: 0.62 }, friendDisplay(t)); extra += greenPenguin(f); }   // 朋友在 C 鏡才進畫面（B 鏡在畫外）
  extra += penguin(m) + smileEyes(m);
  if (t < 11) extra += splash(t) + impactFx(t);
  return frame({ roomOpts: { time: [18, 50], note: null }, peng: null, extra, front: { throwOn: false, steam: t * 3 }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 1.75, b: 2.95, who: 'n', text: '滑倒！' },            // 台語旁白（待錄，暫用字幕）
  { a: 3.18, b: 4.05, who: 'c', en: 'Are you OK?', text: '你還好嗎？' },
  { a: 5.58, b: 6.95, who: 'c', en: 'I’m good!', text: '我沒事！' },
];
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,1690) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    if (sb.en) { // 雙語：英文在上、中文在下
      s += `<text y="-44" font-size="68" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.en}</text>`;
      s += `<text y="44" font-size="54" fill="#fffaf0" stroke="${INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.text}</text></g>`;
      continue;
    }
    if (sb.who === 'c') s += `<text font-size="72" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.text}</text>`;
    else s += `<text font-size="66" fill="${INK}" font-weight="bold">${sb.text}</text><rect x="-60" y="26" width="120" height="8" rx="4" fill="${C.scarf}"/>`;
    s += '</g>';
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
const GOOD = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I’m <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">good</tspan>!</text>`;
const WORDCARD = { x: 400, y: 400, tilt: -2 };   // D 鏡字卡：小幕頭部左上方，避開右側按鈕
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${GOOD(104, 36)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${GOOD(104, 4)}<text y="88" font-size="58" fill="${INK}">＝ 我沒事！</text></g>`;
      h = 270;
    }
    s += card(t, 7, 11, inner, { w: 620, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${GOOD(104, 4)}<text y="88" font-size="58" fill="${INK}">我沒事！</text>`, { w: 560, h: 270, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'I’m good <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">俺顧的</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">自己顧得來＝沒事</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['step', 0.02], ['splash', 0.25], ['slide', 0.27, 1.47], ['flail', 0.88], ['thud', 1.45], ['splat', 1.47], ['rustle', 1.72, 0.35],
    ['fstep', 2.36], ['fstep', 2.58], ['fstep', 2.8],
    ['rustle', 4.06, 0.25], ['rustle', 4.42, 0.3], ['rustle', 4.84, 0.4],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0],
    ['rustle', 11.02, 0.25], ['rustle', 11.4, 0.3], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0]];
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
