// 英文日常 EP27《感冒不舒服，要說 I'm under the weather.》15 秒直式 Shorts（1080×1920，30fps）
// 隔天早上，小幕感冒了，裹著毯子坐在沙發上，嘴裡含溫度計、紅鼻子、一直咳。朋友開門進來 You okay?，小幕：I'm under the weather.
// 揭曉：小幕頭上真的冒出一朵小雨雲在下雨，朋友 You really are!，撐開綠色雨傘幫小幕擋雨
//
// 用法：
//   node ep27_weather.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep27_weather.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep27_weather.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 372], [0.867, 368]]), cy: 900, z: track(t, [[0, 3.2], [0.867, 3.35]]) }),   // 嘴裡的溫度計
  B: t => ({ cx: track(t, [[0.867, 560], [3, 540]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 470, cy: 980, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 360, cy: 930, z: track(t, [[7, 2.45], [11, 2.52]]) })
    : ({ cx: track(t, [[13, 360], [13.3, 430, 'io']]), cy: track(t, [[13, 930], [13.3, 900, 'io']]), z: track(t, [[13, 2.52], [13.3, 1.65, 'io']]) }),
};
const VO = { cf1: 3.1, c01: 3.75, n01: 7.42, r01: 9.15, cf2: 13.75 };
const REP = 3.0;

// ---------------- 位置與動作時間 ----------------
const SOFA = { x: 340, y: 1048 }, DOOR = { x: 1010, y: 1196 }, FR1 = { x: 690, y: 1275 }, FR2 = { x: 560, y: 1285 };
const OPEN = [1.0, 1.35], IN = [1.4, 2.8], COUGH = [1.1, 5.4], CLOUD = 13.05, UMB = [13.9, 14.15], STEPIN = [13.2, 13.6];
function blanket(o) {   // 小幕裹著毯子（只露出頭）
  return local(o, `<path d="M-190,-150 Q-210,-60 -185,40 L185,40 Q210,-60 190,-150 Q120,-200 0,-196 Q-120,-200 -190,-150 Z" fill="${C.throwC}" stroke="${INK}" stroke-width="7"/>
    <path d="M-170,-90 Q0,-120 170,-90 M-180,-20 Q0,-50 180,-20" fill="none" stroke="${C.throwStripe}" stroke-width="10"/>`);
}
function sickFace(o, t) {   // 紅鼻子、發燒的熱氣線、溫度計
  let s = local(o, `<ellipse cx="0" cy="-246" rx="26" ry="17" fill="#e86a5a" opacity=".85"/>
    <g transform="translate(36,-236) rotate(-24)"><rect x="0" y="-8" width="110" height="16" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><rect x="60" y="-4" width="${(30 + 8 * Math.sin(t * 2)).toFixed(1)}" height="8" fill="#d24b3a"/><circle cx="110" cy="0" r="10" fill="#d24b3a" stroke="${INK}" stroke-width="5"/></g>`);
  const hot = local(o, `<g fill="none" stroke="#e86a5a" stroke-width="6" stroke-linecap="round" opacity="${(0.6 + 0.4 * Math.sin(t * 4)).toFixed(2)}">${[-60, 0, 60].map((x, i) => `<path d="M${x},${-420 - 10 * Math.sin(t * 3 + i)} q14,-14 0,-28 q-14,-14 0,-28"/>`).join('')}</g>`);
  return s + hot;
}
function display(o, t) {   // A 鏡：溫度計顯示 38.5°
  const p = toWorld(o, 120, -280);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(-20)"><rect x="-40" y="-20" width="80" height="34" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="3"/><text y="5" font-size="22" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="#d24b3a">38.5°</text></g>`;
}
function rainCloud(t, o) {   // 揭曉：頭上真的有一朵小雨雲
  const k = E.back(clamp((t - CLOUD) / 0.35)); if (k <= 0) return '';
  const c = toWorld(o, 0, -520), x = c.x + 6 * Math.sin(t * 2), y = c.y;
  let s = '';
  // 雨滴（雲出現後才下），傘撐開後落在傘上
  if (t > CLOUD + 0.3) {
    const umbOn = t > UMB[1];
    for (let i = 0; i < 9; i++) { const u = ((t * 1.8 + i * 0.37) % 1), dx = -70 + (i % 5) * 34 + (i > 4 ? 16 : 0), y0 = y + 30, y1 = umbOn ? y + 70 : y + 175, yy = y0 + (y1 - y0) * u; s += `<path d="M${(x + dx).toFixed(1)},${yy.toFixed(1)} l-3,16" stroke="#6fa8c9" stroke-width="5" stroke-linecap="round" opacity="${(1 - u * 0.5).toFixed(2)}"/>`; }
  }
  s += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})" fill="#9aa4b0" stroke="${INK}" stroke-width="5"><path d="M-95,20 Q-120,20 -112,-6 Q-110,-34 -76,-30 Q-70,-66 -30,-62 Q-6,-92 30,-70 Q66,-82 76,-44 Q112,-44 110,-10 Q118,20 90,20 Z"/></g>`;
  return s;
}
function umbrella(t, tip, o) {   // 朋友幫小幕撐傘
  const k = E.out(clamp((t - UMB[0]) / (UMB[1] - UMB[0]))); if (k <= 0) return '';
  const top = toWorld(o, 0, -470), cx = top.x + 20, cy = top.y + 10, w = 40 + 140 * k;
  return `<path d="M${tip.x.toFixed(1)},${tip.y.toFixed(1)} L${cx.toFixed(1)},${cy.toFixed(1)}" stroke="${INK}" stroke-width="7"/>
    <path d="M${(cx - w).toFixed(1)},${(cy + 10).toFixed(1)} Q${cx.toFixed(1)},${(cy - 110 * k).toFixed(1)} ${(cx + w).toFixed(1)},${(cy + 10).toFixed(1)} Q${(cx + w / 2).toFixed(1)},${(cy - 10).toFixed(1)} ${cx.toFixed(1)},${(cy + 10).toFixed(1)} Q${(cx - w / 2).toFixed(1)},${(cy - 10).toFixed(1)} ${(cx - w).toFixed(1)},${(cy + 10).toFixed(1)} Z" fill="${GREEN}" stroke="${INK}" stroke-width="6"/>`;
}

// ---------------- 小幕（坐在沙發上裹毯子）＋朋友（綠圍巾）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.55, look = 0.5, rot = 6 + Math.sin(r * 1.1) * 1.5, squash = Math.sin(r * 1.6) * 0.012, mouth = 0, y = SOFA.y;
  for (const c of [1.1, 2.3, 5.4]) { const k = hop(r, c, 0.3); rot -= 6 * k; squash += 0.05 * k; if (k > 0) lids = 1; }   // 咳嗽
  if (r > 3.6 && r < 13) { lids = 0.65; look = 1; }
  if (t >= 13) { lids = t > CLOUD + 0.3 ? 0.65 : 0.55; look = 0; if (t > UMB[1]) lids = 0.4; }
  lids = blink(r, [0.5, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x: SOFA.x, y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL: 0, flipR: 0, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x = FR1.x, y = FR1.y, lids = 0.25, look = -1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, squash = Math.sin(r * 2.1 + 1) * 0.008, vis = 1;
  if (r < 13) {
    if (r < IN[0]) vis = 0;
    else if (r < IN[1]) { const k = (r - IN[0]) / (IN[1] - IN[0]); x = DOOR.x + (FR1.x - DOOR.x) * k; y = DOOR.y + (FR1.y - DOOR.y) * k - 9 * Math.abs(Math.sin(k * 12)); rot = 4 * Math.sin(k * 12); }
    if (r > 3.0) { const k = track(r, [[3.0, 0], [3.25, 1], [6, 1], [6.3, 0]]); rot -= 8 * k; lids = 0.15; flipL = 8 + 30 * k; }   // 彎腰關心
    if (r > 4.7) lids = 0.4;
  } else {
    const k = E.io(clamp((t - STEPIN[0]) / (STEPIN[1] - STEPIN[0])));
    x = FR1.x + (FR2.x - FR1.x) * k; y = FR1.y + (FR2.y - FR1.y) * k;
    lids = t > CLOUD + 0.2 ? 0 : 0.3;
    flipL = 8 + 130 * clamp((t - UMB[0] + 0.15) / 0.2);
    if (t > 14.3) lids = 0.3;
  }
  lids = blink(r, [3.0, 8.0, 9.7], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0, tail: Math.sin(r * 2.4) * 2, vis };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let behind = penguin(m) + blanket(m) + sickFace(m, r);
  if (shot === 'A') behind += display(m, r);
  let front = f.vis ? greenPenguin(f) : '';
  if (t >= 13) front += rainCloud(t, m) + umbrella(t, finTip(f, -1, 115), m);
  const doorOpen = clamp((r - OPEN[0]) / (OPEN[1] - OPEN[0]));
  return frame2({ roomOpts: { time: [8, 10], note: null, lampOn: false, doorOpen, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 3.7, en: 'You okay?', text: '你還好嗎？' },
  { a: 3.73, b: 5.6, en: "I'm under the weather.", text: '我身體不太舒服。' },
  { a: 13.73, b: 15, en: 'You really are!', text: '你還真的是！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I'm under the <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">weather</tspan>.</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(58, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(56, -40)}<text y="44" font-size="54" fill="${INK}">＝ 我身體不太舒服</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">小感冒、沒精神時的委婉說法</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 880, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(58, -6)}<text y="80" font-size="54" fill="${INK}">我身體不太舒服</text>`, { w: 880, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'weather <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">威惹</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">被天氣「惹」病了</text></g>`;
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
  const ev = [['cough', 1.1], ['latch', OPEN[0] - 0.05], ['creak', OPEN[0]], ['fstep', 1.6], ['fstep', 1.95], ['fstep', 2.3], ['fstep', 2.65], ['cough', 2.3], ['rustle', 3.0, 0.3], ['sigh', 4.7], ['cough', 5.4],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['rustle', r(3.0), 0.3],
    ['reveal', 13.0], ['poof', CLOUD], ['rain', CLOUD + 0.3], ['fstep', 13.3], ['fstep', 13.55], ['umbrella', UMB[0]], ['endchime', 14.4]];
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
