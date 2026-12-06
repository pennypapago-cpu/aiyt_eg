// 英文日常 EP14《打不過了，該說 I give up!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP13 後面，同一片雪地。朋友抱起超大雪球走過來問 Ready?，小幕從圍巾抽出白手帕猛揮說 I give up!
// 揭曉時朋友把雪球放下，雪球滾去撞到雪人，雪人的紅帽子彈起來歪掉
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep14_giveup.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep14_giveup.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep14_giveup.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 716], [0.867, 712]]), cy: 1250, z: track(t, [[0, 3.1], [0.867, 3.25]]) }),   // 抱起大雪球
  B: t => ({ cx: track(t, [[0.867, 560], [3, 470]]), cy: 1130, z: 1.75 }),           // 朋友走過來
  C: () => ({ cx: 390, cy: 1104, z: 1.42 }),                                          // 雙人
  D: t => ({ cx: t < 13 ? 220 : track(t, [[13, 220], [13.5, 420, 'io']]), cy: t < 13 ? 1166 : track(t, [[13, 1166], [13.5, 1112, 'io']]), z: t < 13 ? track(t, [[7, 2.6], [11, 2.66]]) : track(t, [[13, 2.66], [13.5, 1.9, 'io']]) }),   // 小幕；揭曉時拉遠
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.6, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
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
const finTip = (o, side) => { const f = side > 0 ? o.flipR : o.flipL, th = (18 + f) * Math.PI / 180; return toWorld(o, side * (150 + 123 * Math.sin(th)), -190 + 123 * Math.cos(th)); };

// ---------------- 雪人（EP12 堆好的，戴紅毛帽）＋雪牆 ----------------
const SM = { x: 560, y: 1400 }, SM_TOP = 1036;
function snowman(hatK = 0) {   // hatK：揭曉時帽子被撞得彈起來（0→1）
  let s = `<ellipse cx="${SM.x}" cy="${SM.y + 4}" rx="110" ry="16" fill="#c9d8e6" opacity=".8"/>`;
  const ball = (cy, r) => `<circle cx="${SM.x}" cy="${cy}" r="${r}" fill="#fdfeff" stroke="${INK}" stroke-width="${SW}"/><path d="M${SM.x - r * 0.55},${cy + r * 0.55} q${r * 0.55},${r * 0.25} ${r * 1.1},0" stroke="#c9d8e6" stroke-width="6" fill="none"/>`;
  s += ball(1320, 80) + ball(1182, 58);
  s += `<path d="M${SM.x - 50},1170 L${SM.x - 120},1130 M${SM.x - 98},1143 L${SM.x - 112},1112 M${SM.x + 50},1170 L${SM.x + 122},1124 M${SM.x + 100},1137 L${SM.x + 118},1108" stroke="#7a5235" stroke-width="7" stroke-linecap="round"/>`;
  s += `<circle cx="${SM.x}" cy="1166" r="6" fill="${INK}"/><circle cx="${SM.x}" cy="1196" r="6" fill="${INK}"/>`;
  s += ball(1080, 44);
  s += `<circle cx="${SM.x - 15}" cy="1070" r="5.5" fill="${INK}"/><circle cx="${SM.x + 15}" cy="1070" r="5.5" fill="${INK}"/>`;
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.25 + i * 0.125); s += `<circle cx="${(SM.x + Math.cos(a) * 22).toFixed(1)}" cy="${(1086 + Math.sin(a) * 12).toFixed(1)}" r="3" fill="${INK}"/>`; }
  s += `<g transform="translate(${SM.x + 4},1080)"><path d="M0,-6 L34,1 L0,7 Z" fill="#f08a2c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
  const hy = SM_TOP - Math.sin(Math.PI * clamp(hatK * 1.4)) * 60, hx = SM.x + 14 * hatK, hr = 26 * hatK;
  return s + `<g transform="translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(${hr.toFixed(1)}) scale(0.4)"><path d="M-118,40 C-118,-60 -60,-118 0,-118 C60,-118 118,-60 118,40 Z" fill="#c8473c" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M-60,-90 L-60,30 M-20,-112 L-20,30 M20,-112 L20,30 M60,-90 L60,30" stroke="#a9362d" stroke-width="6"/>
    <rect x="-128" y="18" width="256" height="48" rx="20" fill="#f3e6d2" stroke="${INK}" stroke-width="${SW}"/><circle cx="0" cy="-128" r="30" fill="#fffaf0" stroke="${INK}" stroke-width="${SW}"/></g>`;
}
function wall() {   // 雪牆：朋友蹲下就整個藏起來（填色往下延伸蓋住蹲下的身體，只在地面以上描邊）
  const top = 'M566,1404 L570,1300 Q578,1268 630,1276 Q690,1260 750,1274 Q820,1266 828,1300 L832,1404';
  let s = `<path d="${top} L836,1640 L562,1640 Z" fill="#fdfeff"/><path d="${top}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  for (const [x, y] of [[640, 1320], [726, 1314], [682, 1366], [758, 1372]]) s += `<path d="M${x - 26},${y} q26,-10 52,0" stroke="#c9d8e6" stroke-width="6" fill="none"/>`;
  return s;
}

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 205, y: 1400 };
const WAVE = 4.35, REP = 4.3;   // 抽出白手帕開始揮；重播 4.3–5.05
function muWorld(t) {
  const scared = track(t, [[3.35, 0], [3.5, 1, 'out'], [6.4, 1], [6.8, 0, 'io']]);
  const shiver = t > 3.5 && t < 6.6 ? Math.sin(t * 2 * Math.PI * 9) * 1.6 : 0;
  const wave = t >= WAVE && t < 6.5 ? 1 : 0;
  const flipR = t < 4.15 ? 8 + 20 * scared : t < WAVE ? track(t, [[4.15, 28], [WAVE, 120, 'out']]) : t < 6.5 ? 120 + Math.sin((t - WAVE) * 2 * Math.PI * 3.2) * 26 : track(t, [[6.5, 120], [6.9, 8, 'io']]);
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[3.35, 0], [3.45, 0.06, 'out'], [3.7, 0.02, 'io'], [6.6, 0.02], [6.9, 0, 'io']]);
  let lids = track(t, [[0, 0], [7, 0]]);
  lids = blink(t, [1.6, 2.7, 8.6, 10.2], lids);
  const look = track(t, [[0, 0.8], [7.0, 0.8], [7.3, 0, 'io']]);
  return { x: MU.x - 10 * scared, y: MU.y, rot: shiver - 4 * scared, pose: 'stand', squash: sq, lids, look, flipL: 8 + 24 * scared, flipR, mouth: mouthFrom('c01', t), hanky: wave || (t >= 4.15 && t < 6.9) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播抽手帕、揮
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.lids = blink(t, [12.3], 0);
  if (t >= 14.0) { m.look = 1; m.lids = track(t, [[14.0, 0], [14.15, 0.45, 'io']]); m.squash = -Math.abs(Math.sin((t - 14.0) * 2 * Math.PI * 2.5)) * 0.05; }   // 看到帽子歪掉，偷笑
  return m;
}
// 白手帕：拿在右翅尖，跟著揮、尾巴飄
function hanky(t, m) {
  if (!m.hanky) return '';
  const p = finTip(m, 1), k = clamp((t - 4.15) / 0.15), sw = Math.sin((t - WAVE) * 2 * Math.PI * 3.2);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(-20 + sw * 18).toFixed(1)}) scale(${k.toFixed(2)})"><path d="M0,0 L54,-8 Q62,14 ${(56 + sw * 6).toFixed(1)},34 Q30,${(30 - sw * 6).toFixed(1)} 4,40 Z" fill="#fffdf8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
}
function sweat(t, m) {
  if (t < 3.5 || t > 6.7) return '';
  let s = '';
  for (let i = 0; i < 2; i++) { const u = ((t - 3.5) * 1.4 + i * 0.5) % 1, p = toWorld(m, 150 - i * 290, -360); s += `<path transform="translate(${p.x.toFixed(1)},${(p.y + u * 30).toFixed(1)}) scale(${(0.9 - i * 0.2).toFixed(2)})" d="M0,-14 Q10,2 0,10 Q-10,2 0,-14 Z" fill="#8ec5ea" stroke="${INK}" stroke-width="3" opacity="${(1 - u).toFixed(2)}"/>`; }
  return s;
}

// ---------------- 超大雪球 ----------------
const LIFT = 0.25, RAISE = 3.0, DROP = 13.55, BUMP = 13.95;
function bigBall(t, f) {
  let x, y;
  const r = 66;
  if (t < DROP) {
    const chest = toWorld(f, 0, -170), lift = track(t, [[0, 0], [LIFT, 0], [0.6, 1, 'out']]);
    const up = track(t, [[RAISE, 0], [RAISE + 0.25, 1, 'out'], [4.2, 1], [4.6, 0.25, 'io'], [13, 0.25]]);
    x = chest.x + 10; y = 1400 - r + (chest.y - (1400 - r)) * lift - up * 190;
  } else {   // 揭曉：放下、滾去撞雪人
    const k = clamp((t - DROP) / (BUMP - DROP)), x0 = toWorld(f, 0, -170).x + 10;
    x = x0 + (SM.x - 140 - x0) * E.out(k); y = 1400 - r - (1 - k) * 70 * (1 - k);
  }
  const rollA = t < DROP ? 0 : (x - 500) * 1.2;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rollA.toFixed(1)})"><circle r="${r}" fill="#fdfeff" stroke="${INK}" stroke-width="${SW}"/><path d="M-36,30 q36,18 72,0 M-20,-30 q14,-6 28,0" stroke="#c9d8e6" stroke-width="6" fill="none"/></g>`;
}
function footprints(t, f) {   // 朋友走過的雪地腳印
  let s = '';
  for (let i = 0; i < 6; i++) { const ts = 1.0 + i * 0.32; if (t < ts) break; const x = 700 - i * 36 - 18; s += `<ellipse cx="${x}" cy="${1408 + (i % 2) * 10}" rx="14" ry="6" fill="#c9d8e6" opacity=".9"/>`; }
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
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(REP + 0.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(REP + t - 11)[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 535, y: 1400 };
function friendWorld(t) {
  const x = track(t, [[0, 700], [0.95, 700], [2.95, FR.x]]);
  const walking = t > 0.95 && t < 2.95, ph = (t - 0.95) / 0.32;
  const hop = walking ? Math.abs(Math.sin(ph * Math.PI)) * 10 : 0;
  const hold = track(t, [[0, 40], [LIFT, 40], [0.6, 100, 'out']]);
  const up = track(t, [[RAISE, 0], [RAISE + 0.25, 1, 'out'], [4.2, 1], [4.6, 0.25, 'io']]);
  const fl = t < DROP ? hold + 50 * up : track(t, [[DROP, 100], [DROP + 0.3, 8, 'io']]);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[LIFT, 0], [LIFT + 0.1, 0.06, 'out'], [0.7, 0, 'io']]);
  let lids = track(t, [[0, 0], [3.0, 0], [3.2, 0.4, 'io'], [6.8, 0.4], [7.0, 0, 'io']]);
  lids = blink(t, [1.4, 2.4], lids);
  const look = track(t, [[0, -0.3], [0.9, -0.3], [1.1, -1, 'io']]);
  const rot = walking ? Math.sin(ph * Math.PI) * 3 : Math.sin(t * 1.3) * 0.8;
  return { x, y: FR.y - hop, rot, pose: 'stand', lids, look, squash: sq, flipL: fl, flipR: fl, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  const f = friendWorld(7.0);
  if (t >= DROP) { f.flipL = f.flipR = track(t, [[DROP, 100], [DROP + 0.3, 8, 'io']]); f.lids = t >= 14.05 ? track(t, [[14.05, 0], [14.2, 1, 'io']]) : 0; f.look = t >= 13.8 ? 1 : -1; }
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tr = t >= 11 && t < 11.75 ? REP + t - 11 : t;
  const hatK = clamp((t - BUMP) / 0.45);
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="105" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  return frameSnow({ t, mid: wall() + snowman(hatK) + footprints(Math.min(t, 7), f) + shadow(f) + shadow(m) + greenPenguin(f) + bigBall(t, f) + penguin(m) + hanky(tr, m) + sweat(tr, m), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.1, en: 'Ready?', text: '準備好了嗎？' },
  { a: 4.55, b: 6.4, en: 'I give up!', text: '我投降！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">give up</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我投降！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">give up＝放棄</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">我投降！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'I give up <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">愛給阿婆</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">我投降！雪球全給阿婆！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const steps = Array.from({ length: 6 }, (_, i) => ['step', +(1.0 + i * 0.32).toFixed(2)]);
  const waves = Array.from({ length: 7 }, (_, i) => ['rustle', +(WAVE + i * 0.31).toFixed(2), 0.12]);
  const ev = [['thud', LIFT + 0.3], ...steps,
    ['whoosh', RAISE], ['sweat', 3.45], ['rustle', 4.15, 0.2], ...waves,
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11 + 4.15 - REP, 0.2], ['rustle', 11.1, 0.12], ['rustle', 11.4, 0.12], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['land', DROP + 0.12], ['poof', BUMP], ['flop', BUMP + 0.42]];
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
