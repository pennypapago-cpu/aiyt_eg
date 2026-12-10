// 英文日常 EP22《朋友幫忙擦桌子，要說 Don't mention it.》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP21 後面：朋友拿一條黃色的布把打翻的可可擦乾淨，小幕道謝 Thank you!，朋友揮揮手 Don't mention it.
// 揭曉：朋友把抹布甩開，原來是小幕的圍巾。朋友笑著再說一次 Don't mention it!，小幕摸脖子：My scarf?!
//
// 用法：
//   node ep22_mention.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep22_mention.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep22_mention.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 560], [0.867, 572]]), cy: 1262, z: track(t, [[0, 3.3], [0.867, 3.45]]) }),   // 櫃台上的可可灘，黃色抹布擦進來
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: track(t, [[0.867, 1140], [3, 1160]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),
  C: () => ({ cx: 540, cy: 1160, z: 2.0 }),
  D: t => t < 13 ? ({ cx: 430, cy: 1125, z: track(t, [[7, 2.55], [11, 2.62]]) })   // 朋友說的，D 鏡對朋友
    : ({ cx: track(t, [[13, 430], [13.3, 540, 'io']]), cy: track(t, [[13, 1125], [13.3, 1120, 'io']]), z: track(t, [[13, 2.62], [13.3, 1.95, 'io']]) }),
};

// ---------------- 配音時間表 ----------------
const VO = { c01: 3.7, cf1: 4.6, n01: 7.42, r01: 9.15, cf2: 13.55, c02: 14.25 };   // r01＝cf1 重播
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
function finTipR(o) {   // 右翅膀尖端的世界座標（與 scene.js 的 finR 同一套算法）
  const f = o.flipR || 0, up = Math.max(0, f - 90) / 80 * 130, a = (-18 - f) * Math.PI / 180;
  return toWorld(o, 150 + up * 0.15 - 123 * Math.sin(a), -190 - up + 123 * Math.cos(a));
}

// ---------------- 時間：11–13 秒重播 3.55–5.35 秒（擦桌子、道謝、回應）----------------
const REP = 3.55;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 位置與動作時間 ----------------
const MU = { x: 700, y: 1352 }, FR = { x: 380, y: 1352 };
const WIPE = [0.3, 4.3];          // 朋友來回擦
const LIFT = [13.05, 13.4];       // 揭曉：把抹布舉起來甩開 → 是小幕的圍巾
const COCOA = '#7a4a2e';
const wipeOsc = t => Math.sin((t - WIPE[0]) * 2 * Math.PI * 1.6);
const puddleK = t => 1 - E.io(clamp((t - 0.4) / (WIPE[1] - 0.4)));
function puddle(t) {
  const k = puddleK(t); if (k <= 0.02) return '';
  let s = `<ellipse cx="575" cy="1312" rx="${(30 + 120 * k).toFixed(1)}" ry="${(5 + 11 * k).toFixed(1)}" fill="${COCOA}" stroke="${INK}" stroke-width="3"/>`;
  if (k > 0.3) s += `<ellipse cx="${(575 + 60 * k).toFixed(1)}" cy="1309" rx="${(22 * k).toFixed(1)}" ry="3" fill="#a06a45" opacity=".8"/>`;
  return s;
}
function emptyMug(x) {   // 已經扶起來、喝光的杯子，收在旁邊
  return `<g transform="translate(${x},1306)"><path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="6"/><path d="M-31,-64 L31,-64 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/><ellipse cx="0" cy="-64" rx="31" ry="8" fill="#d9c3a8" stroke="${INK}" stroke-width="3"/></g>`;
}
const stains = (pts) => pts.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.7).toFixed(1)}" fill="${COCOA}" opacity=".8"/>`).join('');
function foldedCloth(p, rot) {   // 摺起來當抹布的黃圍巾
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)})">
    <rect x="-46" y="-20" width="92" height="30" rx="9" fill="${C.scarf}" stroke="${INK}" stroke-width="4"/>
    <path d="M-28,-20 v30 M-8,-20 v30 M12,-20 v30" stroke="${C.scarfDark}" stroke-width="5"/>${stains([[-20, -2, 11], [18, 2, 9]])}
    <path d="M46,-6 l10,-4 M46,2 l12,2 M46,8 l9,6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
}
function hangingScarf(tip, t) {   // 揭曉：甩開來是一條長圍巾，上面都是可可
  const k = E.out(clamp((t - LIFT[0] - 0.12) / 0.35)), len = Math.min(40 + 160 * k, 1262 - tip.y);
  const sw = Math.sin(t * 5) * 34 * k;
  const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([tip.x + Math.sin(u * 3.2 + t * 4) * 30 * u + sw * u * u, tip.y + 8 + len * u]); }
  const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
  let s = `<path d="${d}" stroke="${INK}" stroke-width="42" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${C.scarf}" stroke-width="34" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const u of [0.3, 0.55, 0.8]) { const i = Math.round(u * 8), [x, y] = pts[i]; s += `<path d="M${(x - 20).toFixed(1)},${y.toFixed(1)} h40" stroke="${C.scarfDark}" stroke-width="6"/>`; }
  if (k > 0.3) { const [x1, y1] = pts[3], [x2, y2] = pts[6]; s += stains([[(x1 + 5).toFixed(1), y1.toFixed(1), 13], [(x2 - 6).toFixed(1), y2.toFixed(1), 11]]); }
  // 頂端是小幕那個歪掉的結＋翅膀尖捏著，一看就知道是小幕的圍巾
  s += `<circle cx="${tip.x.toFixed(1)}" cy="${(tip.y + 14).toFixed(1)}" r="30" fill="${C.scarf}" stroke="${INK}" stroke-width="5"/><path d="M${(tip.x - 16).toFixed(1)},${(tip.y + 8).toFixed(1)} q16,-12 30,4 M${(tip.x - 14).toFixed(1)},${(tip.y + 22).toFixed(1)} q14,-8 26,2" stroke="${C.scarfDark}" stroke-width="5" fill="none"/>`;
  s += `<ellipse cx="${tip.x.toFixed(1)}" cy="${(tip.y - 12).toFixed(1)}" rx="20" ry="26" fill="${C.peng}" stroke="${INK}" stroke-width="5"/>`;
  const [ex, ey] = pts[8]; for (let i = -1; i <= 1; i++) s += `<path d="M${(ex + i * 12).toFixed(1)},${(ey + 18).toFixed(1)} l${i * 3},18" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  if (k > 0.5) for (let i = 0; i < 2; i++) { const u = ((t * 1.4 + i * 0.5) % 1); s += `<path transform="translate(${(ex + (i ? 14 : -10)).toFixed(1)},${(ey + 40 + u * 90).toFixed(1)})" d="M0,-10 q8,10 0,16 q-8,-6 0,-16 Z" fill="${COCOA}" stroke="${INK}" stroke-width="2.5" opacity="${(1 - u).toFixed(2)}"/>`; }
  return s;
}
function sparkleAt(x, y, t, t0) {   // 擦乾淨的「亮晶晶」
  const u = (t - t0) / 0.5; if (u < 0 || u > 1) return '';
  let s = `<g transform="translate(${x},${y})" fill="#fff6d0" stroke="${INK}" stroke-width="3" opacity="${(1 - u).toFixed(2)}">`;
  for (const [dx, dy, r] of [[-40, -10, 16], [30, -24, 12], [70, 0, 10]]) { const k = r * (0.6 + 0.6 * Math.sin(u * Math.PI)); s += `<path d="M${dx},${dy - k} L${dx + k * 0.3},${dy - k * 0.3} L${dx + k},${dy} L${dx + k * 0.3},${dy + k * 0.3} L${dx},${dy + k} L${dx - k * 0.3},${dy + k * 0.3} L${dx - k},${dy} L${dx - k * 0.3},${dy - k * 0.3} Z"/>`; }
  return s + '</g>';
}
function sweatDrop(o, t, t0) {
  const u = (t - t0) / 0.9; if (u < 0 || u > 1) return '';
  return local(o, `<path transform="translate(${o.x > 540 ? 112 : -112},${-300 + 40 * u})" d="M0,-22 q16,22 0,34 q-16,-12 0,-34 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="4" opacity="${Math.min(1, (1 - u) * 3).toFixed(2)}"/>`);
}

// ---------------- 小幕（圍巾不見了，脖子光光）＋朋友（綠圍巾）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.35, look = -1, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.2) * 0.8, y = MU.y, squash = Math.sin(r * 2) * 0.008;
  if (t < 13) {
    if (ts < 3.2) { lids = 0.45; flipL = 8 + 30 * Math.abs(Math.sin(ts * 3)); }   // 不好意思地看朋友擦
    else { const k = track(ts, [[3.45, 0], [3.7, 1, 'out'], [5.4, 1], [5.7, 0]]); lids = 0.1; flipL = 8 + 70 * k; flipR = 8 + 70 * k; rot -= 5 * k; y -= 6 * Math.sin(clamp((ts - 3.6) / 0.3) * Math.PI); }   // 雙翅合十道謝
  } else {
    lids = 0.2; look = -1;
    if (t > 13.4) { const k = track(t, [[13.4, 0], [13.6, 1, 'out']]); lids = 0; flipL = 8 + 100 * k; flipR = 8 + 100 * k; y -= 16 * Math.max(0, Math.sin(clamp((t - 13.4) / 0.25) * Math.PI)); }
    if (t > 14.15) { flipL = 8 + 40 * Math.abs(Math.sin(t * 9)); flipR = 98; lids = t > 14.7 ? 0.55 : 0; }   // 摸脖子：我的圍巾？！
  }
  lids = blink(r, [1.6, 2.7, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  return { x: MU.x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'none', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 1, mouth = 0, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, squash = Math.sin(r * 2.1 + 1) * 0.008, x = FR.x;
  if (t < 13) {
    const wk = track(ts, [[WIPE[0], 0], [WIPE[0] + 0.25, 1], [WIPE[1], 1], [WIPE[1] + 0.3, 0]]);
    const o = wipeOsc(ts);
    rot += (10 + 6 * o) * wk; x += (30 + 14 * o) * wk; flipR = 8 + (30 + 22 * o) * wk; lids = 0.25 + 0.2 * wk;
    if (ts > 4.45) { lids = 0.2; const k = track(ts, [[4.45, 0], [4.7, 1, 'out'], [6.4, 1], [6.7, 0]]); flipL = 8 + 55 * k + Math.sin(ts * 12) * 10 * k; }   // 揮揮手：小事啦
  } else {
    const k = track(t, [[LIFT[0], 0], [LIFT[1], 1, 'out']]);
    flipR = 8 + 150 * k; lids = t > 13.5 ? 0 : 0.2; rot = -3 * k;
    if (t > 14.6) lids = 1;
  }
  lids = blink(r, [1.2, 2.3, 7.9, 9.6], lids);
  const laugh = t >= 14.6 ? Math.abs(Math.sin((t - 14.6) * 2 * Math.PI * 2.5)) : 0;
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y: y - 6 * laugh, rot, pose: 'stand', squash: squash + 0.03 * laugh, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: Math.sin(r * 2.4) * 2 };
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const tip = finTipR(f);
  let mid = greenPenguin(f) + penguin(m);
  if (t >= 13) mid += sweatDrop(m, t, 14.5);
  let front = puddle(r) + emptyMug(850) + emptyMug(925);
  if (t < 13) front += foldedCloth({ x: Math.max(tip.x, 470), y: 1300 }, Math.sin(ts * 10) * 6) + sparkleAt(575, 1290, ts, WIPE[1] - 0.1);
  else if (t < LIFT[0] + 0.12) front += foldedCloth({ x: Math.max(tip.x, 470), y: Math.min(1300, tip.y + 10) }, 0);
  else front += hangingScarf(tip, t);
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.68, b: 4.45, en: 'Thank you!', text: '謝謝你！' },
  { a: 4.58, b: 6.2, en: "Don't mention it.", text: '不客氣，小事啦。' },
  { a: 14.23, b: 15, en: 'My scarf?!', text: '我的圍巾？！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Don't <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">mention</tspan> it.</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(76, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(72, -40)}<text y="44" font-size="54" fill="${INK}">＝ 不客氣、小事一樁</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">別人道謝時的客氣回應</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 780, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(76, -6)}<text y="80" font-size="54" fill="${INK}">不客氣、小事一樁</text>`, { w: 780, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'mention <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">麵心</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">不客氣啦，請你吃麵心</text></g>`;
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
  const ev = [['rustle', 0.35, 0.6], ['rustle', 1.2, 0.6], ['rustle', 2.0, 0.6], ['rustle', 2.8, 0.6], ['rustle', 3.5, 0.6], ['sparkle', WIPE[1] - 0.1],
    ['rustle', 4.5, 0.3],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['sparkle', r(WIPE[1] - 0.1)],
    ['reveal', 13.0], ['whoosh', LIFT[0]], ['flap', LIFT[0] + 0.2], ['drip', 13.7], ['drip', 14.0], ['sweat', 14.5], ['endchime', 14.7]];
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
