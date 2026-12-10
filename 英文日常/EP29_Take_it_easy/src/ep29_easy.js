// 英文日常 EP29《被按回沙發，要說 Take it easy.》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP28 後面：小幕喝完湯想起來做事 I'm fine, really!，毯子滑下來；朋友把小幕按回沙發、重新蓋好毯子：Take it easy.
// 揭曉：朋友 Take it easy! 一口氣又蓋了三條毯子，小幕被埋到只剩眼睛：Too easy...
//
// 用法：
//   node ep29_easy.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep29_easy.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep29_easy.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frameCafe, frame2, frameSnow, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }

// ---------------- 共用小工具 ----------------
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
function finTip(o, side, len = 123) {   // 翅膀尖端的世界座標（side -1 左翅、+1 右翅；與 scene.js 同一套算法）
  const f = (side < 0 ? o.flipL : o.flipR) || 0, up = Math.max(0, f - 90) / 80 * 130;
  const a = (side < 0 ? 18 + f : -18 - f) * Math.PI / 180;
  return toWorld(o, side * (150 + up * 0.15) - len * Math.sin(a), -190 - up + len * Math.cos(a));
}
const hop = (t, t0, d = 0.25) => Math.max(0, Math.sin(clamp((t - t0) / d) * Math.PI));
function sweatDrop(o, t, t0) {
  const u = (t - t0) / 0.9; if (u < 0 || u > 1) return '';
  return local(o, `<path transform="translate(${o.x > 540 ? 112 : -112},${-300 + 40 * u})" d="M0,-22 q16,22 0,34 q-16,-12 0,-34 Z" fill="#bfe3f5" stroke="${INK}" stroke-width="4" opacity="${Math.min(1, (1 - u) * 3).toFixed(2)}"/>`);
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;   // 11–13 秒重播 REP 起 1.8 秒（0.9 倍速）
const laughAt = (t, t0, ph = 0) => t >= t0 ? Math.abs(Math.sin((t - t0) * 2 * Math.PI * 2.5 + ph)) : 0;

const CAM = {
  A: t => ({ cx: track(t, [[0, 345], [0.867, 340]]), cy: 940, z: track(t, [[0, 2.9], [0.867, 3.05]]) }),   // 沙發上裹毯子的小幕
  B: t => ({ cx: track(t, [[0.867, 560], [3, 540]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 450, cy: 980, z: 1.65 }),
  D: t => t < 13 ? ({ cx: 560, cy: 1020, z: track(t, [[7, 2.35], [11, 2.42]]) })   // 朋友說的，D 鏡對朋友
    : ({ cx: track(t, [[13, 560], [13.3, 440, 'io']]), cy: track(t, [[13, 1020], [13.3, 960, 'io']]), z: track(t, [[13, 2.42], [13.3, 1.7, 'io']]) }),
};
const VO = { c01: 3.05, cf1: 4.35, n01: 7.42, r01: 9.15, cf2: 13.15, c02: 14.25 };
const REP = 3.3;

// ---------------- 位置與動作時間 ----------------
const SOFA = { x: 340, y: 1048 }, FR = { x: 610, y: 1280 }, RISE = [2.95, 3.6], PUSH = [3.75, 4.2], TUCK = 4.6, PILE = [13.35, 13.65, 13.95];
const BLANKET_COLS = [['#d99a7c', '#f3d2bf'], ['#8fa8c2', '#d6e2ee'], ['#8aa36a', '#d4e2c4']];
function blanket(o, slide = 0) {   // 原本的毯子；起身時滑下來
  return local(o, `<g transform="translate(0,${(slide * 120).toFixed(1)})"><path d="M-190,-150 Q-210,-60 -185,40 L185,40 Q210,-60 190,-150 Q120,-200 0,-196 Q-120,-200 -190,-150 Z" fill="${C.throwC}" stroke="${INK}" stroke-width="7"/>
    <path d="M-170,-90 Q0,-120 170,-90 M-180,-20 Q0,-50 180,-20" fill="none" stroke="${C.throwStripe}" stroke-width="10"/></g>`);
}
const redNose = o => local(o, `<ellipse cx="0" cy="-246" rx="26" ry="17" fill="#e86a5a" opacity=".85"/>`);
function pile(o, t) {   // 揭曉：朋友一條一條往上蓋，蓋到只剩眼睛
  let s = '';
  PILE.forEach((t0, i) => {
    const k = clamp((t - t0) / 0.22); if (k <= 0) return;
    const top = -160 - 12 * (i + 1), drop = (1 - E.out(k)) * -260, [c1, c2] = BLANKET_COLS[i];
    s += local(o, `<g transform="translate(0,${drop.toFixed(1)})"><path d="M-200,${top} Q-220,${(top + 120)} -195,40 L195,40 Q220,${(top + 120)} 200,${top} Q100,${top - 14} 0,${top - 12} Q-100,${top - 14} -200,${top} Z" fill="${c1}" stroke="${INK}" stroke-width="7"/>
      <path d="M-180,${top + 50} Q0,${top + 20} 180,${top + 50}" fill="none" stroke="${c2}" stroke-width="12"/></g>`);
  });
  return s;
}

// ---------------- 小幕（想起來做事，被按回去）＋朋友 ----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.5, look = 0.6, rot = 6 + Math.sin(r * 1.1) * 1.5, squash = Math.sin(r * 1.6) * 0.012, y = SOFA.y, flipL = 0, flipR = 0, x = SOFA.x;
  if (r < 13) {
    const up = track(r, [[RISE[0], 0], [RISE[1], 1, 'out'], [PUSH[0], 1], [PUSH[1], 0, 'io']]);
    y -= 70 * up; rot = 6 - 16 * up; x += 30 * up; lids = up > 0.3 ? 0.1 : lids; flipL = 50 * up; flipR = 50 * up;
    if (r > PUSH[0] && r < PUSH[1] + 0.2) { lids = 0; squash += 0.05 * hop(r, PUSH[1] - 0.05, 0.25); }
    if (r > PUSH[1] + 0.2) { lids = 0.55; rot = 8; }
  } else {
    lids = 0.4; look = 1;
    if (t > PILE[0]) lids = 0;
    if (t > PILE[2] + 0.3) lids = 0.6;
  }
  lids = blink(r, [0.6, 2.0, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x, y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0, scarf: 'messy', tail: 0 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x = FR.x, y = FR.y, lids = 0.2, look = -1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (r < 13) {
    if (r > RISE[0] + 0.2) lids = 0;
    const push = track(r, [[PUSH[0] - 0.2, 0], [PUSH[0], 1], [TUCK + 0.4, 1], [TUCK + 0.7, 0]]);
    x = FR.x - 70 * push; rot -= 10 * push; flipL = 8 + 75 * push;
    if (r > PUSH[1]) lids = 0.3;
  } else {
    const k = Math.max(...PILE.map(t0 => track(t, [[t0 - 0.25, 0], [t0 - 0.05, 1], [t0 + 0.15, 0]])));
    x = FR.x - 70; flipL = 8 + 100 * k; flipR = 8 + 100 * k; rot = -8 * k; lids = 0.15;
    if (t > 14.3) lids = 0.25;
  }
  lids = blink(r, [2.6, 8.0, 9.7], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0, tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const slide = r < 13 ? track(r, [[RISE[0], 0], [RISE[1], 1], [TUCK, 1], [TUCK + 0.3, 0]]) : 0;
  let behind = penguin(m) + redNose(m) + blanket(m, slide);
  if (t >= 13) behind += pile(m, t);
  const front = greenPenguin(f) + (t >= 13 ? sweatDrop(m, t, 14.3) : '');
  return frame2({ roomOpts: { time: [15, 0], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.03, b: 4.1, en: "I'm fine, really!", text: '我沒事啦，真的！' },
  { a: 4.33, b: 6.0, en: 'Take it easy.', text: '放輕鬆，別勉強。' },
  { a: 13.13, b: 14.0, en: 'Take it easy!', text: '給我好好休息！' },
  { a: 14.23, b: 15, en: 'Too easy...', text: '太輕鬆了啦……' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Take it <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">easy</tspan>.</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(84, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 放輕鬆、別勉強</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">叫人別緊張、別太拚</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 720, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="80" font-size="54" fill="${INK}">放輕鬆、別勉強</text>`, { w: 720, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'easy <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">一隻</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">放輕鬆，懶懶躺成一隻</text></g>`;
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
  const ev = [['sigh', 0.9], ['rustle', RISE[0], 0.6], ['fstep', 3.5], ['tap', PUSH[0] + 0.05], ['poof', PUSH[1]], ['rustle', TUCK, 0.4],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['poof', r(PUSH[1])],
    ['reveal', 13.0], ['flop', PILE[0] + 0.15], ['flop', PILE[1] + 0.15], ['flop', PILE[2] + 0.15], ['sweat', 14.3], ['endchime', 14.6]];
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
