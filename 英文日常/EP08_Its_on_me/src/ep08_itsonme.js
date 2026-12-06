// 英文日常 EP08《搶著付錢，該說 It's on me》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP07 後面，同一間咖啡廳（scene.js 的 frameCafe）。熱可可喝到一半，店員送來帳單。
// 朋友拿出錢包說 I'll pay!，小幕把帳單拉過來說 It's on me!
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep08_itsonme.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep08_itsonme.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep08_itsonme.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 560], [0.867, 548]]), cy: 1290, z: track(t, [[0, 3.3], [0.867, 3.45]]) }),   // 帳單推上櫃台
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

// ---------------- 帳單 ----------------
const BILL_IN = 0.55, GRAB = 4.05;   // 帳單推到櫃台中間、小幕把帳單拉過去
function billX(t) { return track(t, [[0.05, 900], [BILL_IN, 540, 'out'], [GRAB + 0.1, 540], [GRAB + 0.55, 616, 'io']]); }
function bill(t) {
  const x = billX(t);
  let s = `<g transform="translate(${x.toFixed(1)},1316) rotate(-6)"><path d="M-40,-12 L40,-12 L44,16 L-44,16 Z" fill="#fffdf6" stroke="${INK}" stroke-width="4"/>`;
  s += `<text y="4" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="15" fill="${INK}">BILL $8</text>`;
  s += `<path d="M-30,10 L30,10" stroke="#c9b8a6" stroke-width="3" stroke-dasharray="6 4"/></g>`;
  // 店員的翅膀把帳單推進來，推完縮回去
  const fx = track(t, [[0, 1250], [BILL_IN, 640, 'out'], [0.8, 640], [1.25, 1300, 'in']]);
  if (t < 1.3) s += `<g transform="translate(${fx.toFixed(1)},1300) rotate(-80) scale(0.7)"><ellipse cx="0" cy="45" rx="30" ry="80" fill="#6d6e7a" stroke="${INK}" stroke-width="${SW}"/></g>`;
  return s;
}
// 翅膀尖的位置（錢包拿在朋友右翅尖）
function finTip(o, side = 1) {
  const s = o.s || 0.62, f = side > 0 ? o.flipR : o.flipL;
  const th = (18 + f) * Math.PI / 180, lx = side * (150 + 123 * Math.sin(th)), ly = -190 + 123 * Math.cos(th);
  const r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
const WALLET = [2.0, 6.2];   // 朋友拿出錢包、收回去
function wallet(t, f) {
  if (t < WALLET[0] || t > WALLET[1]) return '';
  const p = finTip(f, 1), o = clamp((t - WALLET[0]) / 0.15) * clamp((WALLET[1] - t) / 0.2);
  return `<g opacity="${o.toFixed(2)}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(-12)"><rect x="-26" y="-18" width="52" height="36" rx="6" fill="#9a5b34" stroke="${INK}" stroke-width="4"/><path d="M-26,-4 L26,-4" stroke="#7a4426" stroke-width="3"/><circle cx="16" cy="6" r="4" fill="#e9c46a" stroke="${INK}" stroke-width="2"/></g>`;
}

// ---------------- 熱可可（EP07 送來的那兩杯）----------------
function cocoa(x, y, steam = 0) {
  let s = `<g transform="translate(${x.toFixed(1)},${y})">`;
  s += `<path d="M-30,-62 L31,-62 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<ellipse cx="0.5" cy="-62" rx="30" ry="7" fill="#7a4a2e" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M-8,-74 q-8,-14 0,-28 q8,-14 0,-28 M10,-72 q-7,-12 0,-24" fill="none" stroke="#fff" stroke-width="4" opacity="${(0.55 + 0.3 * Math.sin(steam)).toFixed(2)}"/>`;
  return s + '</g>';
}
function counterStuff(t) { return cocoa(FR.x + 40, 1318, t * 2) + cocoa(MU.x + 70, 1318, t * 2 + 1) + bill(t); }

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 700, y: 1352 };
function muWorld(t) {
  // 4.05–4.75：左翅伸過去把帳單拉過來、搖頭（重播的就是這一段）
  const reach = track(t, [[GRAB, 0], [GRAB + 0.2, 1, 'out'], [GRAB + 0.6, 1], [5.1, 0.3, 'io'], [6.9, 0.3], [7.3, 0, 'io']]);
  const shake = t > 4.25 && t < 4.9 ? Math.sin((t - 4.25) * 2 * Math.PI * 3) * 6 * Math.sin(Math.PI * (t - 4.25) / 0.65) : 0;
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[5.4, 0], [5.6, -0.04, 'out'], [6.4, -0.04], [6.7, 0, 'io']]);
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io'], [5.4, 0], [5.6, 0.3, 'io'], [6.6, 0.3], [6.8, 0.05, 'io']]);
  lids = blink(t, [1.6, 2.7, 3.7, 8.6, 10.2], lids);
  const look = track(t, [[0, 0], [0.6, 0], [0.8, -0.7, 'io'], [2.0, -0.7], [2.15, -1, 'io'], [6.9, -1], [7.3, 0, 'io']]);
  const flipL = 8 + 56 * reach;
  return { x: MU.x, y: MU.y, rot: shake, pose: 'stand', squash: sq, lids, look, flipL, flipR: 8, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(GRAB + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 拉帳單、搖頭
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.look = t < 13 ? -1 : track(t, [[13, -1], [13.3, 0, 'io']]);
  m.lids = t < 13 ? blink(t, [12.3], 0.05) : track(t, [[13, 0.05], [13.9, 0.05], [14.1, 0.4, 'io']]);
  m.squash = Math.sin(t * 2.0) * 0.01 + (t < 13.9 ? 0 : track(t, [[13.9, 0], [14.15, -0.07, 'out']]));   // 揭曉最後挺起胸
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
  let lids = track(t, [[0, 0.6], [0.6, 0.6], [0.8, 0, 'io']]);
  lids = blink(t, [1.4, 2.6, 4.9, 9.6], lids);
  const look = track(t, [[0, 0], [0.6, 0], [0.8, 0.7, 'io'], [4.3, 0.7], [4.45, 1, 'io']]);
  // 2.0 拿出錢包舉起來；5.9 收回去
  const hold = track(t, [[1.9, 0], [2.15, 1, 'out'], [5.8, 1], [6.15, 0, 'io']]);
  const rot = track(t, [[3.1, 0], [3.3, 4, 'out'], [4.2, 4], [4.4, 0, 'io']]) + Math.sin(t * 1.3);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[4.4, 0], [4.55, 0.05, 'out'], [4.9, 0, 'io']]);
  return { x: FR.x, y: FR.y, rot, pose: 'stand', lids, look, squash: sq, flipL: 8, flipR: 8 + 60 * hold, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(GRAB + (t - 11)), { mouth: 0 });
  const f = friendWorld(6.7); f.lids = t < 13.9 ? blink(t, [12.7], 0) : track(t, [[13.9, 0], [14.1, 1, 'io']]); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tw = t >= 11 ? 7 : t;   // 重播段之後帳單維持在小幕那邊
  return frameCafe({ t, mid: greenPenguin(f) + penguin(m), front: counterStuff(tw) + wallet(t, f), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.3, en: 'I’ll pay!', text: '我來付！' },
  { a: 5.45, b: 6.95, en: 'It’s on me!', text: '我請客！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">It’s <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">on me</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我請客！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">on me＝算在我身上</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">我請客！</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'It’s on me <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">一次俺買</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">這一次，俺買單！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['rustle', 0.05, 0.5], ['tap', BILL_IN],
    ['rustle', 2.0, 0.25], ['latch2', 2.12],
    ['rustle', GRAB + 0.1, 0.45],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.1, 0.45], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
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
