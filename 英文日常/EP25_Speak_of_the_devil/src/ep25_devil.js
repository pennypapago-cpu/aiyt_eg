// 英文日常 EP25《說曹操曹操到，要說 Speak of the devil!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP24 後面：朋友離開一下，小幕在咖啡廳講電話抱怨 My friend? So slow...，朋友剛好從左邊走回來拍肩 Hey!，小幕嚇一跳：Speak of the devil!
// 揭曉：朋友身後牆上的影子長出惡魔角和尾巴，頭上也冒出紅色小角，小幕：Speak of the devil...
//
// 用法：
//   node ep25_devil.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep25_devil.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep25_devil.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 748], [0.867, 744]]), cy: 1150, z: track(t, [[0, 3.3], [0.867, 3.45]]) }),   // 手機貼在耳邊
  B: t => ({ cx: track(t, [[0.867, 560], [3, 570]]), cy: track(t, [[0.867, 1140], [3, 1155]]), z: track(t, [[0.867, 1.95], [3, 2.02]]) }),
  C: () => ({ cx: 540, cy: 1150, z: 2.0 }),
  D: t => t < 13 ? ({ cx: 640, cy: 1110, z: track(t, [[7, 2.5], [11, 2.58]]) })
    : ({ cx: track(t, [[13, 640], [13.3, 540, 'io']]), cy: track(t, [[13, 1110], [13.3, 1120, 'io']]), z: track(t, [[13, 2.58], [13.3, 1.9, 'io']]) }),
};
const VO = { c01: 3.05, cf1: 4.75, c02: 5.15, n01: 7.42, r01: 9.15, c03: 13.75 };
const REP = 4.0;

// ---------------- 位置與動作時間 ----------------
const MU = { x: 650, y: 1352 }, FR0 = { x: 90, y: 1352 }, FR = { x: 400, y: 1352 };
const WALK = [3.5, 4.45], TAP = 4.75, JUMP = 4.85, HORNS = 13.25, SHADOW = [13.1, 13.5];
const frX = t => t < 13 ? FR0.x + (FR.x - FR0.x) * E.io(clamp((t - WALK[0]) / (WALK[1] - WALK[0]))) : FR.x;
function phone(p, rot) {   // 手機貼在耳邊
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)})"><rect x="-22" y="-40" width="44" height="80" rx="9" fill="#f4efe6" stroke="${INK}" stroke-width="5"/><rect x="-15" y="-31" width="30" height="58" rx="4" fill="#6fa8c9" stroke="${INK}" stroke-width="3"/></g>`;
}
function talkBubble(t, x, y) {   // A、B 鏡：電話那頭在講話（小波浪）
  if (t > 3.0) return '';
  let s = `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round">`;
  for (let i = 0; i < 3; i++) { const ph = (t * 1.5 + i / 3) % 1; s += `<path d="M${(x + 26 + ph * 40).toFixed(1)},${(y - 22 - ph * 6).toFixed(1)} q12,22 0,44" opacity="${(1 - ph).toFixed(2)}"/>`; }
  return s + '</g>';
}
function wallShadow(t, f) {   // 揭曉：朋友身後牆上的影子長出惡魔角和尾巴
  const k = E.out(clamp((t - SHADOW[0]) / (SHADOW[1] - SHADOW[0]))); if (k <= 0) return '';
  const x = f.x + 60, y = f.y - 150, sc = 0.9 + 0.5 * k;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${sc.toFixed(3)})" fill="#3a2418" opacity="${(0.35 * k).toFixed(3)}">
    <ellipse cx="0" cy="0" rx="120" ry="150"/><path d="M-70,-120 L-95,-215 L-30,-140 Z M70,-120 L95,-215 L30,-140 Z"/>
    <path d="M110,60 q90,10 100,-60 l24,-14 l-6,40 l-22,-8 q-14,70 -96,62 Z"/></g>`;
}
function horns(o, t) {   // 朋友頭上冒出紅色小惡魔角
  const k = E.back(clamp((t - HORNS) / 0.3)); if (k <= 0) return '';
  return local(o, `<g transform="translate(0,-378) scale(${k.toFixed(3)})" fill="#d24b3a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M-95,40 Q-120,-20 -80,-60 Q-82,-10 -40,22 Z"/><path d="M95,40 Q120,-20 80,-60 Q82,-10 40,22 Z"/></g>`);
}
function tapMark(t, p) {   // 拍肩膀的小爆線
  const u = (t - TAP) / 0.3; if (u < 0 || u > 1) return '';
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}">`;
  for (let i = 0; i < 3; i++) { const a = -Math.PI * 0.75 + i * 0.4, r0 = 18 + 20 * u; s += `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} l${(Math.cos(a) * 18).toFixed(1)},${(Math.sin(a) * 18).toFixed(1)}"/>`; }
  return s + '</g>';
}

// ---------------- 小幕（講電話）＋朋友（從左邊走進來）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.3, look = 0, mouth = 0, flipL = 8, flipR = 112, rot = Math.sin(r * 1.2) * 0.8, y = MU.y, squash = Math.sin(r * 2) * 0.008;
  if (r < 13) {
    if (r < 3.0) { rot += 3 * Math.sin(r * 5); lids = 0.25; }   // 一邊聽一邊點頭
    else if (r < JUMP) { lids = 0.45; rot = 3; flipL = 8 + 14 * Math.abs(Math.sin(r * 3)); }   // 抱怨朋友很慢
    else { const j = hop(r, JUMP, 0.3); y -= 34 * j; squash -= 0.05 * j; lids = 0; look = -1; flipL = 8 + 90 * clamp((r - JUMP) / 0.12); rot = -3; if (r > 5.9) { lids = 0.35; flipL = 8 + 50 * clamp((6.1 - r) / 0.2); } }
  } else {
    lids = 0.35; look = -1; flipL = 8;
    if (t > 13.3) { lids = 0; y -= 10 * hop(t, 13.3); }
    if (t > 14.0) lids = 0.55;
  }
  lids = blink(r, [1.4, 2.5, 8.3, 10.0], lids);
  const talk = t < 11 ? Math.max(mouthFrom('c01', t), mouthFrom('c02', t)) : t >= 13 ? mouthFrom('c03', t) : 0;
  return { x: MU.x, y, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'none', tail: Math.sin(r * 2.2) * 2 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.55, look = 1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, y = FR.y, squash = Math.sin(r * 2.1 + 1) * 0.008;
  const x = frX(r);
  if (r < 13) {
    if (r > WALK[0] && r < WALK[1]) { y -= 10 * Math.abs(Math.sin((r - WALK[0]) * 9)); rot += 4 * Math.sin((r - WALK[0]) * 9); }
    const tap = track(r, [[TAP - 0.2, 0], [TAP, 1], [TAP + 0.25, 1], [TAP + 0.45, 0]]);
    flipR = 8 + 70 * tap; rot += 8 * tap;
    if (r > JUMP) lids = 0.55;
  } else {
    lids = t > HORNS ? 0.45 : 0.55; rot = 4;
    if (t > 14.2) lids = 1;
  }
  lids = blink(r, [1.9, 8.0, 9.7], lids);
  const laugh = laughAt(t, 14.2);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x, y: y - 5 * laugh, rot, pose: 'stand', squash: squash + 0.02 * laugh, lids, look, flipL, flipR: flipR + 15 * laugh, mouth: talk > 0.05 ? talk : 0.25 * laugh + (t > HORNS ? 0.12 : 0), tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const ph = toWorld(m, 172, -282);   // 手機貼在右耳旁
  let mid = (t >= 13 ? wallShadow(t, f) : '') + greenPenguin(f) + penguin(m);
  mid += phone(ph, -20 + (m.rot || 0)) + talkBubble(r, ph.x, ph.y);
  if (t >= 13) mid += horns(f, t) + sweatDrop(m, t, 14.0);
  if (r < 13) mid += tapMark(r, toWorld(m, -130, -230));
  const front = `<g transform="translate(470,1306)"><path d="M30,-50 q24,4 18,24 q-6,14 -22,10" fill="none" stroke="${INK}" stroke-width="6"/><path d="M-31,-64 L31,-64 L26,0 L-25,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/><ellipse cx="0" cy="-64" rx="31" ry="8" fill="#d9c3a8" stroke="${INK}" stroke-width="3"/></g>`;
  return frameCafe({ t, mid, front, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.03, b: 4.7, en: 'My friend? So slow...', text: '我朋友？超慢的……' },
  { a: 4.73, b: 5.1, en: 'Hey!', text: '嘿！' },
  { a: 5.13, b: 6.5, en: 'Speak of the devil!', text: '說曹操，曹操就到！' },
  { a: 13.73, b: 15, en: 'Speak of the devil...', text: '真的是惡魔……' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Speak of the <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">devil</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(72, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(68, -40)}<text y="44" font-size="54" fill="${INK}">＝ 說曹操，曹操就到</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">剛聊到某人，他就剛好出現</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 760, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(72, -6)}<text y="80" font-size="54" fill="${INK}">說曹操，曹操就到</text>`, { w: 760, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'devil <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">爹佛</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">說到爹，爹就到</text></g>`;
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
  const ev = [['phonetap', 0.2], ['fstep', 3.6], ['fstep', 3.95], ['fstep', 4.3], ['tap', TAP], ['tap', TAP + 0.12], ['whoosh', JUMP], ['land', JUMP + 0.3], ['sweat', 5.9],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['tap', r(TAP)], ['whoosh', r(JUMP)],
    ['reveal', 13.0], ['zoom', SHADOW[0]], ['tagpop', HORNS], ['sweat', 14.0], ['endchime', 14.4]];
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
