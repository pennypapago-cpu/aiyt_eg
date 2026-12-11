// 英文日常 EP35《你決定就好，要說 It's up to you.》15 秒直式 Shorts（1080×1920，30fps）
// 樹頂還空著，小幕一手星星一手天使：Star or angel?，朋友攤手：It's up to you!，小幕選不出來，頭上冒問號
// 揭曉：樹頂放了星星，小幕自己戴上光環和翅膀：I'll be the angel!
//
// 用法：
//   node ep35_topper.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep35_topper.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep35_topper.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 700], [0.867, 694]]), cy: 1080, z: track(t, [[0, 2.7], [0.867, 2.85]]) }),   // 星星和天使
  B: t => ({ cx: track(t, [[0.867, 620], [3, 600]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 580, cy: 1000, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 450, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })   // 朋友說的，D 鏡對朋友
    : ({ cx: track(t, [[13, 450], [13.3, 640, 'io']]), cy: track(t, [[13, 1040], [13.3, 960, 'io']]), z: track(t, [[13, 2.37], [13.3, 1.5, 'io']]) }),
};
const VO = { c01: 1.7, cf1: 3.3, n01: 7.42, r01: 9.15, c02: 13.75 };
const REP = 3.15;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 440, y: 1288 }, MU = { x: 700, y: 1295 }, TR = { x: 960, y: 1270 }, DIZZY = [4.2, 6.6];
function star(p, k, rot = 0) {
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})"><path d="M0,-46 l13,28 l31,4 l-23,21 l6,31 l-27,-15 l-27,15 l6,-31 l-23,-21 l31,-4 Z" fill="#f3c64a" stroke="${INK}" stroke-width="6"/></g>`;
}
function angel(p, k, rot = 0) {   // 天使娃娃：白袍、金光環、小翅膀
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})">
    <path d="M-14,-6 q-34,-20 -30,10 q10,14 30,4 M14,-6 q34,-20 30,10 q-10,14 -30,4" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>
    <path d="M0,-14 L-26,40 H26 Z" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><circle cx="0" cy="-24" r="15" fill="#f6d7b8" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="0" cy="-46" rx="16" ry="5" fill="none" stroke="#f3c64a" stroke-width="5"/></g>`;
}
function tree(t, topStar) {   // 裝飾好的聖誕樹（揭曉前樹頂空著）
  let s = `<g transform="translate(${TR.x},${TR.y}) scale(0.85)"><path d="M-62,0 L-50,-70 H50 L62,0 Z" fill="#c4553f" stroke="${INK}" stroke-width="6"/><rect x="-18" y="-110" width="36" height="44" fill="#8a5a38" stroke="${INK}" stroke-width="5"/>`;
  [[-200, -100, 360], [-160, -270, 300], [-115, -420, 240]].forEach(([hw, by, h]) => { s += `<path d="M${hw},${by} Q0,${by + 26} ${-hw},${by} L0,${by - h} Z" fill="#4f8f53" stroke="${INK}" stroke-width="6"/>`; });
  [[-120, -140, '#e2574c'], [90, -170, '#5fa6d9'], [-60, -320, '#f3c64a'], [70, -360, '#e2574c'], [0, -520, '#5fa6d9'], [-140, -250, '#7cc06e'], [130, -280, '#f3c64a']].forEach(([x, y, c], i) => { s += `<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="${INK}" stroke-width="5" opacity="${(Math.floor(t * 3) + i) % 4 ? 1 : 0.7}"/>`; });
  s += `<path d="M-14,-648 l14,-14 l14,14" fill="none" stroke="${INK}" stroke-width="5"/>`;   // 空空的樹頂
  return s + '</g>' + (topStar > 0 ? star({ x: TR.x, y: TR.y - 0.85 * 700 }, 1.1 * E.back(topStar)) : '');
}
function angelGear(o, k) {   // 揭曉：小幕自己戴上光環和翅膀
  if (k <= 0) return { back: '', front: '' };
  const fl = Math.sin(Date.now() * 0) ;
  return {
    back: local(o, `<g transform="scale(${(0.95 * k).toFixed(3)})"><path d="M-120,-260 q-180,-120 -200,20 q60,80 200,40 Z M120,-260 q180,-120 200,20 q-60,80 -200,40 Z" fill="#fffaf0" stroke="${INK}" stroke-width="8"/><path d="M-200,-220 q40,30 80,20 M200,-220 q-40,30 -80,20" fill="none" stroke="#d8cdb8" stroke-width="6"/></g>`),
    front: local(o, `<ellipse cx="0" cy="${(-470 - 20 * (1 - k)).toFixed(1)}" rx="${(90 * k).toFixed(1)}" ry="${(24 * k).toFixed(1)}" fill="none" stroke="#f3c64a" stroke-width="14"/>`),
  };
}
function dizzy(o, t) {   // 選不出來：頭上轉圈的問號
  if (t < DIZZY[0] || t > DIZZY[1]) return '';
  let s = '';
  for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1, x = Math.cos(a) * 150, y = -500 + Math.sin(a) * 26; s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="120" font-weight="bold" text-anchor="middle" fill="#f3c64a" stroke="${INK}" stroke-width="6" paint-order="stroke">?</text>`; }
  return local(o, s);
}

// ---------------- 朋友 ＋ 小幕 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.2, look = 1, rot = Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 10, flipR = 10, y = FR.y, mouth = 0;
  if (r < 13) {
    if (r > 3.2 && r < 4.3) { lids = 0; flipL = 50; flipR = 50; rot = 3; }   // 攤手：你決定
    if (r > 4.3) { lids = 0.3; flipL = 10; flipR = 10; }
  } else { lids = t > 14.25 ? 1 : 0; y -= 6 * laughAt(t, 14.25); mouth = t > 14.25 ? 0.3 : 0; }
  lids = blink(r, [1.2, 8.1, 9.8], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x: FR.x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, tail: Math.sin(r * 2.4) * 2 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = -1, rot = Math.sin(r * 1.3) * 1.5, squash = Math.sin(r * 2) * 0.01, flipL = 115, flipR = 115, mouth = 0, x = MU.x, y = MU.y;
  if (r < 13) {
    const alt = Math.sin(r * 4);   // 兩手輪流舉高
    flipL = 112 + 14 * alt; flipR = 112 - 14 * alt;
    if (r > DIZZY[0]) { const u = r - DIZZY[0]; look = Math.sin(u * 7) > 0 ? -1 : 1; rot = 5 * Math.sin(u * 7); lids = 0; flipL = 112 + 10 * Math.sin(u * 7); flipR = 112 - 10 * Math.sin(u * 7); }
  } else {
    x = MU.x + 40; look = -1; rot = -3; flipL = 40 + 20 * Math.sin(t * 6); flipR = 40 - 20 * Math.sin(t * 6); y -= 22 * hop(t, 13.3, 0.3);
    if (t > VO.c02 + 0.7) lids = 1;
  }
  lids = blink(r, [1.4, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : mouthFrom('c02', t);
  return { x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const behind = tree(r, t >= 13 ? clamp((t - 13.05) / 0.3) : 0);
  let front = greenPenguin(f);
  if (r < 13) {
    const a = finTip(m, -1, 140), b = finTip(m, 1, 140);
    front += penguin(m) + star({ x: a.x, y: a.y - 30 }, 1.15, Math.sin(r * 3) * 8) + angel({ x: b.x, y: b.y - 50 }, 1.7, Math.sin(r * 3 + 1) * 8) + dizzy(m, r) + sweatDrop(m, r, 4.6);
  } else {
    const g = angelGear(m, E.back(clamp((t - 13.2) / 0.35)));
    front += g.back + penguin(m) + g.front;
  }
  return frame2({ roomOpts: { time: [16, 30], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 1.68, b: 3.1, en: 'Star or angel?', text: '星星還是天使？' },
  { a: 3.28, b: 5.2, en: "It's up to you!", text: '你決定就好！' },
  { a: 13.73, b: 15, en: "I'll be the angel!", text: '那我來當天使！' },
];
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,1690) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    s += `<text y="-44" font-size="${Math.min(68, Math.round(1650 / Math.max(1, sb.en.length)))}" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.en}</text>`;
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">It's up to <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">you</tspan>.</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 你決定就好</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">把選擇權交給對方</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 740, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="80" font-size="54" fill="${INK}">你決定就好</text>`, { w: 740, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'up to you <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">阿普兔優</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">兔子說：交給你決定</text></g>`;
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
  const ev = [['sparkle', 0.3], ['whoosh', 1.2], ['whoosh', 2.0], ['tagpop', DIZZY[0]], ['tagpop', DIZZY[0] + 0.5], ['tagpop', DIZZY[0] + 1.0], ['sweat', 4.6],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['tagpop', r(DIZZY[0])],
    ['reveal', 13.0], ['zoom', 13.05], ['sparkle', 13.1], ['flap', 13.25], ['land', 13.45], ['endchime', 14.7]];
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
