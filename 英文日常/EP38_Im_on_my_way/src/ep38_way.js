// 英文日常 EP38《在路上了，要說 I'm on my way!》15 秒直式 Shorts（1080×1920，30fps）
// 跨年夜 23:50，小幕蓋毯子窩在沙發，朋友打來：Where are you? It's almost midnight!，小幕懶洋洋：I'm on my way!，掛掉繼續睡
// 揭曉：門打開，戴派對帽的朋友直接找上門：On your way, huh?
//
// 用法：
//   node ep38_way.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep38_way.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep38_way.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 360], [0.867, 356]]), cy: 900, z: track(t, [[0, 2.9], [0.867, 3.05]]) }),   // 小幕窩在毯子裡
  B: t => ({ cx: track(t, [[0.867, 560], [3, 540]]), cy: 980, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 380, cy: 950, z: 1.9 }),
  D: t => t < 13 ? ({ cx: 360, cy: 920, z: track(t, [[7, 2.5], [11, 2.57]]) })
    : ({ cx: track(t, [[13, 360], [13.3, 650, 'io']]), cy: track(t, [[13, 920], [13.3, 960, 'io']]), z: track(t, [[13, 2.57], [13.3, 1.2, 'io']]) }),
};
const VO = { cf1: 1.45, c01: 3.7, n01: 7.42, r01: 9.15, cf2: 13.65 };
const REP = 3.55;

// ---------------- 位置與動作時間 ----------------
const MU = { x: 340, y: 1048 }, FRD = { x: 1010, y: 1225 };
const RING = [0.85, 1.3], ANSWER = 1.3, HANG = 5.0, DOOR = [13.05, 13.35];
function phone(p, rot, buzz) {
  return `<g transform="translate(${(p.x + buzz * Math.sin(buzz * 90)).toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)})"><rect x="-22" y="-40" width="44" height="80" rx="9" fill="#f4efe6" stroke="${INK}" stroke-width="5"/><rect x="-15" y="-31" width="30" height="58" rx="4" fill="#6fa8c9" stroke="${INK}" stroke-width="3"/></g>`;
}
function waves(t, x, y, a, b) {   // 電話那頭在講話
  if (t < a || t > b) return '';
  let s = `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round">`;
  for (let i = 0; i < 3; i++) { const ph = (t * 1.5 + i / 3) % 1; s += `<path d="M${(x + 26 + ph * 40).toFixed(1)},${(y - 22 - ph * 6).toFixed(1)} q12,22 0,44" opacity="${(1 - ph).toFixed(2)}"/>`; }
  return s + '</g>';
}
function ringLines(t, p) {   // 手機震動的線
  if (t < RING[0] || t > RING[1]) return '';
  const k = Math.sin((t - RING[0]) * 40) > 0 ? 1 : 0.5;
  return `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="${k}"><path d="M${p.x - 40},${p.y - 30} l-14,-10 M${p.x - 44},${p.y} h-18 M${p.x + 40},${p.y - 30} l14,-10 M${p.x + 44},${p.y} h18"/></g>`;
}
function blanket(o) {   // 蓋在腿上的格子毯
  return local(o, `<path d="M-210,-120 Q0,-150 210,-120 L230,10 Q0,40 -230,10 Z" fill="#c94a3e" stroke="${INK}" stroke-width="8"/><path d="M-120,-134 L-130,25 M0,-140 L0,32 M120,-134 L130,25 M-220,-60 Q0,-80 220,-60" stroke="#9c352c" stroke-width="10" fill="none"/>`);
}
function cocoa(o) {   // 另一手的熱可可
  const p = finTip(o, -1, 100);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><path d="M-22,-30 h44 v38 q0,14 -22,14 q-22,0 -22,-14 Z" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="-30" rx="22" ry="6" fill="#8a5a38"/><path d="M-8,-44 q-6,-12 2,-22 M8,-44 q-6,-12 2,-22" stroke="#bbb" stroke-width="3" fill="none"/></g>`;
}
function zzz(t, o) {
  if (t < HANG + 0.4 || t > 6.9) return '';
  const c = toWorld(o, 120, -400); let s = '';
  for (let i = 0; i < 2; i++) { const u = ((t - HANG) * 0.8 + i * 0.5) % 1; s += `<text x="${(c.x + 50 * u).toFixed(1)}" y="${(c.y - 70 * u).toFixed(1)}" font-family="${FONT}" font-size="${(36 + 20 * u).toFixed(0)}" font-weight="bold" fill="#6fa8c9" stroke="${INK}" stroke-width="4" paint-order="stroke" opacity="${(1 - u).toFixed(2)}">z</text>`; }
  return s;
}
function partyHat(o) {
  return local(o, `<g transform="translate(20,-420) rotate(12)"><path d="M-70,10 L0,-170 L70,10 Z" fill="#5fa6d9" stroke="${INK}" stroke-width="8"/><path d="M-46,-50 L46,-50 M-24,-110 L24,-110" stroke="#f3c64a" stroke-width="14"/><circle cx="0" cy="-176" r="22" fill="#e2574c" stroke="${INK}" stroke-width="6"/></g>`);
}

// ---------------- 小幕 ＋ 門口的朋友 ----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.65, look = 0.3, rot = -4 + Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 60, flipR = 30, mouth = 0, y = MU.y;
  if (r < 13) {
    if (r > RING[0]) { lids = 0.4; }
    if (r > ANSWER) { flipR = 30 + 82 * E.out(clamp((r - ANSWER) / 0.25)); lids = 0.55; }   // 手機貼到耳邊
    if (r > VO.c01 - 0.1 && r < HANG) { lids = 0.7; rot = -8; }   // 懶洋洋：我在路上了
    if (r > HANG) { flipR = 30; lids = 1; rot = -12; y += 6; }
  } else {
    lids = 1; rot = -12; flipR = 30; y = MU.y + 6;
    if (t > DOOR[0] + 0.1) { lids = 0; look = 1; rot = -2; y -= 18 * hop(t, DOOR[0] + 0.15, 0.3); flipL = 60; }   // 嚇醒
    if (t > VO.cf2 + 0.9) { lids = 0.3; mouth = 0.15; }
  }
  lids = blink(r, [2.6, 8.5], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x: MU.x, y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}
function frAt(t) {
  let lids = 0.3, look = -1, flipL = 10, flipR = 60, rot = 0, mouth = 0;
  const talk = mouthFrom('cf2', t);
  if (t > VO.cf2 + 0.9) lids = 0.4;
  return { x: FRD.x, y: FRD.y, pose: 'stand', rot, squash: 0, lids, look, flipL: 20 + 8 * Math.sin(t * 3), flipR, mouth: talk > 0.05 ? talk : mouth, tail: 0, s: 0.56 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t));
  const onEar = t < 13 && r > ANSWER + 0.15 && r < HANG, ph = onEar ? toWorld(m, 160, -285) : toWorld(m, 130, -110);
  let sofaSeat = penguin(m) + blanket(m) + cocoa(m), front = '', door = 0, behind = '';
  sofaSeat += phone(ph, -20 + (m.rot || 0), r > RING[0] && r < RING[1] ? 3 : 0) + ringLines(r, ph) + waves(r, ph.x, ph.y, VO.cf1, VO.cf1 + 2.0);
  sofaSeat += zzz(r, m);
  if (t >= 13) {
    door = E.io(clamp((t - DOOR[0]) / (DOOR[1] - DOOR[0])));
    const f = Object.assign({ s: 0.56 }, frAt(t));
    behind += greenPenguin(f) + partyHat(f);
    const hp = finTip(f, 1, 100);
    behind += `<path d="M${hp.x.toFixed(1)},${hp.y.toFixed(1)} l-50,-20" stroke="#e2574c" stroke-width="12" stroke-linecap="round"/><path d="M${(hp.x - 50).toFixed(1)},${(hp.y - 20).toFixed(1)} l-22,-16 l6,26 Z" fill="#f3c64a" stroke="${INK}" stroke-width="4"/>`;
    front += sweatDrop(m, t, VO.cf2 + 0.5);
  }
  return frame2({ roomOpts: { time: [23, 50], note: null, lampOn: true, doorOpen: door, shoes: 'door', mat: 'none' }, behind: behind + sofaSeat, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 1.43, b: 3.5, en: "Where are you? It's almost midnight!", text: '你在哪？快十二點了！' },
  { a: 3.68, b: 5.6, en: "I'm on my way!", text: '我在路上了！' },
  { a: 13.63, b: 15, en: 'On your way, huh?', text: '在路上了，嗯？' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I'm on my <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">way</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 我在路上了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">正在過去的路上（有時只是藉口）</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="80" font-size="54" fill="${INK}">我在路上了！</text>`, { w: 760, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'on my way <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">昂麥威</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">威風出發，在路上了！</text></g>`;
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
  const ev = [['ding', RING[0]], ['tap', ANSWER], ['phonetap', HANG], ['snore', 5.6],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['creak', DOOR[0]], ['latch', DOOR[0] - 0.05], ['zoom', 13.05], ['land', DOOR[0] + 0.15], ['sweat', VO.cf2 + 0.5], ['endchime', 14.7]];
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
