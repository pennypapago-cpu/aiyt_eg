// 英文日常 EP05《肚子咕嚕叫，該說 I'm starving》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP04 那個晚上：小幕坐在晾乾的坐墊上，肚子咕嚕叫。朋友問 Hungry?，小幕回 I'm starving!
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep05_starving.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep05_starving.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep05_starving.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, tableOnly, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';
const TEA = '#c98a4a', TEA_DARK = '#a86c34';
const CUSHION = '#f2c14e', CUSHION_DARK = '#c99a2e';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 566], [0.867, 572]]), cy: 1345, z: track(t, [[0, 2.9], [0.867, 3.0]]) }),   // 肚子特寫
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

// ---------------- 肚子咕嚕叫 ----------------
const GROWLS = [0.22, 1.45, 13.95];   // 每次約 0.7 秒
const GROWL_D = 0.7;
const growlAt = t => { for (const g of GROWLS) if (t >= g && t < g + GROWL_D) return (t - g) / GROWL_D; return -1; };
function growlLines(t, m) {   // 肚子兩側冒出的震動線
  const u = growlAt(t); if (u < 0) return '';
  const o = Math.sin(Math.PI * u), j = Math.sin(t * 2 * Math.PI * 14) * 4;
  const bx = m.x, by = m.y - 80, s = m.s || 0.62;
  let g = `<g opacity="${o.toFixed(2)}" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none">`;
  for (const side of [-1, 1]) {
    const x0 = bx + side * (125 * s / 0.62 + 16 + j);
    g += `<path d="M${x0},${by - 40} q${side * 18},14 0,28 q${-side * 18},14 0,28"/>`;
    g += `<path d="M${x0 + side * 28},${by - 28} q${side * 13},11 0,21 q${-side * 13},11 0,21"/>`;
  }
  return g + '</g>';
}

// ---------------- 小幕的黃色坐墊（晾乾了）----------------
const MU = { x: 572, y: 1468 };
function cushionBack() {
  return `<path d="M${MU.x - 150},${MU.y + 4} q0,-34 40,-40 l220,0 q40,6 40,40 q0,26 -40,30 l-220,0 q-40,-4 -40,-30 Z" fill="${CUSHION}" stroke="${INK}" stroke-width="${SW}"/>`;
}
function cushionFront() {
  return `<path d="M${MU.x - 150},${MU.y + 4} q0,26 40,30 l220,0 q40,-4 40,-30 q-130,22 -300,0 Z" fill="${CUSHION_DARK}" stroke="${INK}" stroke-width="4"/>`;
}

// ---------------- 小幕（黃圍巾）：坐在坐墊上 ----------------
function muWorld(t) {
  const u = growlAt(t), wob = u >= 0 ? Math.sin(u * Math.PI) * Math.sin(t * 2 * Math.PI * 9) * 0.03 : 0;   // 肚子咕嚕時身體抖
  // 4.05–4.75：抱著肚子，軟軟地往旁邊倒（重播的就是這一段）
  const flop = track(t, [[4.05, 0], [4.6, 1, 'io'], [4.75, 1], [5.3, 0.55, 'io'], [6.9, 0.55], [7.3, 0.15, 'io']]);
  const sq = wob + 0.1 * flop + Math.sin(t * 2.0) * 0.01;
  const y = MU.y + 10 * flop;
  let lids = track(t, [[0, 0.3], [0.3, 0.05, 'out'], [1.0, 0.2, 'io'], [1.45, 0.2], [1.55, 0, 'out'], [2.6, 0], [2.8, 0.3, 'io'], [4.05, 0.3], [4.5, 0.6, 'io'], [6.9, 0.6], [7.3, 0.3, 'io']]);
  lids = blink(t, [2.2, 3.7, 8.6, 10.2], lids);
  // 1.5 低頭看肚子（眼睛往下＝半閉）；2.6 看朋友
  const look = track(t, [[0, 0], [2.6, 0], [2.8, -1, 'io'], [6.9, -1], [7.3, 0, 'io']]);
  const rot = track(t, [[1.5, 0], [1.65, 4, 'io'], [2.5, 4], [2.7, 0, 'io']]) + 16 * flop;
  const flip = 6 + track(t, [[0.22, 0], [0.4, 18, 'out'], [0.9, 4, 'io']]) - 4 * flop;
  return { x: MU.x, y, rot, pose: 'sit', sink: 0.5, squash: sq, lids, look, flipL: Math.max(0, flip), flipR: Math.max(0, flip), mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 的倒向旁邊
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t); m.look = t < 13 ? -1 : 0;
  m.lids = t < 13 ? blink(t, [12.3], 0.3) : track(t, [[13, 0.3], [13.95, 0.3], [14.1, 0, 'out'], [14.6, 0.1, 'io']]);
  const u = growlAt(t); m.squash = 0.015 + Math.sin(t * 2.0) * 0.01 + (u >= 0 ? Math.sin(u * Math.PI) * Math.sin(t * 2 * Math.PI * 9) * 0.03 : 0);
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

// ---------------- 朋友（綠圍巾）：站在茶几後面滑手機 ----------------
const FR = { x: 205, y: 1292 };
function friendWorld(t) {
  // 一開始低頭滑手機；1.5 秒聽到咕嚕聲抬頭，看小幕的肚子
  let lids = track(t, [[0, 0.55], [1.5, 0.55], [1.62, 0, 'out'], [3.15, 0], [3.3, 0.1, 'io']]);
  lids = blink(t, [2.4, 4.9, 6.4, 9.6], lids);
  const look = track(t, [[0, 0.3], [1.5, 0.3], [1.65, 1, 'out']]);
  const rot = track(t, [[1.5, 0], [1.7, 6, 'out'], [3.15, 6], [3.35, 9, 'io'], [4.2, 4, 'io']]) + Math.sin(t * 1.3) * 1;
  const sq = track(t, [[1.5, 0], [1.6, -0.06, 'out'], [1.85, 0, 'io']]) + Math.sin(t * 2.1 + 1) * 0.012;
  return { x: FR.x, y: FR.y, rot, pose: 'stand', lids, look, squash: sq, phone: true, flipL: 0, flipR: 0, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(6.7); f.lids = blink(t, [12.7, 14.0], 0.1); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const fg = tableOnly() + mug();
  const extra = cushionBack() + penguin(m) + cushionFront() + growlLines(t, m);
  return frame2({ roomOpts: { time: [18, 40], note: null }, front: greenPenguin(f), fg, extra,
    frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.2, en: 'Hungry?', text: '餓了嗎？' },
  { a: 5.45, b: 6.95, en: 'I’m starving!', text: '我餓死了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I’m <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">starving</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(80, 30)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(78, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我餓死了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">不是真的快餓死，是很餓</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(80, -6)}<text y="84" font-size="58" fill="${INK}">我餓死了！</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'I’m starving <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">俺死，打飯</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">餓死了，快去打飯！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['growl', GROWLS[0]], ['growl', GROWLS[1]], ['hopair', 1.55],
    ['rustle', 4.08, 0.45], ['flop', 4.5],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.03, 0.45], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['growl', GROWLS[2]]];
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
