// 英文日常 EP04《茶潑到我的坐墊，該說 No worries》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP03 後面：朋友擦茶几，把茶推下桌緣，潑到小幕坐著的黃色坐墊上。朋友說 My bad!，小幕回 No worries!
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep04_noworries.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep04_noworries.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep04_noworries.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, tableOnly, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';
const TEA = '#c98a4a', TEA_DARK = '#a86c34';
const CLOTH = '#a9cfe0', CLOTH_DARK = '#7fb0c6';
const CUSHION = '#f2c14e', CUSHION_DARK = '#c99a2e';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 330], [0.867, 338]]), cy: 1300, z: 3.6 }),          // 抹布擦茶的特寫
  B: t => ({ cx: track(t, [[0.867, 372], [3, 380]]), cy: 1250, z: 1.8 }),          // 茶几＋朋友＋小幕
  C: () => ({ cx: 410, cy: 1235, z: 1.55 }),                                         // 雙人中景
  D: t => ({ cx: 572, cy: 1300, z: track(t, [[7, 2.3], [11, 2.36]]) }),            // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.5, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 茶几、抹布、桌上的茶 ----------------
const PUSH = 1.3, SPLASH = 1.62;    // 用力一推、茶潑到坐墊
const MUG = { x: 225, y: 1318 };
function mug() {
  let s = `<g transform="translate(${MUG.x},${MUG.y})">`;
  s += `<path d="M-32,-65 L33,-65 L28,0 L-27,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M-32,-53 q-26,4 -20,26 q6,16 24,12" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M-12,-25 q8,-14 16,0 q8,-14 16,0" fill="none" stroke="#7aa35a" stroke-width="3"/></g>`;
  return s;
}
// 抹布的 x：先來回擦，1.3 秒用力往右推
function clothX(t) {
  if (t < PUSH - 0.12) return 318 + 22 * Math.sin(t * 2 * Math.PI * 1.8);
  return track(t, [[PUSH - 0.12, 318 + 22 * Math.sin((PUSH - 0.12) * 2 * Math.PI * 1.8)], [PUSH, 300, 'io'], [1.45, 372, 'out'], [3.0, 368, 'io']]);
}
function cloth(t) {
  const x = clothX(t);
  return `<g transform="translate(${x.toFixed(1)},1312) rotate(-4)"><path d="M-34,-10 q34,-8 68,0 l4,18 q-38,8 -76,0 Z" fill="${CLOTH}" stroke="${INK}" stroke-width="4"/><path d="M-18,-6 l-3,14 M2,-8 l-2,16 M20,-6 l-2,14" stroke="${CLOTH_DARK}" stroke-width="3"/></g>`;
}
function tablePuddle(t) {   // EP03 留下的那灘：被抹布推到桌緣，然後流下去
  const k = clamp((t - PUSH) / 0.3);
  const cx = 350 + 40 * E.in(k), rx = (62 - 6 * Math.min(1, t / PUSH)) * (1 - 0.85 * E.in(k));
  if (rx < 4) return '';
  return `<ellipse cx="${cx.toFixed(1)}" cy="1324" rx="${rx.toFixed(1)}" ry="${(14 * (1 - 0.6 * k)).toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="3" opacity=".92"/>`;
}
// 被推下去的茶：一團往右下方飛到坐墊上
const FLY = (() => { let seed = 41; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = []; for (let i = 0; i < 9; i++) d.push({ dx: r() * 30 - 10, dt: r() * 0.08, r: 6 + r() * 6 }); return d; })();
function flyingTea(t) {
  let s = '';
  for (const d of FLY) {
    const u = (t - (PUSH + 0.1 + d.dt)) / (SPLASH - PUSH - 0.1); if (u < 0 || u > 1) continue;
    const x = 392 + d.dx + (MU.x - 100 - 392) * u, y = 1330 + 115 * u * u - 20 * u;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${d.r.toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="2"/>`;
  }
  return s;
}
// 濺起的茶滴
const SPL = (() => { let seed = 77; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = []; for (let i = 0; i < 12; i++) d.push({ vx: (r() - 0.35) * 420, vy: -(160 + r() * 260), r: 3 + r() * 4 }); return d; })();
function splashDrops(t) {
  let s = ''; const dt = t - SPLASH; if (dt < 0 || dt > 0.55) return s;
  for (const d of SPL) {
    const x = MU.x - 90 + d.vx * dt, y = 1450 + d.vy * dt + 0.5 * 1600 * dt * dt; if (y > 1475) continue;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${d.r.toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="2"/>`;
  }
  return s;
}

// ---------------- 小幕的黃色坐墊（窩）----------------
const MU = { x: 572, y: 1468 };
function cushionBack() {
  return `<path d="M${MU.x - 150},${MU.y + 4} q0,-34 40,-40 l220,0 q40,6 40,40 q0,26 -40,30 l-220,0 q-40,-4 -40,-30 Z" fill="${CUSHION}" stroke="${INK}" stroke-width="${SW}"/>`;
}
function cushionWet(t) {   // 濕掉的一片（畫在小幕前面那一截坐墊上）
  const f = E.out(clamp((t - SPLASH) / 0.5));
  let s = `<path d="M${MU.x - 150},${MU.y + 4} q0,26 40,30 l220,0 q40,-4 40,-30 q-130,22 -300,0 Z" fill="${CUSHION_DARK}" stroke="${INK}" stroke-width="4"/>`;
  if (f > 0) {
    s += `<ellipse cx="${MU.x - 62}" cy="${MU.y + 18}" rx="${(10 + 52 * f).toFixed(1)}" ry="${(4 + 11 * f).toFixed(1)}" fill="${TEA}" opacity=".75"/>`;
    s += `<ellipse cx="${MU.x - 120}" cy="${MU.y + 6}" rx="${(4 + 16 * f).toFixed(1)}" ry="${(2 + 6 * f).toFixed(1)}" fill="${TEA}" opacity=".7"/>`;
  }
  return s;
}
function muSpots(t) {   // 肚子上噴到的茶點
  if (t < SPLASH) return '';
  const o = clamp((t - SPLASH) / 0.12);
  return `<g opacity="${o.toFixed(2)}"><circle cx="${MU.x - 50}" cy="${MU.y - 70}" r="7" fill="${TEA}"/><circle cx="${MU.x - 28}" cy="${MU.y - 44}" r="5" fill="${TEA}"/><circle cx="${MU.x - 72}" cy="${MU.y - 38}" r="4" fill="${TEA}"/></g>`;
}

// ---------------- 小幕（黃圍巾）：坐在坐墊上 ----------------
function muWorld(t) {
  // 1.62 被潑到：彈一下；2.2 低頭看坐墊；2.7 看朋友
  const jolt = track(t, [[SPLASH, 0], [1.7, -0.1, 'out'], [1.85, 0.05, 'io'], [2.05, 0, 'io']]);
  // 4.05–4.75：聳肩、笑一下（重播的就是這一段）
  const shrug = track(t, [[4.05, 0], [4.35, 1, 'io'], [4.75, 1], [5.2, 0.35, 'io']]);
  const wave = t > 5.4 && t < 6.7 ? Math.sin((t - 5.4) * 2 * Math.PI * 2.2) * clamp((t - 5.4) / 0.2) * clamp((6.7 - t) / 0.25) : 0;
  const sq = jolt + 0.06 * shrug + Math.sin(t * 2.0) * 0.01;
  const y = MU.y + track(t, [[SPLASH, 0], [1.68, -14, 'out'], [1.9, 0, 'in']]) - 8 * shrug;
  let lids = track(t, [[0, 0.35], [SPLASH, 0.35], [1.66, 0, 'out'], [2.15, 0], [2.3, 0.5, 'io'], [2.6, 0.5], [2.75, 0.1, 'io'], [4.05, 0.1], [4.3, 1, 'io'], [4.95, 1], [5.15, 0.15, 'io']]);
  lids = blink(t, [0.5, 3.6, 6.9, 8.6, 10.2], lids);
  const look = track(t, [[0, 0], [SPLASH, 0], [1.75, -1, 'out'], [2.15, -1], [2.3, -0.3, 'io'], [2.6, -0.3], [2.75, -1, 'io'], [6.9, -1], [7.3, 0, 'io']]);
  const rot = track(t, [[2.15, 0], [2.3, -5, 'io'], [2.6, -5], [2.75, 0, 'io'], [4.05, 0], [4.35, 6, 'io'], [4.75, 6], [5.2, 2, 'io']]);
  const flip = 6 + 64 * shrug + track(t, [[SPLASH, 0], [1.7, 30, 'out'], [2.0, 0, 'io']]);
  const flipR = Math.max(flip, t > 5.4 && t < 6.7 ? 120 + 18 * wave : 0);
  return { x: MU.x, y, rot, pose: 'sit', sink: 0.5, squash: sq, lids, look, flipL: flip, flipR, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 的聳肩
  const m = muWorld(5.2);
  m.mouth = mouthFrom('c02', t); m.look = t < 13 ? -1 : 0;
  m.lids = t < 13 ? blink(t, [12.3], 0.15) : track(t, [[13, 0.15], [14.2, 0.15], [14.35, 1, 'in'], [14.5, 0.15, 'out']]);
  m.squash = 0.02 + Math.sin(t * 2.0) * 0.01;
  return m;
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
const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(4.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(4.05 + t - 11)[0] : TAIL_B.at(t)[0]; }

// 汗滴：朋友說 My bad! 時冒一滴
function sweat(t, m) {
  if (t < 3.3 || t > 5.9) return '';
  const k = clamp((t - 3.3) / 0.25), o = k * clamp((5.9 - t) / 0.3), slide = clamp((t - 3.55) / 2.2) * 18;
  const x = m.x - 125, y = m.y - 235 + slide;
  return `<g opacity="${o.toFixed(2)}" transform="translate(${x},${y}) scale(${(0.6 + 0.4 * E.back(k)).toFixed(2)})"><path d="M0,-22 C8,-8 14,2 14,10 A14,14 0 0 1 -14,10 C-14,2 -8,-8 0,-22 Z" fill="#cfe8f5" stroke="${INK}" stroke-width="3"/><path d="M-5,6 q0,6 5,8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
}

// ---------------- 朋友（綠圍巾）：站在茶几後面擦桌子 ----------------
const FR = { x: 205, y: 1292 };
function friendWorld(t) {
  const scrub = t < PUSH - 0.12 ? Math.sin(t * 2 * Math.PI * 1.8) : 0;
  const lean = track(t, [[PUSH - 0.12, 8], [PUSH, 5, 'io'], [1.45, 13, 'out'], [SPLASH, 13], [1.9, 3, 'io'], [3.15, 3], [3.35, -3, 'io'], [5.8, -3], [6.1, 0, 'io']]);
  const rot = (t < PUSH - 0.12 ? 8 : lean) + 3 * scrub;
  let lids = track(t, [[0, 0.2], [SPLASH, 0.2], [1.7, 0, 'out'], [3.15, 0], [3.35, 0.45, 'io'], [5.8, 0.45], [6.0, 1, 'io'], [6.5, 1], [6.7, 0.2, 'io']]);
  lids = blink(t, [2.5, 9.6], lids);
  const look = track(t, [[0, 0.6], [SPLASH, 0.6], [1.75, 1, 'out']]);
  const sq = track(t, [[SPLASH, 0], [1.7, -0.07, 'out'], [1.95, 0, 'io'], [3.15, 0], [3.35, 0.08, 'io'], [5.8, 0.08], [6.1, 0, 'io']]) + Math.sin(t * 2.1 + 1) * 0.012;
  const flipR = track(t, [[0, 8], [PUSH - 0.12, 8], [1.45, 2, 'out'], [SPLASH, 2], [1.75, 40, 'out'], [2.1, 14, 'io']]);
  const flipL = track(t, [[3.15, 0], [3.35, 34, 'io'], [5.8, 34], [6.1, 6, 'io']]);
  return { x: FR.x, y: FR.y, rot, pose: 'stand', lids, look, squash: sq, flipL, flipR, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(6.7); f.lids = blink(t, [12.7, 14.0], 0.2); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], tw = t >= 11 ? 4.75 : t;   // 重播段之後桌面、坐墊維持潑完的樣子
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const fg = tableOnly() + tablePuddle(tw) + mug() + cloth(tw);
  const extra = cushionBack() + penguin(m) + muSpots(tw) + cushionWet(tw) + (t < 11 ? flyingTea(t) + splashDrops(t) : '');
  return frame2({ roomOpts: { time: [15, 25], note: null }, front: greenPenguin(f) + sweat(t, f), fg, extra,
    frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.2, en: 'My bad!', text: '我的錯！' },
  { a: 5.45, b: 6.95, en: 'No worries!', text: '沒關係！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">No <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">worries</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(92, 32)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(88, -40)}<text y="46" font-size="58" fill="${INK}">＝ 別擔心／沒關係！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">worry＝擔心，No＝不用</text>` : '');
      h = 320;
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(92, -4)}<text y="84" font-size="58" fill="${INK}">沒關係！</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'No worries <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">弄窩裡濕</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">窩被弄濕了也沒關係</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['rustle', 0.0, 1.15], ['whoosh', PUSH], ['spillpour', PUSH + 0.08], ['splash', SPLASH], ['hopair', SPLASH + 0.04],
    ['drip', 1.95], ['drip', 2.3],
    ['sweat', 3.35], ['rustle', 4.08, 0.35],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.03, 0.35], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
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
