// 英文日常 EP07《在咖啡廳點一樣的，該說 Same here》15 秒直式 Shorts（1080×1920，30fps）
// 新場景：咖啡廳（scene.js 新增 frameCafe）。鏡頭站在櫃台裡，兩隻企鵝從外面的雪裡走進來點熱可可。
// 朋友說 Hot cocoa, please!，小幕指著朋友說 Same here!
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep07_samehere.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep07_samehere.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep07_samehere.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: 160, cy: track(t, [[0, 1262], [0.867, 1256]]), z: track(t, [[0, 3.6], [0.867, 3.75]]) }),   // 櫃台上的熱可可立牌
  B: t => ({ cx: track(t, [[0.867, 530], [3, 540]]), cy: 1055, z: 1.95 }),          // 兩隻走進來
  C: () => ({ cx: 540, cy: 1045, z: 1.85 }),                                          // 雙人中景
  D: t => ({ cx: 700, cy: 1118, z: track(t, [[7, 2.6], [11, 2.66]]) }),             // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.5, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 走進來、冷得發抖 ----------------
const STOP_F = 1.6, STOP_M = 1.9;   // 朋友、小幕走到櫃台前站定
function walk(t, x0, x1, t1) {
  if (t >= t1) return { x: x1, sway: 0, bob: 0 };
  const x = x0 + (x1 - x0) * (t / t1), ph = t * 2 * Math.PI * 2.4, k = clamp((t1 - t) / 0.15);
  return { x, sway: Math.sin(ph) * 6 * k, bob: -Math.abs(Math.sin(ph)) * 8 * k };
}
const shiver = t => (t > 2.0 && t < 3.05 ? Math.sin(t * 2 * Math.PI * 11) * 1.6 * Math.sin(Math.PI * (t - 2.0) / 1.05) : 0);

// ---------------- 熱可可（揭曉時滑上櫃台）----------------
const SERVE = 13.0;
function cocoa(x, y) {
  let s = `<g transform="translate(${x.toFixed(1)},${y})">`;
  s += `<path d="M-30,-62 L31,-62 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<ellipse cx="0.5" cy="-62" rx="30" ry="7" fill="#7a4a2e" stroke="${INK}" stroke-width="3"/>`;
  s += `<rect x="-14" y="-74" width="13" height="11" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="4" y="-72" width="12" height="10" rx="3" fill="#fde6ef" stroke="${INK}" stroke-width="2.5"/>`;
  s += `<path d="M-8,-84 q-8,-14 0,-28 q8,-14 0,-28 M10,-82 q-7,-12 0,-24" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/>`;
  return s + '</g>';
}
function serve(t) {
  if (t < SERVE) return '';
  const k = E.out(clamp((t - SERVE) / 0.45));
  let s = cocoa(FR.x + 40 + 520 * (1 - k), 1318) + cocoa(MU.x - 40 + 340 * (1 - k), 1318);
  // 店員的翅膀從右邊伸進來推杯子，推完縮回去
  const fx = track(t, [[SERVE, 1250], [SERVE + 0.45, MU.x + 80, 'out'], [SERVE + 0.8, MU.x + 80], [SERVE + 1.2, 1300, 'in']]);
  s += `<g transform="translate(${fx.toFixed(1)},1296) rotate(-78)"><ellipse cx="0" cy="45" rx="30" ry="80" fill="#6d6e7a" stroke="${INK}" stroke-width="${SW}"/></g>`;
  return s;
}

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 700, y: 1352 };   // 腳和下半身被櫃台擋住
function muWorld(t) {
  const w = walk(t, 230, MU.x, STOP_M);
  // 4.05–4.75：翅膀指向朋友、點頭兩下（重播的就是這一段）
  const point = track(t, [[4.05, 0], [4.3, 1, 'out'], [5.2, 1], [5.5, 0.35, 'io'], [6.9, 0.35], [7.3, 0, 'io']]);
  const nod = t > 4.2 && t < 4.8 ? Math.max(0, Math.sin((t - 4.2) * 2 * Math.PI * 3.3)) * 0.07 : 0;
  const sq = nod + Math.sin(t * 2.0) * 0.01;
  let lids = track(t, [[0, 0], [5.4, 0], [5.55, 0.3, 'io'], [6.6, 0.3], [6.8, 0.05, 'io']]);
  lids = blink(t, [1.2, 2.6, 3.7, 8.6, 10.2], lids);
  const look = track(t, [[0, 0.3], [STOP_M, 0.3], [2.1, -0.4, 'io'], [3.0, -0.4], [3.15, -1, 'io'], [6.9, -1], [7.3, 0, 'io']]);
  const flipL = 8 + 64 * point + track(t, [[2.0, 0], [2.2, 14, 'io'], [2.9, 14], [3.05, 0, 'io']]);
  const flipR = 8 + track(t, [[2.0, 0], [2.2, 14, 'io'], [2.9, 14], [3.05, 0, 'io']]);
  return { x: w.x, y: MU.y + w.bob, rot: shiver(t) - 4 * point, sway: w.sway, pose: 'stand', squash: sq, lids, look, flipL, flipR, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 指向朋友、點頭
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.look = t < 13 ? -1 : track(t, [[13, -1], [13.3, 0, 'io']]);
  m.lids = t < 13 ? blink(t, [12.3], 0) : track(t, [[13, 0], [13.9, 0], [14.1, 1, 'io']]);   // 熱可可來了，開心閉眼
  m.squash = Math.sin(t * 2.0) * 0.01;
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

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 380, y: 1352 };
function friendWorld(t) {
  const w = walk(t, -60, FR.x, STOP_F);
  let lids = track(t, [[0, 0], [14.0, 0], [14.2, 1, 'io']]);
  lids = blink(t, [1.0, 2.4, 4.9, 6.4, 9.6], lids);
  const look = track(t, [[0, 0.3], [STOP_F, 0.3], [1.8, 0.6, 'io'], [3.0, 0.6], [3.15, 1, 'io'], [5.2, 1], [5.4, 0.6, 'io']]);
  // 3.1 點餐：右翅舉起來
  const order = track(t, [[3.05, 0], [3.25, 1, 'out'], [4.4, 1], [4.7, 0, 'io']]);
  const shake = track(t, [[2.0, 0], [2.2, 14, 'io'], [2.9, 14], [3.05, 0, 'io']]);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[5.6, 0], [5.75, -0.04, 'out'], [6.0, 0, 'io']]);
  return { x: w.x, y: FR.y + w.bob, rot: shiver(t + 0.13), sway: w.sway, pose: 'stand', lids, look, squash: sq, flipL: 8 + shake, flipR: 8 + shake + 52 * order, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(6.7); f.lids = t < 14 ? blink(t, [12.7], 0) : track(t, [[14.0, 0], [14.2, 1, 'io']]); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  return frameCafe({ t, mid: greenPenguin(f) + penguin(m), front: serve(t), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.6, en: 'Hot cocoa, please!', text: '請給我熱可可！' },
  { a: 5.45, b: 6.95, en: 'Same here!', text: '我也一樣！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Same</tspan> here!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我也一樣！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">點餐、回應別人都能用</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">我也一樣！</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Same here <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">誰沒喝</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">誰沒喝？我也要！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [];
  for (let t = 0.1; t < STOP_M; t += 0.21) ev.push(['step', t]);
  ev.push(['rustle', 2.0, 1.0], ['tap', 3.08],
    ['rustle', 4.08, 0.3],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.03, 0.3], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['rustle', SERVE, 0.45], ['clink', SERVE + 0.45]);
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
