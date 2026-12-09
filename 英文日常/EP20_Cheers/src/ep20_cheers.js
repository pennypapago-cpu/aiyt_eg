// 英文日常 EP20《喝熱可可，要說 Cheers!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP19 後面，兩隻終於進到溫暖的咖啡廳（frameCafe），還掛著同一條長圍巾。朋友推一杯熱可可過來說 Here you go!，
// 小幕舉杯說 Cheers!，碰杯「叮」一聲。揭曉兩隻一起說 Cheers!，碰太用力，可可潑起來變成兩撇可可鬍子
//
// 用法：
//   node ep20_cheers.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep20_cheers.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep20_cheers.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 506], [0.867, 512]]), cy: 1236, z: track(t, [[0, 3.4], [0.867, 3.55]]) }),   // 兩杯熱可可冒煙
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: track(t, [[0.867, 1140], [3, 1160]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),          // 窗邊、外面下雪
  C: () => ({ cx: 540, cy: 1170, z: 2.05 }),                                          // 雙人中景
  D: t => t < 13 ? ({ cx: 690, cy: 1118, z: track(t, [[7, 2.6], [11, 2.66]]) })
    : ({ cx: track(t, [[13, 690], [13.35, 540, 'io']]), cy: track(t, [[13, 1118], [13.35, 1160, 'io']]), z: track(t, [[13, 2.66], [13.35, 2.1, 'io']]) }),   // 揭曉：拉遠看兩隻
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.5, n01: 7.42, r01: 9.15, c02: 13.35, cf2: 13.35 };   // r01＝c01 重播；揭曉兩隻一起說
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

// ---------------- 時間：11–13 秒重播 3.9–5.7 秒（舉杯、乾杯、碰杯）----------------
const REP = 3.9;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 位置 ----------------
const MU = { x: 700, y: 1352 }, FR = { x: 380, y: 1352 }, CL = { x: 540, y: 1168 };
const PUSH = [3.25, 3.6], RAISE = [4.25, 4.5], CLINK = 4.62, SIP = [5.15, 5.5, 5.95], DOWN = [6.2, 6.5];
const CLINK2 = 13.62, SPLASH_HIT = 13.95;
const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
// 杯子位置（x, y, 傾斜）；side：-1 朋友的、+1 小幕的
function mugPose(t, side) {
  const rest = side < 0 ? { x: FR.x + 78, y: 1306 } : { x: MU.x - 82, y: 1306 };
  const start = side < 0 ? rest : { x: FR.x + 178, y: 1306 };
  const up = { x: CL.x - side * 36, y: CL.y }, beak = side < 0 ? { x: FR.x + 52, y: 1208 } : { x: MU.x - 52, y: 1208 };
  let p = rest, rot = 0;
  if (t < 13) {
    if (side > 0 && t < PUSH[1]) p = lerpP(start, rest, E.io(clamp((t - PUSH[0]) / (PUSH[1] - PUSH[0]))));
    else if (t < RAISE[0]) p = rest;
    else if (t < CLINK) p = lerpP(rest, up, E.out(clamp((t - RAISE[0]) / (RAISE[1] - RAISE[0]))));
    else if (t < SIP[0]) { const k = clamp((t - CLINK) / 0.12); p = { x: up.x - side * 10 * Math.sin(k * Math.PI), y: up.y }; }
    else if (t < SIP[1]) { const k = E.io(clamp((t - SIP[0]) / (SIP[1] - SIP[0]))); p = lerpP(up, beak, k); rot = -side * 30 * k; }
    else if (t < DOWN[0]) { p = beak; rot = -side * 30; }
    else { const k = E.io(clamp((t - DOWN[0]) / (DOWN[1] - DOWN[0]))); p = lerpP(beak, rest, k); rot = -side * 30 * (1 - k); }
  } else {
    if (t < 13.15) p = rest;
    else if (t < CLINK2) { const k = clamp((t - 13.15) / (CLINK2 - 13.15)); p = lerpP(rest, { x: up.x + side * 30, y: up.y }, E.io(Math.min(1, k * 1.25))); if (k > 0.8) p = lerpP({ x: up.x + side * 30, y: up.y }, up, E.in((k - 0.8) / 0.2)); }
    else if (t < 14.05) { const k = clamp((t - CLINK2) / 0.15); p = { x: up.x - side * 22 * Math.sin(Math.min(1, k) * Math.PI / 2), y: up.y }; rot = side * 14 * Math.sin(Math.min(1, k) * Math.PI); }
    else { const k = E.io(clamp((t - 14.05) / 0.3)); p = lerpP({ x: up.x - side * 22, y: up.y }, rest, k); }
  }
  return { x: p.x, y: p.y, rot };
}
function mug(p, side, t, full = 1) {
  const hx = side < 0 ? -1 : 1;   // 把手朝外
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})">`;
  s += `<path d="M${hx * 30},-50 q${hx * 24},4 ${hx * 18},24 q${-hx * 6},14 ${-hx * 22},10" fill="none" stroke="${INK}" stroke-width="6"/>`;
  s += `<path d="M-31,-64 L31,-64 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<ellipse cx="0" cy="-64" rx="31" ry="8" fill="#7a4a2e" stroke="${INK}" stroke-width="3"/>`;
  if (full > 0.5) s += `<rect x="-18" y="-76" width="16" height="13" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5" transform="rotate(-12,-10,-70)"/><rect x="2" y="-74" width="15" height="12" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5" transform="rotate(10,9,-68)"/>`;
  return s + '</g>';
}
function steam(p, t, k) {   // 熱氣：三條彎彎的煙往上飄
  if (k <= 0.02) return '';
  let s = `<g opacity="${(0.85 * k).toFixed(2)}" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round">`;
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.9 + i * 0.33) % 1, x = p.x - 16 + i * 16, y0 = p.y - 80 - ph * 50, w = Math.sin(t * 3 + i) * 6;
    s += `<path d="M${x.toFixed(1)},${y0.toFixed(1)} q${(8 + w).toFixed(1)},-14 0,-28 q${(-8 - w).toFixed(1)},-14 0,-28" opacity="${(1 - ph).toFixed(2)}"/>`;
  }
  return s + '</g>';
}
function sparkle(t, t0, big = 1) {   // 碰杯的「叮」
  const u = (t - t0) / 0.35; if (u < 0 || u > 1) return '';
  let s = `<g transform="translate(${CL.x},${CL.y - 60})" stroke="#f3c64a" stroke-width="${7 * big}" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}">`;
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45, r0 = (24 + 30 * u) * big, r1 = r0 + 26 * big; s += `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} L${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)}"/>`; }
  return s + '</g>';
}
function splash(t, m, f) {   // 揭曉：可可潑起來，落在兩隻嘴上
  const u = (t - CLINK2) / (SPLASH_HIT - CLINK2); if (u < 0 || u > 1) return '';
  let s = '';
  for (const [o, n] of [[m, 4], [f, 4]]) {
    const b = toWorld(o, 0, -235);
    for (let i = 0; i < n; i++) {
      const sx = CL.x + (i - 1.5) * 10, sy = CL.y - 70, x = sx + (b.x + (i - 1.5) * 18 - sx) * u, y = sy + (b.y - sy) * u - Math.sin(u * Math.PI) * (120 + i * 20);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(9 - i).toFixed(1)}" fill="#7a4a2e" stroke="${INK}" stroke-width="2.5"/>`;
    }
  }
  return s;
}
const mustache = o => local(o, `<g transform="translate(0,-222) scale(1.35) translate(0,222)"><path d="M-46,-226 q22,22 46,2 q24,20 46,-2 q-4,22 -26,22 q-14,0 -20,-10 q-6,10 -20,10 q-22,0 -26,-22 Z" fill="#6b3f22" stroke="${INK}" stroke-width="4"/></g>`);
function puff(o, t) {   // 喝完呼出一口暖氣
  const u = (t - 5.95) / 0.7; if (u < 0 || u > 1) return '';
  const b = toWorld(o, 0, -235), side = o.x > 540 ? -1 : 1;
  return `<g opacity="${(0.9 * (1 - u)).toFixed(2)}" fill="#fffaf0" stroke="${INK}" stroke-width="3"><ellipse cx="${(b.x + side * (40 + 50 * u)).toFixed(1)}" cy="${(b.y - 20 - 30 * u).toFixed(1)}" rx="${(18 + 14 * u).toFixed(1)}" ry="${(12 + 8 * u).toFixed(1)}"/></g>`;
}

// ---------------- 小幕（黃圍巾亂綁的結）＋朋友（綠圍巾）----------------
function hold(t) { return t < 13 ? track(t, [[RAISE[0] - 0.1, 0], [RAISE[0] + 0.1, 1], [DOWN[1], 1], [DOWN[1] + 0.2, 0]]) : track(t, [[13.1, 0], [13.3, 1], [14.3, 1], [14.5, 0]]); }
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  const h = hold(r), sip = t < 13 ? track(ts, [[SIP[0], 0], [SIP[1], 1, 'io'], [DOWN[0], 1], [DOWN[1], 0, 'io']]) : 0;
  let lids = 0.3;   // 暖呼呼瞇眼
  if (t < 13 && ts > 4.3 && ts < 5.1) lids = 0.1;
  if (sip > 0.5) lids = 1;
  if (t >= 13 && t < SPLASH_HIT) lids = 0.05;
  if (t >= SPLASH_HIT) lids = t < 14.2 ? 0 : 1;   // 愣住 → 笑出來
  lids = blink(r, [1.7, 2.8, 8.4, 10.1], lids);
  const laugh = t >= 14.2 ? Math.abs(Math.sin((t - 14.2) * 2 * Math.PI * 2.5)) : 0;
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  return { x: MU.x, y: MU.y - 8 * laugh, rot: Math.sin(r * 1.2) * 0.8 - 4 * sip, pose: 'stand', squash: Math.sin(r * 2) * 0.008 + 0.03 * laugh, lids, look: t < 2.95 ? 0 : -1,
    flipL: 8 + 62 * h + (t < 3 ? Math.sin(t * 7) * 6 : 0), flipR: 8 + (t < 3 ? Math.sin(t * 7 + 1) * 6 : 0), mouth: talk > 0.05 ? talk : 0.2 * laugh, scarf: 'messy', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  const h = hold(r), push = t < 13 ? track(ts, [[PUSH[0] - 0.1, 0], [PUSH[0] + 0.05, 1], [PUSH[1], 1], [PUSH[1] + 0.2, 0]]) : 0;
  const sip = t < 13 ? track(ts, [[SIP[0], 0], [SIP[1], 1, 'io'], [DOWN[0], 1], [DOWN[1], 0, 'io']]) : 0;
  let lids = sip > 0.5 ? 1 : 0.3;
  if (t >= 13 && t < SPLASH_HIT) lids = 0.05;
  if (t >= SPLASH_HIT) lids = t < 14.2 ? 0 : 1;
  lids = blink(r, [1.3, 2.4, 7.9, 9.7], lids);
  const laugh = t >= 14.2 ? Math.abs(Math.sin((t - 14.2) * 2 * Math.PI * 2.5 + 0.6)) : 0;
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x: FR.x, y: FR.y - 8 * laugh, rot: Math.sin(r * 1.3) * 0.8 + 4 * sip + 4 * push, pose: 'stand', squash: Math.sin(r * 2.1 + 1) * 0.008 + 0.03 * laugh, lids, look: 1,
    flipL: 8, flipR: 8 + 62 * Math.max(h, push), mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: Math.sin(r * 2.4) * 2 };
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }
function sharedScarf(m, f) {   // 延續 EP19：一條長圍巾掛在兩隻之間
  const a = toWorld(m, -150, -168), b = toWorld(f, 150, -168), mx = (a.x + b.x) / 2, my = Math.max(a.y, b.y) + 70;
  const d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  return `<path d="${d}" stroke="${INK}" stroke-width="40" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${GREEN}" stroke-width="32" fill="none" stroke-linecap="round"/>`;
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const pm = mugPose(r, 1), pf = mugPose(r, -1);
  const stK = t < 13 ? (ts < RAISE[0] ? 1 : ts > DOWN[1] ? 0.6 : 0) : t < 13.15 ? 0.6 : 0;
  let mid = sharedScarf(m, f) + greenPenguin(f) + penguin(m);
  if (t >= SPLASH_HIT) mid += mustache(m) + mustache(f);
  if (t < 13) mid += puff(m, ts) + puff(f, ts);
  let front = steam(pf, r, stK) + steam(pm, r, stK) + mug(pf, -1, r) + mug(pm, 1, r);
  front += t < 13 ? sparkle(ts, CLINK) : sparkle(t, CLINK2, 1.4);
  if (t >= 13) front += splash(t, m, f);
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.25, en: 'Here you go!', text: '給你！' },
  { a: 4.47, b: 6.0, en: 'Cheers!', text: '乾杯！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Cheers</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 乾杯！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">英國人也常用 Cheers 說謝謝</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">乾杯！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Cheers <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">起司</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">乾杯！配一口起司！</text></g>`;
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
  const ev = [['rustle', 0.3, 0.4], ['rustle', 1.5, 0.4], ['slide', PUSH[0], PUSH[1]], ['tap', PUSH[1]],
    ['rustle', RAISE[0], 0.25], ['clink', CLINK], ['gulp', SIP[1] + 0.1], ['gulp', SIP[1] + 0.35], ['sigh', 5.95], ['tap', DOWN[1]], ['tap', DOWN[1] + 0.04],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['clink', r(CLINK)],
    ['reveal', 13.0], ['rustle', 13.15, 0.25], ['clink2', CLINK2], ['splat', SPLASH_HIT], ['endchime', 14.3]];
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
