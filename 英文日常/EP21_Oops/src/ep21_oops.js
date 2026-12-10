// 英文日常 EP21《打翻可可，要說 Oops!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP20 後面，兩隻還在咖啡廳。小幕喝飽伸懶腰，翅膀往下一甩打翻熱可可，可可流滿櫃台，小幕說 Oops!。
// 揭曉：朋友學小幕伸懶腰，也把自己那杯打翻，兩隻一起說 Oops!
//
// 用法：
//   node ep21_oops.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep21_oops.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep21_oops.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 536], [0.867, 544]]), cy: 1236, z: track(t, [[0, 3.4], [0.867, 3.55]]) }),   // 兩杯熱可可冒煙
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: track(t, [[0.867, 1140], [3, 1160]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),          // 窗邊、外面下雪
  C: () => ({ cx: 540, cy: 1160, z: 2.0 }),                                           // 雙人中景
  D: t => t < 13 ? ({ cx: 660, cy: 1130, z: track(t, [[7, 2.55], [11, 2.62]]) })
    : ({ cx: track(t, [[13, 660], [13.3, 540, 'io']]), cy: track(t, [[13, 1130], [13.3, 1160, 'io']]), z: track(t, [[13, 2.62], [13.3, 2.05, 'io']]) }),   // 揭曉：拉遠看兩隻
};

// ---------------- 配音時間表 ----------------
const VO = { c01: 4.0, n01: 7.42, r01: 9.15, c02: 13.75, cf2: 13.75 };   // r01＝c01 重播；揭曉兩隻一起說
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

// ---------------- 時間：11–13 秒重播 3.25–5.05 秒（伸懶腰、打翻、Oops）----------------
const REP = 3.25;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 位置與動作時間 ----------------
const MU = { x: 700, y: 1352 }, FR = { x: 380, y: 1352 };
const STRETCH = [3.0, 3.35], SWING = [3.45, 3.58], KNOCK = 3.55, TIP = [3.55, 3.78], SPILL = [3.7, 4.35];
const F_STRETCH = [13.0, 13.28], F_SWING = [13.33, 13.46], KNOCK2 = 13.44, TIP2 = [13.44, 13.66], SPILL2 = [13.58, 14.15];
const COCOA = '#7a4a2e';
// 杯子：side -1 朋友的、+1 小幕的；被翅膀打到後往自己面前倒（小幕的往右倒、朋友的往左倒）
const mugRest = side => side < 0 ? { x: FR.x + 80, y: 1306 } : { x: MU.x - 80, y: 1306 };
function tipAngle(t, side) {
  const [a, b] = side > 0 ? TIP : TIP2;
  if (side < 0 && t < 13) return 0;
  const k = clamp((t - a) / (b - a)); if (k <= 0) return 0;
  const bounce = k >= 1 ? Math.max(0, 1 - (t - b) / 0.25) * Math.sin((t - b) * 30) * 4 : 0;
  return side * (96 * E.out(k) + bounce);
}
function rotP(x, y, px, py, deg) { const r = deg * Math.PI / 180, dx = x - px, dy = y - py; return { x: px + dx * Math.cos(r) - dy * Math.sin(r), y: py + dx * Math.sin(r) + dy * Math.cos(r) }; }
function mouthOf(side, t) { const p = mugRest(side), pv = side * 25, m = rotP(0, -64, pv, 0, tipAngle(t, side)); return { x: p.x + m.x, y: p.y + m.y }; }
function mug(side, t) {
  const p = mugRest(side), rot = tipAngle(t, side), hx = -side, pv = side * 25;   // 把手在外側，倒下後朝上
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)},${pv},0)">`;
  s += `<path d="M${hx * 30},-50 q${hx * 24},4 ${hx * 18},24 q${-hx * 6},14 ${-hx * 22},10" fill="none" stroke="${INK}" stroke-width="6"/>`;
  s += `<path d="M-31,-64 L31,-64 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<ellipse cx="0" cy="-64" rx="31" ry="8" fill="${COCOA}" stroke="${INK}" stroke-width="3"/>`;
  if (Math.abs(rot) < 20) s += `<rect x="-18" y="-76" width="16" height="13" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5" transform="rotate(-12,-10,-70)"/><rect x="2" y="-74" width="15" height="12" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5" transform="rotate(10,9,-68)"/>`;
  return s + '</g>';
}
function spillK(t, side) { const [a, b] = side > 0 ? SPILL : SPILL2; if (side < 0 && t < 13) return 0; return E.out(clamp((t - a) / (b - a))); }
function puddle(side, t) {   // 可可在櫃台上流開，流到邊緣往下滴
  const k = spillK(t, side); if (k <= 0) return '';
  const mo = mouthOf(side, t), dir = side, rx = 20 + 95 * k, cx = mo.x + dir * (rx * 0.75 - 10);
  let s = `<ellipse cx="${cx.toFixed(1)}" cy="1310" rx="${rx.toFixed(1)}" ry="${(6 + 9 * k).toFixed(1)}" fill="${COCOA}" stroke="${INK}" stroke-width="3"/>`;
  s += `<ellipse cx="${(cx - dir * rx * 0.3).toFixed(1)}" cy="1306" rx="${(rx * 0.25).toFixed(1)}" ry="3" fill="#a06a45" opacity=".8"/>`;
  // 往櫃台正面滴
  for (const [off, t0, len] of [[0.55, 0.45, 70], [0.85, 0.6, 46]]) {
    const st = side > 0 ? SPILL[0] : SPILL2[0], u = clamp((t - st - t0) / 0.5); if (u <= 0) continue;
    const x = cx + dir * rx * off * 0.6, L = len * E.out(u);
    s += `<path d="M${(x - 9).toFixed(1)},1338 L${(x - 9).toFixed(1)},${(1338 + L).toFixed(1)} a9,9 0 0 0 18,0 L${(x + 9).toFixed(1)},1338 Z" fill="${COCOA}" stroke="${INK}" stroke-width="3"/>`;
  }
  return s;
}
function marsh(side, t) {   // 兩顆棉花糖滾出來
  const [a] = side > 0 ? TIP : TIP2; if (side < 0 && t < 13) return '';
  const u = clamp((t - a - 0.15) / 0.5); if (u <= 0) return '';
  const mo = mouthOf(side, t), dir = side; let s = '';
  [[62, 0], [104, 1]].forEach(([d, i]) => {
    const x = mo.x + dir * d * E.out(u), y = 1294 - Math.sin(u * Math.PI) * (10 + i * 8);
    s += `<rect x="-8" y="-7" width="16" height="14" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(dir * 400 * E.out(u) + i * 30).toFixed(0)})"/>`;
  });
  return s;
}
function steam(side, t) {   // 熱氣：杯子立著才有
  if (Math.abs(tipAngle(t, side)) > 5) return '';
  const p = mugRest(side);
  let s = `<g opacity=".85" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round">`;
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.9 + i * 0.33 + (side > 0 ? 0.15 : 0)) % 1, x = p.x - 16 + i * 16, y0 = p.y - 80 - ph * 50, w = Math.sin(t * 3 + i) * 6;
    s += `<path d="M${x.toFixed(1)},${y0.toFixed(1)} q${(8 + w).toFixed(1)},-14 0,-28 q${(-8 - w).toFixed(1)},-14 0,-28" opacity="${(1 - ph).toFixed(2)}"/>`;
  }
  return s + '</g>';
}
function bang(t, t0, side) {   // 翅膀打到杯子的小爆線
  const u = (t - t0) / 0.3; if (u < 0 || u > 1) return '';
  const p = mugRest(side);
  let s = `<g transform="translate(${p.x},${p.y - 70})" stroke="${INK}" stroke-width="6" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}">`;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5, r0 = 20 + 26 * u, r1 = r0 + 22; s += `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} L${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)}"/>`; }
  return s + '</g>';
}
function sweatDrop(o, t, t0) {   // 冒冷汗
  const u = (t - t0) / 0.9; if (u < 0 || u > 1) return '';
  return local(o, `<path transform="translate(${o.x > 540 ? 112 : -112},${-300 + 40 * u})" d="M0,-22 q16,22 0,34 q-16,-12 0,-34 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="4" opacity="${Math.min(1, (1 - u) * 3).toFixed(2)}"/>`);
}

// ---------------- 小幕（黃圍巾亂綁的結）＋朋友（綠圍巾）----------------
// 伸懶腰：兩隻翅膀舉高 → 往下甩（靠杯子那邊的翅膀打到杯子）
function stretchArms(t, S, W) {
  const up = track(t, [[S[0], 0], [S[1], 1, 'out'], [W[0], 1], [W[1], 0, 'in']]);
  const down = track(t, [[W[0], 0], [W[1], 1, 'in'], [W[1] + 0.35, 0, 'io']]);
  return { up, down };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  const { up, down } = stretchArms(ts, STRETCH, SWING);
  let lids = 0.3, look = 0, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.2) * 0.8, y = MU.y, squash = Math.sin(r * 2) * 0.008;
  flipL = 8 + 157 * up + 37 * down; flipR = 8 + 157 * up;
  if (ts > STRETCH[0] && ts < SWING[0] + 0.05) { lids = 1; mouth = 0.65 * up; squash -= 0.04 * up; }
  if (ts >= KNOCK) {
    const jump = Math.max(0, Math.sin(clamp((ts - KNOCK) / 0.25) * Math.PI));
    y -= 22 * jump; squash -= 0.03 * jump; lids = 0; look = -1;
    const cheeks = track(ts, [[KNOCK + 0.05, 0], [KNOCK + 0.25, 1, 'out'], [5.0, 1], [5.25, 0, 'io']]);
    flipL = Math.max(flipL, 8 + 95 * cheeks); flipR = 8 + 95 * cheeks;
    if (ts > 5.0) { lids = 0.35; look = 0; const sc = track(ts, [[5.05, 0], [5.3, 1, 'out']]); flipR = 8 + 142 * sc + Math.sin(ts * 18) * 8 * sc; rot -= 3 * sc; }
  }
  if (t >= 13) {   // 揭曉：看朋友也打翻 → 愣住 → 笑
    flipR = track(t, [[13, 150], [13.2, 8, 'io']]) + (t < 13.2 ? Math.sin(t * 18) * 8 : 0); lids = 0.35; look = -1; rot = Math.sin(t * 1.2) * 0.8;
    if (t >= KNOCK2) { lids = 0; const j = Math.max(0, Math.sin(clamp((t - KNOCK2) / 0.25) * Math.PI)); y = MU.y - 16 * j; flipL = 8 + 90 * track(t, [[KNOCK2, 0], [KNOCK2 + 0.2, 1, 'out'], [14.25, 1], [14.45, 0]]); flipR = flipL; }
  }
  lids = blink(r, [1.7, 2.6, 8.4, 10.1], lids);
  const laugh = t >= 14.3 ? Math.abs(Math.sin((t - 14.3) * 2 * Math.PI * 2.5)) : 0;
  if (laugh > 0 || t >= 14.3) lids = 1;
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  return { x: MU.x, y: y - 8 * laugh, rot, pose: 'stand', squash: squash + 0.03 * laugh, lids, look,
    flipL, flipR, mouth: talk > 0.05 ? talk : Math.max(mouth, 0.2 * laugh), scarf: 'messy', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 1, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (t < 13) {
    if (ts >= KNOCK) { lids = 0; const j = Math.max(0, Math.sin(clamp((ts - KNOCK - 0.05) / 0.25) * Math.PI)); y -= 12 * j; }
    if (ts >= 4.7) { lids = 0.55; rot += Math.sin((ts - 4.7) * 14) * 4 * clamp((5.9 - ts) / 0.3); }   // 無言搖頭
  } else {   // 揭曉：學小幕伸懶腰，也打翻自己的
    const { up, down } = stretchArms(t, F_STRETCH, F_SWING);
    flipL = 8 + 157 * up; flipR = 8 + 157 * up + 37 * down;
    if (t < F_SWING[0] + 0.05) { lids = up > 0.2 ? 1 : 0.3; mouth = 0.65 * up; squash -= 0.04 * up; }
    if (t >= KNOCK2) {
      lids = 0; look = 1; const j = Math.max(0, Math.sin(clamp((t - KNOCK2) / 0.25) * Math.PI)); y -= 22 * j; squash -= 0.03 * j;
      const ch = track(t, [[KNOCK2 + 0.05, 0], [KNOCK2 + 0.25, 1, 'out'], [14.25, 1], [14.45, 0]]); flipL = 8 + 95 * ch; flipR = Math.max(flipR, 8 + 95 * ch);
    }
  }
  lids = blink(r, [1.3, 2.3, 7.9, 9.7], lids);
  const laugh = t >= 14.3 ? Math.abs(Math.sin((t - 14.3) * 2 * Math.PI * 2.5 + 0.6)) : 0;
  if (t >= 14.3) lids = 1;
  const talk = t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x: FR.x, y: y - 8 * laugh, rot, pose: 'stand', squash: squash + 0.03 * laugh, lids, look,
    flipL, flipR, mouth: talk > 0.05 ? talk : Math.max(mouth, 0.2 * laugh), tail: Math.sin(r * 2.4) * 2 };
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let mid = greenPenguin(f) + penguin(m);
  if (t < 13) mid += sweatDrop(m, ts, 5.05);
  else mid += sweatDrop(f, t, 14.0);
  let front = puddle(-1, r) + puddle(1, r) + steam(-1, r) + steam(1, r) + mug(-1, r) + mug(1, r) + marsh(-1, r) + marsh(1, r);
  front += t < 13 ? bang(ts, KNOCK, 1) : bang(t, KNOCK2, -1);
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.98, b: 5.3, en: 'Oops!', text: '糟了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Oops</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 糟了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">不小心出包時脫口而出</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">糟了！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Oops <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">嗚噗</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">嗚！噗一聲，可可打翻了</text></g>`;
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
  const ev = [['rustle', 0.3, 0.4], ['rustle', 1.5, 0.4], ['yawn', STRETCH[0]], ['stretch', STRETCH[0] + 0.1], ['whoosh', SWING[0] - 0.05],
    ['mugthunk', KNOCK], ['mugthunk', TIP[1]], ['spillpour', SPILL[0]], ['drip', SPILL[0] + 0.7], ['drip', SPILL[0] + 0.95], ['sweat', 5.05],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['whoosh', r(SWING[0] - 0.05)], ['mugthunk', r(KNOCK)], ['mugthunk', r(TIP[1])],
    ['reveal', 13.0], ['stretch', 13.05], ['whoosh', F_SWING[0] - 0.05], ['mugthunk', KNOCK2], ['mugthunk', TIP2[1]], ['spillpour', SPILL2[0]], ['sweat', 14.0], ['endchime', 14.3]];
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
