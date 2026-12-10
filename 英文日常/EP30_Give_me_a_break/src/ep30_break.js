// 英文日常 EP30《不想吃苦藥，要說 Give me a break!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP29 後面：傍晚朋友拿一湯匙綠綠的苦藥 Medicine time!，小幕整個往後躲、翅膀擋住：Give me a break!
// 揭曉：朋友拿出巧克力「折」成兩半（break）Okay, here's a break!，分一半給小幕，小幕開心吃 Yum!
//
// 用法：
//   node ep30_break.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep30_break.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep30_break.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 470], [0.867, 462]]), cy: 930, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 湯匙上綠綠的苦藥
  B: t => ({ cx: track(t, [[0.867, 560], [3, 540]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 450, cy: 980, z: 1.65 }),
  D: t => t < 13 ? ({ cx: 370, cy: 960, z: track(t, [[7, 2.4], [11, 2.47]]) })
    : ({ cx: track(t, [[13, 370], [13.3, 450, 'io']]), cy: track(t, [[13, 960], [13.3, 960, 'io']]), z: track(t, [[13, 2.47], [13.3, 1.75, 'io']]) }),
};
const VO = { cf1: 3.05, c01: 3.95, n01: 7.42, r01: 9.15, cf2: 13.5, c02: 14.45 };
const REP = 3.2;

// ---------------- 位置與動作時間 ----------------
const SOFA = { x: 340, y: 1048 }, FR = { x: 545, y: 1285 }, OFFER = [2.9, 3.3], DODGE = 3.6, CHOC = 13.1, SNAP = 13.4, GIVE = [13.75, 14.1];
function blanket(o) {
  return local(o, `<path d="M-190,-150 Q-210,-60 -185,40 L185,40 Q210,-60 190,-150 Q120,-200 0,-196 Q-120,-200 -190,-150 Z" fill="${C.throwC}" stroke="${INK}" stroke-width="7"/>
    <path d="M-170,-90 Q0,-120 170,-90 M-180,-20 Q0,-50 180,-20" fill="none" stroke="${C.throwStripe}" stroke-width="10"/>`);
}
const redNose = o => local(o, `<ellipse cx="0" cy="-246" rx="26" ry="17" fill="#e86a5a" opacity=".85"/>`);
function spoon(tip, dst, k, t) {   // 湯匙＋綠色苦藥＋臭臭的線
  const x = tip.x + (dst.x - tip.x) * k, y = tip.y + (dst.y - tip.y) * k;
  let s = `<path d="M${tip.x.toFixed(1)},${tip.y.toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}" stroke="#c9c2b8" stroke-width="9" stroke-linecap="round"/><path d="M${tip.x.toFixed(1)},${tip.y.toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}" stroke="${INK}" stroke-width="2" opacity=".5"/>`;
  s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="26" ry="14" fill="#c9c2b8" stroke="${INK}" stroke-width="4"/><ellipse cx="${x.toFixed(1)}" cy="${(y - 3).toFixed(1)}" rx="19" ry="8" fill="#7fb04a" stroke="${INK}" stroke-width="2.5"/>`;
  s += `<g fill="none" stroke="#7fb04a" stroke-width="5" stroke-linecap="round" opacity=".9">${[-14, 2, 18].map((d, i) => `<path d="M${(x + d).toFixed(1)},${(y - 18 - 6 * Math.sin(t * 5 + i)).toFixed(1)} q8,-12 0,-24 q-8,-12 0,-24"/>`).join('')}</g>`;
  return s;
}
function bottle(p) {   // 茶几上的藥瓶
  return `<g transform="translate(${p.x},${p.y})"><rect x="-20" y="-58" width="40" height="58" rx="8" fill="#7fb04a" stroke="${INK}" stroke-width="5"/><rect x="-12" y="-74" width="24" height="18" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="4"/><rect x="-14" y="-40" width="28" height="22" fill="#fffaf0" stroke="${INK}" stroke-width="3"/><path d="M-6,-29 h12 M0,-35 v12" stroke="#d24b3a" stroke-width="4"/></g>`;
}
function choc(t, tip, beak) {   // 揭曉：巧克力，折成兩半（break），一半給小幕
  if (t < CHOC) return '';
  const k = E.back(clamp((t - CHOC) / 0.25)), split = E.out(clamp((t - SNAP) / 0.15)) * 22;
  const half = (dx, rot) => `<g transform="translate(${dx.toFixed(1)},0) rotate(${rot.toFixed(1)})"><rect x="-26" y="-18" width="52" height="36" rx="4" fill="#6b3f22" stroke="${INK}" stroke-width="4"/><path d="M-26,0 h52 M-9,-18 v36 M9,-18 v36" stroke="#4a2a16" stroke-width="3"/></g>`;
  const g = clamp((t - GIVE[0]) / (GIVE[1] - GIVE[0])), gx = tip.x + (beak.x - 40 - tip.x) * E.io(g), gy = tip.y + (beak.y + 10 - tip.y) * E.io(g);
  let s = `<g transform="translate(${tip.x.toFixed(1)},${tip.y.toFixed(1)}) scale(${k.toFixed(3)})">${half(-26 - split / 2 + (t > SNAP ? 0 : 0), -8 * (split / 22))}</g>`;
  const eaten = t > 14.45 ? clamp((t - 14.45) / 0.4) : 0;
  if (eaten < 1) s += `<g transform="translate(${(g > 0 ? gx : tip.x + 26 + split / 2).toFixed(1)},${(g > 0 ? gy : tip.y).toFixed(1)}) scale(${(k * (1 - 0.6 * eaten)).toFixed(3)}) rotate(${(8 * split / 22).toFixed(1)})">${half(0, 0)}</g>`;
  if (t > SNAP && t < SNAP + 0.35) { const u = (t - SNAP) / 0.35; s += `<g transform="translate(${tip.x.toFixed(1)},${(tip.y - 30).toFixed(1)})" stroke="#f3c64a" stroke-width="5" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}"><path d="M0,-8 v-${(14 + 14 * u).toFixed(1)} M-12,-4 l-${(10 + 8 * u).toFixed(1)},-10 M12,-4 l${(10 + 8 * u).toFixed(1)},-10"/></g>`; }
  return s;
}

// ---------------- 小幕（沙發上，不想吃藥）＋朋友 ----------------
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.45, look = 0.6, rot = 6 + Math.sin(r * 1.1) * 1.5, squash = Math.sin(r * 1.6) * 0.012, flipL = 0, flipR = 0, mouth = 0, x = SOFA.x;
  if (r < 13) {
    if (r > OFFER[0]) { lids = 0.05; look = 1; }   // 看到湯匙
    const d = track(r, [[DODGE - 0.15, 0], [DODGE, 1, 'out'], [6.0, 1], [6.3, 0.3]]);
    rot = 6 - 14 * d; x -= 20 * d; flipR = 100 * d + Math.sin(r * 14) * 10 * d; flipL = 60 * d; if (d > 0.5) { lids = 1; look = -1; }
    if (r > 4.6 && d > 0.5) lids = 0.7;
  } else {
    rot = -4; lids = 0.6; look = 1;
    if (t > CHOC) { lids = 0; }
    if (t > GIVE[1]) { lids = 1; rot = 4; mouth = t > 14.5 ? 0.2 * Math.abs(Math.sin((t - 14.5) * 14)) : 0; }   // 開心吃巧克力
  }
  lids = blink(r, [0.7, 2.0, 8.3, 10.0], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : t >= 13 ? mouthFrom('c02', t) : 0;
  return { x, y: SOFA.y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let x = FR.x, y = FR.y, lids = 0.15, look = -1, flipL = 8, flipR = 8, rot = Math.sin(r * 1.3) * 0.8, squash = Math.sin(r * 2.1 + 1) * 0.008;
  if (r < 13) {
    const offer = track(r, [[OFFER[0], 0], [OFFER[1], 1, 'out']]);
    flipL = 8 + 128 * offer; rot -= 6 * offer; flipR = 8 + 30 * offer;
    if (r > DODGE + 0.3) { lids = 0.5; }
  } else {
    flipL = 8 + 128 * track(t, [[CHOC - 0.1, 0], [CHOC + 0.1, 1], [GIVE[1], 1], [GIVE[1] + 0.3, 0.3]]); rot = -8; lids = t > SNAP ? 0.05 : 0.3;
    if (t > 14.5) lids = 1;
  }
  lids = blink(r, [2.4, 8.0, 9.7], lids);
  const laugh = laughAt(t, 14.5);
  const talk = t < 11 ? mouthFrom('cf1', t) : t >= 13 ? mouthFrom('cf2', t) : 0;
  return { x, y: y - 4 * laugh, rot, pose: 'stand', squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0.15 * laugh, tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  const behind = penguin(m) + redNose(m) + blanket(m);
  const tip = finTip(f, -1, 110), beak = toWorld(m, 30, -250);
  let front = greenPenguin(f);
  if (r < 13) {
    const reach = (r < OFFER[0] ? 0.2 : 0.2 + 0.55 * E.out(clamp((r - OFFER[0]) / (OFFER[1] - OFFER[0])))) * (1 - 0.3 * track(r, [[DODGE, 0], [DODGE + 0.3, 1]]));
    front += spoon(tip, { x: beak.x + 40, y: beak.y + 10 }, reach, r);
  } else front += choc(t, tip, beak);
  if (r < 13 && r > DODGE && r < 6.2) front += sweatDrop(m, r, 4.9);
  return frame2({ roomOpts: { time: [17, 30], note: null, lampOn: true, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front, frontOpts: { throwOn: false }, fg: null, extra: bottle({ x: 120, y: 1270 }), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.03, b: 3.9, en: 'Medicine time!', text: '吃藥時間到！' },
  { a: 3.93, b: 5.8, en: 'Give me a break!', text: '饒了我吧！' },
  { a: 13.48, b: 14.4, en: "Okay, here's a break!", text: '好啦，給你「一半」！' },
  { a: 14.43, b: 15, en: 'Yum!', text: '好吃！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Give me a <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">break</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(76, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(72, -40)}<text y="44" font-size="54" fill="${INK}">＝ 饒了我吧</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">受不了、拜託放過我</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(76, -6)}<text y="80" font-size="54" fill="${INK}">饒了我吧</text>`, { w: 760, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'break <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">不累可</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">饒了我，不累可以嗎</text></g>`;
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
  const ev = [['rustle', 0.5, 0.3], ['rustle', OFFER[0], 0.3], ['yuck', 3.3], ['whoosh', DODGE - 0.1], ['rustle', DODGE, 0.4], ['sweat', 4.9],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['whoosh', r(DODGE - 0.1)],
    ['reveal', 13.0], ['tagpop', CHOC], ['snap', SNAP], ['rustle', GIVE[0], 0.3], ['gulp', 14.75], ['endchime', 14.4]];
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
