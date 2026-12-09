// 英文日常 EP19《冷到發抖，要說 I'm freezing!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP18 後面，同一棵大樹下，冷風一直吹。小幕嘴上結了小冰柱、臉頰發青、牙齒打顫；朋友問 Are you okay?，
// 小幕抖著說 I'm freezing!，朋友把自己的綠圍巾圍到小幕脖子上。揭曉換朋友冷到發抖，小幕把長圍巾分一半，兩隻圍在一起
//
// 用法：
//   node ep19_freezing.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep19_freezing.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep19_freezing.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frameSnow, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: 610, cy: track(t, [[0, 1236], [0.867, 1240]]), z: track(t, [[0, 3.9], [0.867, 4.05]]) }),   // 嘴上結冰
  B: t => ({ cx: 450, cy: track(t, [[0.867, 1080], [3, 1100]]), z: track(t, [[0.867, 1.3], [3, 1.38]]) }),   // 冷風雪地全景
  C: () => ({ cx: 450, cy: 1110, z: 1.42 }),                                          // 雙人
  D: t => t < 13 ? ({ cx: 610, cy: 1166, z: track(t, [[7, 2.6], [11, 2.66]]) })        // 小幕圍兩條圍巾
    : ({ cx: track(t, [[13, 610], [13.4, 450, 'io']]), cy: track(t, [[13, 1166], [13.4, 1150, 'io']]), z: track(t, [[13, 2.66], [13.4, 1.85, 'io']]) }),   // 揭曉：拉遠看兩隻
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.5, n01: 7.42, r01: 9.15, cf2: 13.2 };   // r01＝c01 重播；cf2：換朋友冷到說 I'm freezing!
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 共用：局部座標 ----------------
function toWorld(o, lx, ly) {
  const s = o.s || 0.62, r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
const local = (o, inner) => { const s = o.s || 0.62; return `<g transform="translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) rotate(${((o.rot || 0) + (o.sway || 0)).toFixed(2)}) scale(${(s * (1 + (o.squash || 0) * 0.6)).toFixed(4)},${(s * (1 - (o.squash || 0))).toFixed(4)})" stroke-linejoin="round">${inner}</g>`; };

// ---------------- 時間：11–13 秒重播 3.0–4.8 秒（朋友問、小幕發抖說好冷）----------------
const REP = 3.0;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 大樹（EP17 那棵，積雪已經掉光）＋雪堆 ----------------
const TRUNK = { x: 320, y: 1330 }, PIVOT = { x: 340, y: 930 };
const clump = (x, y, rx, ry, rot = 0) => `<path transform="rotate(${rot.toFixed(1)},${x.toFixed(1)},${y.toFixed(1)})" d="M${x - rx},${y} Q${x - rx},${y - ry * 1.1} ${x - rx * 0.3},${y - ry} Q${x},${y - ry * 1.5} ${x + rx * 0.4},${y - ry * 0.95} Q${x + rx},${y - ry} ${x + rx},${y} Q${x},${y + ry * 0.45} ${x - rx},${y} Z" fill="#fdfeff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
function tree(t) {
  const a = Math.sin(t * 2.3) * 0.35;
  let s = `<ellipse cx="${TRUNK.x}" cy="${TRUNK.y + 6}" rx="80" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  s += `<path d="M${TRUNK.x - 34},${TRUNK.y} Q${TRUNK.x - 22},1080 ${TRUNK.x - 14},820 L${TRUNK.x - 40},700 L${TRUNK.x - 20},694 L${TRUNK.x + 4},790 L${TRUNK.x + 30},680 L${TRUNK.x + 50},690 L${TRUNK.x + 18},840 Q${TRUNK.x + 22},1080 ${TRUNK.x + 34},${TRUNK.y} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M${TRUNK.x - 6},1250 q8,-40 0,-80 M${TRUNK.x + 10},1100 q-6,-30 2,-60" stroke="#6b452b" stroke-width="5" fill="none"/>`;
  s += clump(TRUNK.x - 30, 698, 24, 12) + clump(TRUNK.x + 40, 686, 24, 12);
  s += `<g transform="rotate(${a.toFixed(2)},${PIVOT.x},${PIVOT.y})">`;
  s += `<path d="M${PIVOT.x - 10},${PIVOT.y - 30} Q560,876 800,872 L804,896 Q560,920 ${PIVOT.x + 4},${PIVOT.y + 30} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M610,898 L650,850 M700,890 L730,850" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M610,898 L650,850 M700,890 L730,850" stroke="#8a5d3b" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M370,${PIVOT.y - 30} Q500,884 620,892" stroke="#fdfeff" stroke-width="15" fill="none" stroke-linecap="round"/></g>`;
  const P = { x: 800, y: 1398 };   // EP17 砸下來的雪堆
  return s + `<ellipse cx="${P.x}" cy="${P.y + 4}" rx="110" ry="16" fill="#c9d8e6" opacity=".8"/>` + clump(P.x, P.y, 106, 44);
}



// ---------------- 冷的效果：冰柱、藍臉頰、冷風 ----------------
const BLUE = '#9cc8e8';
function coldFace(o, k) {   // 臉頰發青
  if (k <= 0.02) return '';
  return local(o, `<ellipse cx="-92" cy="-238" rx="27" ry="16" fill="${BLUE}" opacity="${k.toFixed(2)}"/><ellipse cx="92" cy="-238" rx="27" ry="16" fill="${BLUE}" opacity="${k.toFixed(2)}"/>`);
}
function icicle(o, k) {   // 嘴巴下面掛一根小冰柱
  if (k <= 0.02) return '';
  const L = 54 * k;
  return local(o, `<path d="M-13,-240 L13,-240 L1,${(-240 + L).toFixed(1)} Z" fill="#d8f0fb" stroke="${INK}" stroke-width="3"/><path d="M-3,-236 L-1,${(-240 + L * 0.7).toFixed(1)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
}
function wind(t, k) {   // 冷風：橫向飄過的線條
  if (k <= 0.02) return '';
  let s = `<g opacity="${(0.8 * k).toFixed(2)}" fill="none" stroke-linecap="round">`;
  for (let i = 0; i < 7; i++) {
    const y = 960 + i * 62 + Math.sin(t * 1.5 + i) * 10, x = ((i * 380 + t * (650 + i * 40)) % 1700) - 400;
    const d = `M${x.toFixed(1)},${y.toFixed(1)} q60,-16 120,0 t120,0`;
    s += `<path d="${d}" stroke="#a9bdd0" stroke-width="9"/><path d="${d}" stroke="#ffffff" stroke-width="5"/>`;
  }
  return s + '</g>';
}

// ---------------- 小幕（黃圍巾亂綁的結；之後多一條朋友的綠圍巾）----------------
const MU = { x: 610, y: 1400 }, WRAP = [5.4, 5.95], SHARE = 14.0;
const muCold = t => t < WRAP[1] ? track(t, [[0, 0.75], [1.2, 1]]) : track(t, [[WRAP[1], 1], [6.6, 0.12, 'io']]);
function muWorld(t) {
  const c = muCold(t);
  const jit = Math.sin(t * 2 * Math.PI * 9) * 1.6 * c;
  const talking = mouthFrom('c01', t);
  let lids = c > 0.5 ? 0 : track(t, [[6.0, 0.1], [6.6, 0.45, 'io']]);   // 圍上圍巾，暖呼呼瞇眼
  lids = blink(t, [1.4, 2.5, 8.2, 10.3], lids);
  const look = t < 2.9 ? 0 : -1;
  return { x: MU.x + jit, y: MU.y, rot: jit * 0.8, pose: 'stand', squash: 0.04 * c + Math.sin(t * 2.0) * 0.008, lids, look, flipL: 8 - 6 * c, flipR: 8 - 6 * c,
    mouth: talking > 0.05 ? talking : 0.22 * Math.abs(Math.sin(t * 2 * Math.PI * 6)) * c, scarf: 'messy' };
}
function muDisplay(t) {
  if (t < 13) return muWorld(story(t));
  const m = muWorld(9.5);
  const w = clamp((t - 13.6) / 0.4), lean = E.io(clamp((t - SHARE) / 0.3));
  m.x = MU.x - 45 * E.io(w) + Math.sin(t * 2 * Math.PI * 3) * 3 * (w > 0 && w < 1 ? 1 : 0); m.rot = -6 * lean;
  m.lids = t < SHARE ? blink(t, [13.3], 0.1) : 0.45; m.look = -1;
  m.flipL = 8 + 70 * track(t, [[13.6, 0], [13.8, 1, 'out'], [SHARE, 1], [14.3, 0, 'io']]);   // 伸翅把圍巾分過去
  m.mouth = 0;
  return m;
}
function greenBand(o, k) {   // 朋友的綠圍巾圍在小幕脖子上（k：圍上去的進度）
  if (k <= 0.02) return '';
  const tail = Math.sin(o.x * 0.01 + 1) * 4;
  return local(o, `<g transform="scale(${k.toFixed(3)},1)"><path d="M-160,-186 Q0,-136 160,-186 L156,-146 Q0,-96 -156,-146 Z" fill="${GREEN}" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M-110,-170 L-110,-126 M-40,-152 L-40,-110 M40,-152 L40,-110 M110,-170 L110,-126" stroke="${GREEN_DARK}" stroke-width="6"/></g>` +
    (k > 0.9 ? `<g transform="translate(118,-146) rotate(${10 + tail})"><path d="M-20,0 L20,0 L26,96 L-12,100 Z" fill="${GREEN}" stroke="${INK}" stroke-width="${SW}"/></g><circle cx="118" cy="-148" r="26" fill="${GREEN}" stroke="${INK}" stroke-width="${SW}"/>` : ''));
}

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
const TAIL_A = simTail(t => Object.assign(muWorld(t), { x: MU.x }), 0, 11);
const TAIL_B = simTail(muDisplay, 13, 15, TAIL_A.at(9.5));
function muTail(t) { return t < 13 ? TAIL_A.at(story(t))[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾，拿下來給小幕）----------------
const FR = { x: 290, y: 1400 };
function walkPose(t, t0, t1, x0, x1, step = 0.3) {
  const k = clamp((t - t0) / (t1 - t0)), on = t > t0 && t < t1, ph = (t - t0) / step;
  return { x: x0 + (x1 - x0) * k, hop: on ? Math.abs(Math.sin(ph * Math.PI)) * 10 : 0, rot: on ? Math.sin(ph * Math.PI) * 3 * Math.sign(x1 - x0) : 0 };
}
function friendWorld(t, voice = true) {
  const go = walkPose(t, 5.05, 5.35, FR.x, 430), back = walkPose(t, 6.05, 6.4, 430, FR.x);
  const w = t < 6.05 ? go : back;
  const ask = track(t, [[3.1, 0], [3.25, 1, 'out'], [4.2, 1], [4.5, 0, 'io']]);
  const wrap = track(t, [[WRAP[0] - 0.1, 0], [WRAP[0] + 0.1, 1, 'out'], [WRAP[1], 1], [WRAP[1] + 0.2, 0, 'io']]);
  let lids = blink(t, [1.8, 2.9, 6.8, 8.6, 10.0], t > 6.3 ? 0.3 : 0);
  return { x: w.x, y: FR.y - w.hop, rot: w.rot + Math.sin(t * 1.3) * 0.8 + 4 * ask, pose: 'stand', lids, look: 1, squash: Math.sin(t * 2.1 + 1) * 0.012,
    flipL: 8 + 20 * ask + 60 * wrap, flipR: 8 + 110 * wrap + Math.sin(t * 2 * Math.PI * 4) * 10 * wrap, mouth: voice ? mouthFrom('cf1', t) : 0, tail: Math.sin(t * 2.4) * 2, scarf: t >= WRAP[0] ? 'none' : 'on' };
}
const frCold = t => t < 13 ? 0 : t < SHARE ? 1 : track(t, [[SHARE, 1], [14.5, 0.1, 'io']]);
function friendDisplay(t) {
  if (t < 13) return friendWorld(story(t), t < 11);
  const f = friendWorld(9.5);
  const c = frCold(t), jit = Math.sin(t * 2 * Math.PI * 9) * 1.8 * c, w = clamp((t - 13.6) / 0.4), lean = E.io(clamp((t - SHARE) / 0.3));
  f.x = FR.x + 40 * E.io(w) + jit; f.rot = jit * 0.8 + 6 * lean; f.squash = 0.04 * c;
  const talk = mouthFrom('cf2', t);
  f.mouth = talk > 0.05 ? talk : 0.22 * Math.abs(Math.sin(t * 2 * Math.PI * 6)) * c;
  f.lids = t < SHARE ? 0 : 0.45; f.flipL = 2; f.flipR = 2;
  f.scarf = t >= SHARE ? 'on' : 'none';
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }
function sharedScarf(m, f) {   // 揭曉：一條長圍巾把兩隻圍在一起
  const a = toWorld(m, -150, -168), b = toWorld(f, 150, -168), mx = (a.x + b.x) / 2, my = Math.max(a.y, b.y) + 40;
  const d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  return `<path d="${d}" stroke="${INK}" stroke-width="40" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${GREEN}" stroke-width="32" fill="none" stroke-linecap="round"/>`;
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t);
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="105" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  const tt = t < 13 ? ts : 9.5;
  const muC = t < 13 ? muCold(ts) : 0.12, ice = t < 13 ? track(ts, [[0.15, 0], [0.6, 1, 'out'], [6.2, 1], [7.0, 0, 'io']]) : 0;
  const band = t < 13 ? E.out(clamp((ts - WRAP[0]) / (WRAP[1] - WRAP[0]))) : t < SHARE ? 1 : 0;
  const windK = t < 13 ? (ts < 6.5 ? 1 : track(ts, [[6.5, 1], [7.5, 0.35]])) : 0.7;
  let mid = tree(t) + shadow(f) + shadow(m);
  mid += greenPenguin(f) + coldFace(f, frCold(t)) + penguin(m) + coldFace(m, muC) + icicle(m, ice) + greenBand(m, band);
  if (t >= SHARE) mid += sharedScarf(m, f);
  mid += wind(t, windK);
  return frameSnow({ t, mid, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.3, en: 'Are you okay?', text: '你還好嗎？' },
  { a: 4.47, b: 6.0, en: "I'm freezing!", text: '冷死了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">I'm freezing</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(84, 34)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="46" font-size="58" fill="${INK}">＝ 好冷！冷死了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">比 I'm cold 更誇張</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="84" font-size="58" fill="${INK}">好冷！冷死了！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'freezing <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">福利金</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">冷死了！快領福利金買暖暖包！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['rustle', 0.0, 1.0], ['ding', 0.55], ['rustle', 1.0, 1.0], ['rustle', 2.0, 1.0], ['rustle', 3.0, 0.4],
    ['fstep', 5.15], ['fstep', 5.3], ['rustle', WRAP[0], 0.55], ['fstep', 6.15], ['fstep', 6.32],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.0, 0.6], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['rustle', 13.0, 0.5], ['step', 13.7], ['fstep', 13.75], ['rustle', 13.8, 0.4], ['endchime', 14.3]];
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
