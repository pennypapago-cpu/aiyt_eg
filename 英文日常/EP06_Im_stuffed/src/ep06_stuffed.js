// 英文日常 EP06《吃太飽，該說 I'm stuffed》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP05 後面：朋友把大福丟給小幕，小幕一口吞下、肚子鼓起來。朋友再遞一個：One more?，小幕回 I'm stuffed!
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep06_stuffed.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep06_stuffed.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep06_stuffed.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, tableOnly, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';
const CUSHION = '#f2c14e', CUSHION_DARK = '#c99a2e';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 360], [0.867, 366]]), cy: 1205, z: track(t, [[0, 3.3], [0.867, 3.4]]) }),   // 朋友手上的大福特寫
  B: t => ({ cx: track(t, [[0.867, 372], [3, 380]]), cy: 1250, z: 1.8 }),          // 茶几＋朋友＋小幕
  C: () => ({ cx: 410, cy: 1235, z: 1.55 }),                                        // 雙人中景
  D: t => ({ cx: 572, cy: 1300, z: track(t, [[7, 2.3], [11, 2.36]]) }),            // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.5, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 茶几上的空杯 ----------------
const MUG = { x: 225, y: 1318 };
function mug() {
  let s = `<g transform="translate(${MUG.x},${MUG.y})">`;
  s += `<path d="M-32,-65 L33,-65 L28,0 L-27,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M-32,-53 q-26,4 -20,26 q6,16 24,12" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M-12,-25 q8,-14 16,0 q8,-14 16,0" fill="none" stroke="#7aa35a" stroke-width="3"/></g>`;
  return s;
}

// ---------------- 大福與盤子 ----------------
const TOSS = 1.05, CATCH = 1.4;   // 朋友把大福丟出去、小幕用嘴接住吞下
function daifuku(x, y, sc = 1) {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${sc})"><path d="M-22,6 q-2,-26 22,-26 q24,0 22,26 q-22,6 -44,0 Z" fill="#fbf7f0" stroke="${INK}" stroke-width="4"/><circle cx="-8" cy="-8" r="1.8" fill="#d8cfc4"/><circle cx="7" cy="-12" r="1.8" fill="#d8cfc4"/><circle cx="10" cy="-2" r="1.6" fill="#d8cfc4"/><path d="M-12,-10 q4,-5 9,-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
}
// 盤子拿在朋友右翅尖（跟著翅膀角度算位置）
function finTip(o, side = 1) {
  const s = o.s || 0.62, f = side > 0 ? o.flipR : o.flipL;
  const th = (18 + f) * Math.PI / 180, lx = side * (150 + 123 * Math.sin(th)), ly = -190 + 123 * Math.cos(th);
  const r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
function plate(t, f) {
  const p = finTip(f, 1), x = p.x - 6, y = p.y + 4;
  let s = `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="46" ry="11" fill="#f4efe6" stroke="${INK}" stroke-width="4"/>`;
  s += daifuku(x + 14, y - 6, 0.9);                       // 留下來的那個（One more?）
  if (t < TOSS) s += daifuku(x - 16, y - 6, 0.9);         // 被丟出去的那個
  return s;
}
function flyingDaifuku(t, f, m) {
  if (t < TOSS || t >= CATCH) return '';
  const p = finTip(friendWorld(TOSS), 1), u = (t - TOSS) / (CATCH - TOSS);
  const bx = m.x, by = m.y - 140;   // 小幕嘴巴
  const x = p.x - 22 + (bx - p.x + 22) * u, y = (p.y - 12) + (by - p.y + 12) * u - 120 * Math.sin(Math.PI * u);
  return daifuku(x, y, 0.9 * (1 - 0.25 * u));
}

// ---------------- 小幕的黃色坐墊----------------
const MU = { x: 572, y: 1468 };
function cushionBack() {
  return `<path d="M${MU.x - 150},${MU.y + 4} q0,-34 40,-40 l220,0 q40,6 40,40 q0,26 -40,30 l-220,0 q-40,-4 -40,-30 Z" fill="${CUSHION}" stroke="${INK}" stroke-width="${SW}"/>`;
}
function cushionFront() {
  return `<path d="M${MU.x - 150},${MU.y + 4} q0,26 40,30 l220,0 q40,-4 40,-30 q-130,22 -300,0 Z" fill="${CUSHION_DARK}" stroke="${INK}" stroke-width="4"/>`;
}

// ---------------- 小幕（黃圍巾）：坐在坐墊上 ----------------
function muWorld(t) {
  // 接大福：1.0 張嘴，1.4 吞下，肚子鼓起來（squash 變寬＝圓滾滾）
  const full = track(t, [[CATCH, 0], [1.55, 0.17, 'out'], [1.8, 0.12, 'io']]);
  // 4.05–4.75：拍拍肚子、搖頭（重播的就是這一段）；5.4–6.6 揮翅膀說不要了
  const pat = t > 4.05 && t < 4.8 ? Math.abs(Math.sin((t - 4.05) * Math.PI * 4)) : 0;
  const shake = t > 4.05 && t < 4.8 ? Math.sin((t - 4.05) * 2 * Math.PI * 2.6) * 7 * Math.sin(Math.PI * (t - 4.05) / 0.75) : 0;
  const wave = t > 5.4 && t < 6.6 ? Math.sin((t - 5.4) * 2 * Math.PI * 2.2) * clamp((t - 5.4) / 0.2) * clamp((6.6 - t) / 0.25) : 0;
  const sq = full + 0.02 * pat + Math.sin(t * 2.0) * 0.01;
  let lids = track(t, [[0, 0], [CATCH, 0], [1.5, 1, 'out'], [2.4, 1], [2.6, 0.25, 'io'], [4.05, 0.25], [4.2, 0.6, 'io'], [4.8, 0.6], [5.0, 0.25, 'io']]);
  lids = blink(t, [0.6, 3.6, 8.6, 10.2], lids);
  const look = track(t, [[0, -0.8], [TOSS, -0.8], [1.25, 0, 'io'], [2.4, 0], [2.6, -1, 'io'], [6.9, -1], [7.3, 0, 'io']]);
  const mouth = Math.max(mouthFrom('c01', t), track(t, [[0.95, 0], [1.1, 1, 'out'], [CATCH - 0.03, 1], [CATCH + 0.05, 0, 'in']]));
  const flip = 6 + track(t, [[CATCH, 0], [1.55, 26, 'out'], [1.9, 0, 'io']]) + 34 * pat;
  const flipR = Math.max(flip, t > 5.4 && t < 6.6 ? 120 + 18 * wave : 0);
  return { x: MU.x, y: MU.y, rot: shake, pose: 'sit', sink: 0.5, squash: sq, lids, look, flipL: flip, flipR, mouth };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 的拍肚子、搖頭
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t); m.look = t < 13 ? -1 : 0;
  m.lids = t < 13 ? blink(t, [12.3], 0.25) : track(t, [[13, 0.25], [14.0, 0.25], [14.2, 1, 'io']]);   // 揭曉最後滿足地閉眼
  m.squash = 0.12 + Math.sin(t * 2.0) * 0.01;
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

// ---------------- 朋友（綠圍巾）：站在茶几後面，右翅端著大福盤 ----------------
const FR = { x: 205, y: 1292 };
function friendWorld(t) {
  let lids = track(t, [[0, 0.15], [5.8, 0.15], [6.0, 1, 'io'], [6.5, 1], [6.7, 0.15, 'io']]);
  lids = blink(t, [2.4, 4.9, 9.6], lids);
  const look = track(t, [[0, 0.6], [TOSS, 0.6], [1.25, 1, 'io']]);
  // 0.85–1.05 甩翅膀把大福丟出去；3.0 把盤子再往前遞
  const flipR = track(t, [[0, 52], [0.85, 40, 'io'], [TOSS, 66, 'out'], [1.4, 52, 'io'], [3.0, 52], [3.3, 62, 'out'], [5.8, 62], [6.1, 48, 'io']]);
  const rot = track(t, [[0.85, 0], [TOSS, 5, 'out'], [1.4, 2, 'io'], [3.0, 2], [3.3, 7, 'out'], [5.8, 7], [6.1, 3, 'io']]) + Math.sin(t * 1.3) * 1;
  const sq = Math.sin(t * 2.1 + 1) * 0.012;
  return { x: FR.x, y: FR.y, rot, pose: 'stand', lids, look, squash: sq, flipL: 4, flipR, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(6.7); f.lids = blink(t, [12.7, 14.0], 0.15); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const fg = tableOnly() + mug();
  const extra = cushionBack() + penguin(m) + cushionFront() + flyingDaifuku(t, f, m);
  return frame2({ roomOpts: { time: [19, 30], note: null }, front: greenPenguin(f) + plate(t, f), fg, extra,
    frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.2, en: 'One more?', text: '再一個？' },
  { a: 5.45, b: 6.95, en: 'I’m stuffed!', text: '我吃撐了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I’m <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">stuffed</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(86, 32)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(84, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我吃撐了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">stuff＝塞滿，肚子塞滿了</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(86, -6)}<text y="84" font-size="58" fill="${INK}">我吃撐了！</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'I’m stuffed <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">俺撕大福</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">撕了大福吃到撐</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['whoosh', TOSS], ['gulp', CATCH], ['flop', CATCH + 0.12],
    ['tap', 4.1], ['tap', 4.35], ['tap', 4.6], ['rustle', 4.08, 0.6],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['tap', 11.05], ['tap', 11.3], ['tap', 11.55], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['sigh', 14.05]];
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
