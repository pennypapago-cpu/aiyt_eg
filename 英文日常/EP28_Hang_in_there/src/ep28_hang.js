// 英文日常 EP28《朋友打氣，要說 Hang in there!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP27 後面：中午朋友端一碗熱湯給還在沙發上裹毯子的小幕，小幕 I feel awful...，朋友舉翅膀打氣 Hang in there!
// 揭曉：朋友在牆上貼一張「企鵝掛在樹枝上」的打氣海報，指著海報再說一次 Hang in there!，小幕笑出來
//
// 用法：
//   node ep28_hang.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep28_hang.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep28_hang.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 640], [0.867, 630]]), cy: 1080, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 冒煙的熱湯
  B: t => ({ cx: track(t, [[0.867, 560], [3, 540]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 500, cy: 980, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 640, cy: 1030, z: track(t, [[7, 2.35], [11, 2.42]]) })   // 朋友說的，D 鏡對朋友
    : ({ cx: track(t, [[13, 640], [13.3, 580, 'io']]), cy: track(t, [[13, 1030], [13.3, 960, 'io']]), z: track(t, [[13, 2.42], [13.3, 1.5, 'io']]) }),
};
const VO = { c01: 3.1, cf1: 4.1, n01: 7.42, r01: 9.15, cf2: 13.75 };
const REP = 3.2;

// ---------------- 位置與動作時間 ----------------
const SOFA = { x: 340, y: 1048 }, FR = { x: 640, y: 1280 }, FR_IN = [0, 1.8], GIVE = [1.9, 2.5], PUMP = [4.05, 5.6], POSTER = [13.05, 13.4], POINT = 13.6;
function blanket(o) {
  return local(o, `<path d="M-190,-150 Q-210,-60 -185,40 L185,40 Q210,-60 190,-150 Q120,-200 0,-196 Q-120,-200 -190,-150 Z" fill="${C.throwC}" stroke="${INK}" stroke-width="7"/>
    <path d="M-170,-90 Q0,-120 170,-90 M-180,-20 Q0,-50 180,-20" fill="none" stroke="${C.throwStripe}" stroke-width="10"/>`);
}
const redNose = o => local(o, `<ellipse cx="0" cy="-246" rx="26" ry="17" fill="#e86a5a" opacity=".85"/>`);
function bowl(p, t, steamOn = 1) {   // 一碗熱湯（有湯匙、冒熱氣）
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><path d="M-46,-24 Q-44,22 0,24 Q44,22 46,-24 Z" fill="#f4efe6" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="-24" rx="46" ry="11" fill="#f0b45a" stroke="${INK}" stroke-width="4"/>
    <circle cx="-14" cy="-25" r="5" fill="#7aa35a"/><circle cx="10" cy="-23" r="4" fill="#e86a5a"/><path d="M18,-28 L52,-62" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>`;
  if (steamOn) { s += `<g fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round">`; for (let i = 0; i < 3; i++) { const ph = (t * 0.9 + i * 0.33) % 1, x = p.x - 18 + i * 18, y0 = p.y - 40 - ph * 45, w = Math.sin(t * 3 + i) * 6; s += `<path d="M${x.toFixed(1)},${y0.toFixed(1)} q${(8 + w).toFixed(1)},-14 0,-28 q${(-8 - w).toFixed(1)},-14 0,-28" opacity="${(1 - ph).toFixed(2)}"/>`; } s += '</g>'; }
  return s;
}
function poster(t) {   // 揭曉：朋友在牆上貼一張「企鵝掛在樹枝上」的打氣海報
  const k = E.back(clamp((t - POSTER[0]) / (POSTER[1] - POSTER[0]))); if (k <= 0) return '';
  const sw = Math.sin(t * 3) * 4;
  return `<g transform="translate(860,840) rotate(${(-3 + (1 - k) * 20).toFixed(1)}) scale(${k.toFixed(3)})">
    <rect x="-80" y="-100" width="160" height="200" fill="#fffaf0" stroke="${INK}" stroke-width="6"/><rect x="-66" y="-86" width="132" height="130" fill="#bfe3f5" stroke="${INK}" stroke-width="3"/>
    <path d="M-66,-56 Q0,-70 66,-50" stroke="#8a5a38" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M30,-56 q14,-10 26,-4" stroke="#7aa35a" stroke-width="6" fill="none"/>
    <g transform="translate(0,-60) rotate(${sw.toFixed(1)})"><path d="M-14,0 L-10,22 M14,0 L10,22" stroke="${C.peng}" stroke-width="9" stroke-linecap="round"/><ellipse cx="0" cy="48" rx="24" ry="30" fill="${C.peng}" stroke="${INK}" stroke-width="3"/><ellipse cx="0" cy="54" rx="15" ry="20" fill="${C.cream}"/><circle cx="-6" cy="34" r="2.5" fill="${INK}"/><circle cx="6" cy="34" r="2.5" fill="${INK}"/><path d="M-4,40 l4,5 l4,-5 Z" fill="${C.beak}"/></g>
    <text y="76" font-size="22" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="${INK}">HANG IN</text><text y="96" font-size="18" font-weight="bold" font-family="DejaVu Sans" text-anchor="middle" fill="${INK}">THERE!</text>
    <rect x="-24" y="-108" width="48" height="16" fill="${C.scarf}" opacity=".85" transform="rotate(4)"/></g>`;
}
function cheerLines(t, p) {   // 打氣的閃光線
  const u = ((t - PUMP[0]) % 0.5) / 0.5; if (t < PUMP[0] || t > PUMP[1]) return '';
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" stroke="#f3c64a" stroke-width="6" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}">`;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5, r0 = 22 + 18 * u; s += `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} l${(Math.cos(a) * 18).toFixed(1)},${(Math.sin(a) * 18).toFixed(1)}"/>`; }
  return s + '</g>';
}

// ---------------- 小幕（沙發上裹毯子）＋朋友（端湯、打氣）----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.6, look = 0.6, rot = 6 + Math.sin(r * 1.1) * 1.5, squash = Math.sin(r * 1.6) * 0.012;
  if (r > 2.5 && r < 3.0) { lids = 0.2; }                   // 看到熱湯
  if (r > 4.2 && r < 13) { lids = 0.35; rot -= 3 * hop(r, 4.6, 0.4); }   // 有點被鼓勵到，點點頭
  if (t >= 13) { lids = t > POSTER[1] ? 0.25 : 0.5; look = 1; if (t > 14.2) { lids = 1; } }
  lids = blink(r, [0.6, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : 0;
  return { x: SOFA.x, y: SOFA.y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL: 0, flipR: 0, mouth: talk > 0.05 ? talk : (t > 14.2 ? 0.15 : 0), scarf: 'messy', tail: 0 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x = FR.x, y = FR.y, lids = 0.2, look = -1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (r < 13) {
    if (r < FR_IN[1]) { const k = r / FR_IN[1]; x = 1000 + (FR.x - 1000) * E.out(k); y = 1210 + (FR.y - 1210) * k - 8 * Math.abs(Math.sin(k * 10)); rot = 3 * Math.sin(k * 10); flipL = flipR = 40; }
    const give = track(r, [[GIVE[0], 0], [GIVE[1], 1], [GIVE[1] + 0.3, 0]]); flipL = Math.max(r < FR_IN[1] ? 40 : 8, 8 + 60 * give); rot -= 8 * give;
    const pump = track(r, [[PUMP[0] - 0.1, 0], [PUMP[0] + 0.1, 1, 'out'], [PUMP[1], 1], [PUMP[1] + 0.3, 0]]);
    flipR = 8 + 150 * pump + Math.sin((r - PUMP[0]) * 18) * 14 * pump; y -= 10 * pump * Math.abs(Math.sin((r - PUMP[0]) * 9)); lids = pump > 0.5 ? 0.05 : lids;
  } else {
    const pin = track(t, [[POSTER[0] - 0.1, 0], [POSTER[0] + 0.05, 1], [POSTER[1] + 0.1, 1], [POSTER[1] + 0.3, 0]]);
    x = FR.x + 90 * pin; flipR = 8 + 150 * Math.max(pin, track(t, [[POINT, 0], [POINT + 0.15, 1], [14.6, 1], [14.8, 0.5]])) + (t > POINT ? Math.sin(t * 18) * 12 : 0);
    lids = 0.05; if (t > 14.3) lids = 1;
  }
  lids = blink(r, [2.9, 8.0, 9.7], lids);
  const laugh = laughAt(t, 14.3);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y: y - 5 * laugh, rot, pose: 'stand', squash, lids, look: t >= 13 ? (t < POINT ? 1 : -1) : look, flipL, flipR, mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let behind = penguin(m) + blanket(m) + redNose(m);
  const lap = toWorld(m, 30, -110), held = finTip(f, -1, 100);
  const k = r < 13 ? E.io(clamp((r - GIVE[0]) / (GIVE[1] - GIVE[0]))) : 1;
  const bp = { x: held.x + (lap.x - held.x) * k, y: held.y + (lap.y - held.y) * k };
  let front = (t >= 13 ? poster(t) : '') + greenPenguin(f) + bowl(bp, r) + cheerLines(r, finTip(f, 1, 130));
  return frame2({ roomOpts: { time: [12, 20], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 4.0, en: 'I feel awful...', text: '我好難受……' },
  { a: 4.08, b: 5.8, en: 'Hang in there!', text: '撐著點！加油！' },
  { a: 13.73, b: 15, en: 'Hang in there!', text: '撐住喔！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Hang</tspan> in there!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(80, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(76, -40)}<text y="44" font-size="54" fill="${INK}">＝ 撐著點、加油</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">鼓勵正在辛苦的人再撐一下</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(80, -6)}<text y="80" font-size="54" fill="${INK}">撐著點、加油</text>`, { w: 760, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Hang <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">漢</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">漢子，撐住！</text></g>`;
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
  const ev = [['fstep', 0.3], ['fstep', 0.7], ['fstep', 1.1], ['fstep', 1.5], ['rustle', GIVE[0], 0.4], ['tap', GIVE[1]], ['sigh', 2.9], ['whoosh', PUMP[0]], ['sparkle', PUMP[0] + 0.1],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['sparkle', r(PUMP[0] + 0.1)],
    ['reveal', 13.0], ['peel', POSTER[0]], ['tap', POSTER[1]], ['tap', POSTER[1] + 0.12], ['endchime', 14.4]];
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
