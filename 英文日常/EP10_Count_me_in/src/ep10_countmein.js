// 英文日常 EP10《揪團堆雪人，該說 Count me in!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP09 後面，同一間咖啡廳，窗外下雪。朋友把「SNOWMAN TEAM」報名表推上櫃台（第一格已蓋綠腳印），
// 說 Let's build a snowman!，小幕舉翅膀說 Count me in!，在第二格蓋上黃腳印
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep10_countmein.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep10_countmein.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep10_countmein.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 530], [0.867, 524]]), cy: 1250, z: track(t, [[0, 3.6], [0.867, 3.75]]) }),   // 報名表推上櫃台
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: 1055, z: 1.95 }),          // 朋友看窗外下雪
  C: () => ({ cx: 540, cy: 1045, z: 1.85 }),                                          // 雙人中景
  D: t => ({ cx: 700, cy: 1118, z: track(t, [[7, 2.6], [11, 2.66]]) }),             // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.7, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 700, y: 1352 };
const RAISE = 4.5, STAMP = 5.3, REP = 4.6;   // 舉翅膀、蓋章；重播 4.6–5.35（舉手→蓋章）
const PRESS_FLIP = 30;   // 蓋章時左翅角度，第二格的位置就是這個姿勢的翅尖
function finTip(o, side = 1) {
  const s = o.s || 0.62, f = side > 0 ? o.flipR : o.flipL;
  const th = (18 + f) * Math.PI / 180, lx = side * (150 + 123 * Math.sin(th)), ly = -190 + 123 * Math.cos(th);
  const r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
const BOX2 = finTip({ x: MU.x, y: MU.y, flipL: PRESS_FLIP, flipR: 8 }, -1), BOX1 = { x: BOX2.x - 60, y: BOX2.y };
function muWorld(t) {
  const up = track(t, [[RAISE, 0], [RAISE + 0.15, 1, 'out'], [6.2, 1], [6.6, 0, 'io']]);   // 右翅高舉
  // 左翅：拿起印章 → 抬高 → 5.3 往下蓋 → 抬起 → 放下
  const flipL = track(t, [[4.85, 8], [5.05, 70, 'io'], [5.18, 74], [STAMP, PRESS_FLIP, 'in'], [5.45, PRESS_FLIP], [5.65, 66, 'out'], [6.0, 66], [6.35, 8, 'io']]);
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[RAISE, 0], [RAISE + 0.12, -0.05, 'out'], [4.9, 0, 'io'], [STAMP - 0.05, 0], [STAMP + 0.03, 0.05, 'out'], [STAMP + 0.25, 0, 'io']]);
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io']]);
  lids = blink(t, [1.7, 2.9, 3.9, 8.6, 10.2], lids);
  const look = track(t, [[0, 0], [0.6, 0], [0.8, -0.6, 'io'], [1.3, -0.6], [1.5, -1, 'io'], [4.9, -1], [5.05, -0.5, 'io'], [5.8, -0.5], [6.0, -1, 'io'], [7.0, -1], [7.3, 0, 'io']]);
  return { x: MU.x, y: MU.y, rot: 0, pose: 'stand', squash: sq, lids, look, flipL, flipR: 8 + 142 * up, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播舉手→蓋章
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.look = t < 13 ? 0 : track(t, [[13, 0], [13.3, -0.5, 'io']]);
  m.lids = t < 13 ? blink(t, [12.3], 0) : blink(t, [13.6], 0);
  if (t >= 13.9) { const u = track(t, [[13.9, 0], [14.15, 1, 'out']]); m.flipR = 8 + 142 * u; m.squash += -0.05 * u; }
  return m;
}
// 印章：握在小幕左翅尖，4.95–6.1 出現
function stampTool(t, m) {
  if (t < 4.95 || t > 6.1) return '';
  const p = finTip(m, -1), o = clamp((t - 4.95) / 0.12) * clamp((6.1 - t) / 0.15);
  return `<g opacity="${o.toFixed(2)}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})">
    <rect x="-17" y="-8" width="34" height="14" rx="3" fill="${C.scarf}" stroke="${INK}" stroke-width="4"/>
    <rect x="-5" y="-34" width="10" height="28" fill="#9a5b34" stroke="${INK}" stroke-width="4"/>
    <circle cx="0" cy="-40" r="11" fill="#9a5b34" stroke="${INK}" stroke-width="4"/></g>`;
}
// 企鵝腳印章
const footprint = (x, y, col, k = 1) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})" fill="${col}" opacity=".92"><ellipse cx="0" cy="6" rx="9" ry="8"/><ellipse cx="-9" cy="-7" rx="4" ry="7" transform="rotate(-25,-9,-7)"/><ellipse cx="0" cy="-10" rx="4" ry="7"/><ellipse cx="9" cy="-7" rx="4" ry="7" transform="rotate(25,9,-7)"/></g>`;
// 報名表（畫在兩隻中間的層，小幕的翅膀和印章會蓋在它上面）
function board(t) {
  const dx = track(t, [[0.05, -170], [0.42, 0, 'out']]);
  const L = BOX1.x - 48, R = BOX2.x + 44, top = 1196, bot = 1310;
  let s = `<g transform="translate(${dx.toFixed(1)},0)" font-family="DejaVu Sans" text-anchor="middle">`;
  s += `<path d="M${L},${bot} L${L + 6},${top} L${R - 6},${top} L${R},${bot} Z" fill="#fffdf6" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="${(L + R) / 2 - 22}" y="${top - 10}" width="44" height="16" rx="4" fill="#9aa3ad" stroke="${INK}" stroke-width="4"/>`;
  s += `<text x="${(L + R) / 2}" y="${top + 30}" font-size="17" font-weight="bold" fill="${INK}">SNOWMAN</text><text x="${(L + R) / 2}" y="${top + 50}" font-size="17" font-weight="bold" fill="${INK}">TEAM ☃</text>`;
  for (const bx of [BOX1, BOX2]) s += `<rect x="${(bx.x - 19).toFixed(1)}" y="${(bx.y - 19).toFixed(1)}" width="38" height="38" rx="4" fill="none" stroke="#8a7a6c" stroke-width="3" stroke-dasharray="6 4"/>`;
  s += footprint(BOX1.x, BOX1.y, '#5f9e62');
  if (t >= STAMP) s += footprint(BOX2.x, BOX2.y, C.scarf, 1 + 0.25 * (1 - clamp((t - STAMP) / 0.15)));
  return s + '</g>';
}

// ---------------- 熱可可 ----------------
function cocoa(x, y, steam = 0) {
  let s = `<g transform="translate(${x.toFixed(1)},${y})">`;
  s += `<path d="M-30,-62 L31,-62 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<ellipse cx="0.5" cy="-62" rx="30" ry="7" fill="#7a4a2e" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M-8,-74 q-8,-14 0,-28 q8,-14 0,-28 M10,-72 q-7,-12 0,-24" fill="none" stroke="#fff" stroke-width="4" opacity="${(0.55 + 0.3 * Math.sin(steam)).toFixed(2)}"/>`;
  return s + '</g>';
}
function counterStuff(t) { return cocoa(FR.x - 40, 1318, t * 2) + cocoa(MU.x + 80, 1318, t * 2 + 1); }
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
const FR = { x: 380, y: 1352 };
function friendWorld(t) {
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io']]);
  lids = blink(t, [1.9, 2.7, 4.3, 9.6], lids);
  // 0.8 看窗外的雪（往左上），2.85 轉頭看小幕
  const look = track(t, [[0, 0], [0.6, 0], [0.9, -0.7, 'io'], [2.8, -0.7], [2.95, 1, 'io']]);
  // 0–0.5 右翅把報名表推過去；3.1–4.4 說話時右翅舉高
  const push = track(t, [[0, 0.8], [0.42, 1, 'out'], [0.6, 1], [0.95, 0, 'io']]);
  const cheer = track(t, [[3.05, 0], [3.2, 1, 'out'], [4.3, 1], [4.6, 0, 'io']]);
  const rot = track(t, [[3.05, 0], [3.25, 4, 'out'], [4.3, 4], [4.6, 0, 'io']]) + Math.sin(t * 1.3);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[STAMP, 0], [STAMP + 0.12, -0.05, 'out'], [STAMP + 0.5, 0, 'io']]);
  return { x: FR.x, y: FR.y, rot, pose: 'stand', lids, look, squash: sq, flipL: 8, flipR: 8 + 60 * push + 125 * cheer, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  const f = friendWorld(7.0);
  if (t >= 13.9) { const u = track(t, [[13.9, 0], [14.15, 1, 'out']]); f.flipR = 8 + 130 * u; f.lids = track(t, [[13.9, 0], [14.1, 1, 'io']]); }
  else f.lids = blink(t, [12.7], 0);
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tb = t >= 11 && t < 11.75 ? REP + t - 11 : t;   // 重播時印章跟著重來；之後兩格都有腳印
    return frameCafe({ t, mid: greenPenguin(f) + board(tb) + penguin(m) + stampTool(tb, m), front: counterStuff(t), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.45, en: 'Let’s build a snowman!', text: '我們去堆雪人吧！' },
  { a: 4.65, b: 6.2, en: 'Count me in!', text: '算我一份！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Count me in</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(84, 30)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="46" font-size="58" fill="${INK}">＝ 算我一份！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">count＝算，把我算進去</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="84" font-size="58" fill="${INK}">算我一份！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Count me in <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">看名印</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">看！名字印上去，算我一份！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['whoosh', 0.06], ['tap', 0.42],
    ['rustle', 0.9, 0.25], ['rustle', 3.05, 0.3],
    ['rustle', RAISE, 0.2], ['rustle', 4.9, 0.25], ['land', STAMP], ['subpop', STAMP + 0.02],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.0, 0.2], ['land', 11 + STAMP - REP], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['ding', 14.15]];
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
