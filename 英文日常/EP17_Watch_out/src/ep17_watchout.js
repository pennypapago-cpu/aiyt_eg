// 英文日常 EP17《樹下積雪掉下來，快說 Watch out!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP16 後面，兩隻終於出門，回到雪地。小幕圍巾還亂綁著，開心地往大樹下走；朋友伸翅大喊 Watch out!，
// 小幕急煞，一大團積雪就砸在前面。揭曉時小幕鬆口氣往前一步，另一小團雪掉在頭上，變成雪帽子
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep17_watchout.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep17_watchout.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep17_watchout.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 610], [0.867, 600]]), cy: 930, z: track(t, [[0, 2.7], [0.867, 2.85]]) }),   // 樹枝上的積雪
  B: t => ({ cx: 420, cy: track(t, [[0.867, 1060], [3, 1090]]), z: track(t, [[0.867, 1.3], [3, 1.38]]) }),   // 雪地全景
  C: () => ({ cx: 440, cy: 1110, z: 1.42 }),                                          // 雙人＋大樹
  D: t => ({ cx: t < 13 ? 520 : track(t, [[13, 520], [13.9, 545, 'io']]), cy: 1166, z: t < 13 ? track(t, [[7, 2.6], [11, 2.66]]) : 2.6 }),   // 小幕盯著雪堆；揭曉跟著小幕
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, n01: 7.42, r01: 9.15, cf2: 13.4 };   // r01＝cf1 重播；cf2：朋友又喊一次（來不及了）
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 共用：局部座標轉世界座標 ----------------
function toWorld(o, lx, ly) {
  const s = o.s || 0.62, r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}

// ---------------- 時間：11–13 秒重播 3.15–4.95 秒（朋友喊＋雪掉下來）----------------
const REP = 3.15;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 大樹與積雪 ----------------
const TRUNK = { x: 320, y: 1330 }, PIVOT = { x: 340, y: 930 };
const BIG = { x: 690, y: 886 }, SMALL = { x: 545, y: 902 };
const DROP = 4.35, LAND = 4.6, DROP2 = 13.98, LAND2 = 14.13;
const PILE = { x: 690, y: 1398 };
function branchShake(t) {
  let a = Math.sin(t * 2.3) * 0.35;
  a += Math.sin((t - 4.2) * 2 * Math.PI * 5) * 2.2 * Math.max(0, 1 - Math.abs(t - 4.4) / 0.3);   // 掉雪前抖一下
  a += Math.sin((t - LAND) * 2 * Math.PI * 4) * 2.4 * clamp(1 - (t - DROP) / 0.8) * (t > DROP ? 1 : 0);   // 雪掉了，樹枝彈回來
  a += Math.sin((t - DROP2) * 2 * Math.PI * 4) * 2 * clamp(1 - (t - DROP2) / 0.7) * (t > DROP2 - 0.1 ? 1 : 0);
  return a;
}
const clump = (x, y, rx, ry) => `<path d="M${x - rx},${y} Q${x - rx},${y - ry * 1.1} ${x - rx * 0.3},${y - ry} Q${x},${y - ry * 1.5} ${x + rx * 0.4},${y - ry * 0.95} Q${x + rx},${y - ry} ${x + rx},${y} Q${x},${y + ry * 0.45} ${x - rx},${y} Z" fill="#fdfeff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
function tree(ts) {
  const a = branchShake(ts);
  let s = `<ellipse cx="${TRUNK.x}" cy="${TRUNK.y + 6}" rx="80" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  s += `<path d="M${TRUNK.x - 34},${TRUNK.y} Q${TRUNK.x - 22},1080 ${TRUNK.x - 14},820 L${TRUNK.x - 40},700 L${TRUNK.x - 20},694 L${TRUNK.x + 4},790 L${TRUNK.x + 30},680 L${TRUNK.x + 50},690 L${TRUNK.x + 18},840 Q${TRUNK.x + 22},1080 ${TRUNK.x + 34},${TRUNK.y} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M${TRUNK.x - 6},1250 q8,-40 0,-80 M${TRUNK.x + 10},1100 q-6,-30 2,-60" stroke="#6b452b" stroke-width="5" fill="none"/>`;
  s += clump(TRUNK.x - 30, 698, 24, 12) + clump(TRUNK.x + 40, 686, 24, 12);
  // 往右伸的大樹枝（會抖）
  s += `<g transform="rotate(${a.toFixed(2)},${PIVOT.x},${PIVOT.y})">`;
  s += `<path d="M${PIVOT.x - 10},${PIVOT.y - 30} Q560,876 800,872 L804,896 Q560,920 ${PIVOT.x + 4},${PIVOT.y + 30} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M610,898 L650,850 M700,890 L730,850" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M610,898 L650,850 M700,890 L730,850" stroke="#8a5d3b" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M370,${PIVOT.y - 30} Q500,884 620,${SMALL.y - 10}" stroke="#fdfeff" stroke-width="15" fill="none" stroke-linecap="round"/>`;
  if (ts < DROP) s += clump(BIG.x, BIG.y, 76, 42);
  if (ts < DROP2) s += clump(SMALL.x, SMALL.y, 40, 24);
  s += '</g>';
  return s;
}
const fall = (t, t0, t1, y0, y1) => y0 + (y1 - y0) * Math.pow(clamp((t - t0) / (t1 - t0)), 2);
function bigClump(ts) {   // 大團積雪掉下來，砸成一堆
  if (ts < DROP) return '';
  if (ts < LAND) { const y = fall(ts, DROP, LAND, BIG.y, PILE.y - 30); return clump(BIG.x, y, 76, 42 + 8 * clamp((ts - DROP) / (LAND - DROP))); }
  const k = clamp((ts - LAND) / 0.12);
  let s = `<ellipse cx="${PILE.x}" cy="${PILE.y + 4}" rx="96" ry="16" fill="#c9d8e6" opacity=".8"/>` + clump(PILE.x, PILE.y, 84 + 24 * E.out(k), 54 - 10 * E.out(k));
  const u = clamp((ts - LAND) / 0.5);
  if (u < 1) for (let i = 0; i < 8; i++) {   // 雪花噴出來
    const ang = Math.PI * (1.05 + i * 0.12), d = 40 + 120 * E.out(u);
    s += `<circle cx="${(PILE.x + Math.cos(ang) * d).toFixed(1)}" cy="${(PILE.y - 30 + Math.sin(ang) * d * 0.7 + u * u * 80).toFixed(1)}" r="${(11 - i % 3 * 2) * (1 - u * 0.6)}" fill="#fdfeff" stroke="#a9bdd0" stroke-width="3" opacity="${(1 - u).toFixed(2)}"/>`;
  }
  return s;
}
function sweat(t, m) {
  if (t < 4.75 || t > 11) return '';
  let s = '';
  for (let i = 0; i < 2; i++) { const u = ((t - 4.75) * 1.3 + i * 0.5) % 1, p = toWorld(m, 150 - i * 290, -360); s += `<path transform="translate(${p.x.toFixed(1)},${(p.y + u * 30).toFixed(1)}) scale(${(0.9 - i * 0.2).toFixed(2)})" d="M0,-14 Q10,2 0,10 Q-10,2 0,-14 Z" fill="#8ec5ea" stroke="${INK}" stroke-width="3" opacity="${(1 - u).toFixed(2)}"/>`; }
  return s;
}

// ---------------- 走路：一蹬一蹬 ----------------
function walkPose(t, t0, t1, x0, x1, step = 0.3) {
  const k = clamp((t - t0) / (t1 - t0)), on = t > t0 && t < t1, ph = (t - t0) / step;
  return { x: x0 + (x1 - x0) * k, hop: on ? Math.abs(Math.sin(ph * Math.PI)) * 10 : 0, rot: on ? Math.sin(ph * Math.PI) * 3 * Math.sign(x1 - x0) : 0 };
}

// ---------------- 小幕（黃圍巾，還是 EP16 那個亂綁的結）----------------
const MU = { x: 470, y: 1400 }, MU_START = 60, BRAKE = 3.45, STEP_T = [13.6, 13.95];
function muWorld(t) {
  const w = walkPose(t, 0, BRAKE, MU_START, MU.x, 0.26);
  const brake = track(t, [[BRAKE - 0.05, 0], [BRAKE + 0.08, 1, 'out'], [3.9, 0, 'io']]);   // 急煞：往後仰、雙翅張開
  const jump = t > LAND && t < LAND + 0.3 ? Math.sin((t - LAND) / 0.3 * Math.PI) * 34 : 0;   // 雪砸下來嚇一跳
  const scared = track(t, [[LAND, 0], [LAND + 0.1, 1, 'out'], [6.2, 1], [6.8, 0.45, 'io']]);
  const shiver = scared * Math.sin(t * 2 * Math.PI * 7) * 2.2;
  let lids = t < 3.2 ? 0.35 : 0;   // 散步時瞇眼開心
  lids = blink(t, [1.5, 2.6, 5.9, 8.9, 10.4], lids);
  const look = t < 3.35 ? 1 : t < LAND ? track(t, [[3.35, 1], [3.5, -1, 'io']]) : track(t, [[LAND, -1], [LAND + 0.08, 1, 'io']]);
  const arms = 70 * brake + scared * 95;
  return { x: w.x + 14 * brake, y: MU.y - w.hop - jump, rot: w.rot - 10 * brake + shiver * 0.5, pose: 'stand', squash: Math.sin(t * 2.0) * 0.01 - 0.05 * brake, lids, look, flipL: 8 + arms, flipR: 8 + arms, mouth: 0, scarf: 'messy' };
}
function muDisplay(t) {
  if (t < 13) return muWorld(story(t));
  // 揭曉：鬆一口氣拍拍胸口 → 往前一步 → 小團積雪掉在頭上
  const m = muWorld(9.5);
  const pat = t > 13.15 && t < 13.55 ? Math.abs(Math.sin((t - 13.15) / 0.2 * Math.PI)) : 0;
  m.flipL = 8 + 40 * pat; m.flipR = 8; m.lids = track(t, [[13, 0.2], [13.2, 0.6]]); m.look = 0;
  const w = walkPose(t, STEP_T[0], STEP_T[1], MU.x, SMALL.x, 0.35);
  m.x = w.x; m.y = MU.y - w.hop; m.rot = w.rot;
  if (t >= LAND2) {
    const k = clamp((t - LAND2) / 0.35);
    m.squash = 0.09 * (1 - E.out(k)) * Math.cos(k * 6); m.lids = t < 14.55 ? 1 : blink(t, [14.75], 0.15); m.look = 0;
  }
  return m;
}
function smallClump(t, m) {
  if (t < DROP2) return '';
  const top = toWorld(m, 0, -405);
  if (t < LAND2) return clump(SMALL.x, fall(t, DROP2, LAND2, SMALL.y, top.y), 34, 20);
  const u = clamp((t - LAND2) / 0.4);
  let s = clump(top.x, top.y + 6, 44, 24);   // 雪帽子
  if (u < 1) for (let i = 0; i < 6; i++) { const ang = Math.PI * (1.1 + i * 0.16), d = 30 + 70 * E.out(u); s += `<circle cx="${(top.x + Math.cos(ang) * d).toFixed(1)}" cy="${(top.y + Math.sin(ang) * d * 0.6 + u * u * 60).toFixed(1)}" r="${7 - i % 2 * 2}" fill="#fdfeff" stroke="#a9bdd0" stroke-width="2.5" opacity="${(1 - u).toFixed(2)}"/>`; }
  return s;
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
const TAIL_B = simTail(muDisplay, 13, 15, TAIL_A.at(9.5));
function muTail(t) { return t < 13 ? TAIL_A.at(story(t))[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 140, y: 1400 };
function friendWorld(t, voice = true) {
  const w = walkPose(t, 0.6, 3.1, -300, FR.x, 0.3);
  const shout = track(t, [[3.1, 0], [3.22, 1, 'out'], [4.0, 1], [4.6, 0.3, 'io'], [5.4, 0, 'io']]);   // 伸出翅膀喊
  const flipR = 8 + 105 * shout + Math.sin((t - 3.1) * 2 * Math.PI * 3) * 8 * shout;
  const relief = track(t, [[5.2, 0], [5.6, 1, 'io']]);
  let lids = blink(t, [1.9, 2.8, 6.3, 9.6], 0.25 * relief);
  return { x: w.x + 12 * shout, y: FR.y - w.hop, rot: w.rot + 6 * shout + Math.sin(t * 1.3) * 0.8, pose: 'stand', lids, look: 1, squash: Math.sin(t * 2.1 + 1) * 0.012, flipL: 8 + 30 * relief, flipR, mouth: voice ? mouthFrom('cf1', t) : 0, tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 13) return friendWorld(story(t), false);
  const f = friendWorld(9.5); f.mouth = mouthFrom('cf2', t); f.flipR = 8 + 100 * track(t, [[13.3, 0], [13.45, 1, 'out']]); return f;   // 揭曉：在畫面外又喊一次
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t);
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="105" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  const mid = tree(t < 13 ? ts : t) + shadow(f) + shadow(m) + greenPenguin(f) + penguin(m) + bigClump(t < 13 ? ts : 9.5) + smallClump(t, m) + sweat(ts, m);
  return frameSnow({ t, mid, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.4, en: 'Watch out!', text: '小心！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Watch out</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 小心！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">看到危險，提醒別人時用</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">小心！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Watch out <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">哇糗</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">哇！小心，差點出糗！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const steps = (t0, t1, st = 0.26) => { const a = []; for (let x = t0 + 0.1; x < t1; x += st) a.push(['step', +x.toFixed(2)]); return a; };
  const fsteps = (t0, t1) => { const a = []; for (let x = t0 + 0.1; x < t1; x += 0.3) a.push(['fstep', +x.toFixed(2)]); return a; };
  const r = x => +(11 + (x - REP) / 0.9).toFixed(2);   // 重播時間換算
  const ev = [['rustle', 0.2, 0.4], ...steps(0, BRAKE), ...fsteps(0.6, 3.1),
    ['rustle', 3.1, 0.3], ['scuff', BRAKE], ['rustle', 4.2, 0.3], ['whoosh', DROP], ['thud', LAND], ['hopair', LAND + 0.02], ['land', LAND + 0.3],
    ['gulp', 8.6],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['scuff', r(BRAKE)], ['whoosh', r(DROP)], ['thud', r(LAND)],
    ['reveal', 13.0], ['tap', 13.25], ['tap', 13.45], ['step', 13.7], ['step', 13.9], ['whoosh', DROP2 - 0.05], ['splat', LAND2], ['endchime', 14.45]];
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
