// 英文日常 EP34《算了沒關係，要說 Never mind!》15 秒直式 Shorts（1080×1920，30fps）
// 小幕送朋友自己織的聖誕毛衣，朋友套到頭上卡住：It's a little small...，小幕一把搶回：Never mind!
// 揭曉：小幕擺攤「SALE $1」：For sale!（諧音：Never mind ≈ 那我賣）
//
// 用法：
//   node ep34_sweater.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep34_sweater.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep34_sweater.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 690], [0.867, 684]]), cy: 1170, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 小幕捧著禮物
  B: t => ({ cx: track(t, [[0.867, 600], [3, 580]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 570, cy: 1010, z: 1.6 }),
  D: t => t < 13 ? ({ cx: 680, cy: 1040, z: track(t, [[7, 2.3], [11, 2.37]]) })
    : ({ cx: track(t, [[13, 680], [13.3, 640, 'io']]), cy: track(t, [[13, 1040], [13.3, 1000, 'io']]), z: track(t, [[13, 2.37], [13.3, 1.55, 'io']]) }),
};
const VO = { cf1: 3.4, c01: 4.6, n01: 7.42, r01: 9.15, c02: 13.7 };
const REP = 3.2;

// ---------------- 位置與動作時間 ----------------
const FR = { x: 440, y: 1288 }, MU = { x: 690, y: 1295 }, SIGN = { x: 850, y: 1300 };
const GIVE = [0.95, 1.45], OPEN = 2.0, LIFT = [2.1, 2.6], PUT = [2.95, 3.25], GRAB = [4.75, 5.05];
function sweater(p, k, rot = 0) {   // 小幕織的紅毛衣（白色條紋＋雪花）
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})">
    <path d="M-40,-50 L-78,-30 L-92,18 L-66,26 L-56,-4 L-52,50 H52 L56,-4 L66,26 L92,18 L78,-30 L40,-50 Q0,-30 -40,-50 Z" fill="#c94a3e" stroke="${INK}" stroke-width="6"/>
    <path d="M-53,6 H53 M-53,22 H53" stroke="#fffaf0" stroke-width="6"/><path d="M-30,14 l6,-6 l6,6 l-6,6 Z M-6,14 l6,-6 l6,6 l-6,6 Z M18,14 l6,-6 l6,6 l-6,6 Z" fill="#fffaf0"/>
    <path d="M-52,44 H52" stroke="#9c352c" stroke-width="6"/></g>`;
}
function gift(p, lid, k = 1) {   // 禮物盒（綠盒紅緞帶）；lid>0 蓋子飛走
  let s = `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${k.toFixed(3)})"><rect x="-60" y="-44" width="120" height="88" rx="6" fill="#5f9e62" stroke="${INK}" stroke-width="6"/><rect x="-10" y="-44" width="20" height="88" fill="#e2574c" stroke="${INK}" stroke-width="4"/>`;
  const ly = -52 - 160 * lid, lr = 40 * lid, lo = 1 - clamp((lid - 0.5) * 2);
  s += `<g transform="translate(${(70 * lid).toFixed(1)},${ly.toFixed(1)}) rotate(${lr.toFixed(1)})" opacity="${lo.toFixed(2)}"><rect x="-68" y="-14" width="136" height="24" rx="6" fill="#6fae72" stroke="${INK}" stroke-width="6"/><path d="M0,-14 q-34,-34 -40,-6 q10,10 40,6 q34,-34 40,-6 q-10,10 -40,6" fill="#e2574c" stroke="${INK}" stroke-width="5"/></g>`;
  return s + '</g>';
}
function saleSign(t) {   // 揭曉：小攤子＋「SALE $1」牌子
  const k = E.back(clamp((t - 13.05) / 0.3)); if (k <= 0) return '';
  const { x, y } = SIGN;
  return `<g transform="translate(${x},${y}) scale(${k.toFixed(3)})" font-family="${FONT}" text-anchor="middle"><path d="M-70,0 L-40,-200 M70,0 L40,-200" stroke="#8a5a38" stroke-width="12" stroke-linecap="round"/>
    <rect x="-95" y="-330" width="190" height="140" rx="10" fill="#fffaf0" stroke="${INK}" stroke-width="7"/><text y="-268" font-size="54" font-weight="bold" fill="#c94a3e">SALE</text><text y="-212" font-size="46" font-weight="bold" fill="${INK}">$1</text></g>`;
}

// ---------------- 朋友 ＋ 小幕 ----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = 1, rot = Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 10, flipR = 10, y = FR.y, mouth = 0;
  if (r < 13) {
    if (r > GIVE[0]) { flipL = 60; flipR = 60; }   // 伸手接禮物
    if (r > LIFT[0]) { flipL = 80 + 20 * E.io(clamp((r - LIFT[0]) / 0.4)); flipR = flipL; lids = r < PUT[0] ? 0 : 0; mouth = r < PUT[0] ? 0.3 : 0; }
    if (r > PUT[0]) { const u = E.io(clamp((r - PUT[0]) / 0.3)); flipL = 100 + 50 * u; flipR = flipL; }
    if (r > PUT[1] && r < GRAB[0]) { rot = 7 * Math.sin((r - PUT[1]) * 14); squash = 0.04 * Math.sin((r - PUT[1]) * 20); lids = 0.6; flipL = 150 + 15 * Math.sin(r * 16); flipR = 150 - 15 * Math.sin(r * 16); }
    if (r > GRAB[0]) { const u = E.io(clamp((r - GRAB[0]) / 0.4)); flipL = 150 - 140 * u; flipR = flipL; lids = 0; rot = -2; }
  } else { lids = t > 14 ? 1 : 0.2; flipL = 20; flipR = 20; y -= 6 * laughAt(t, 14); mouth = t > 14 ? 0.3 : 0; }
  lids = blink(r, [1.7, 8.1, 9.8], lids);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x: FR.x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, tail: Math.sin(r * 2.4) * 2 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0, look = -1, rot = Math.sin(r * 1.3) * 1.5, squash = Math.sin(r * 2) * 0.01, flipL = 60, flipR = 60, mouth = 0, x = MU.x, y = MU.y;
  if (r < 13) {
    if (r < GIVE[0]) { lids = 0.3; y -= 8 * hop(r, 0.3, 0.3); }   // 捧著禮物，有點害羞
    if (r > GIVE[0]) { const u = E.io(clamp((r - GIVE[0]) / 0.5)); flipL = 60 + 30 * u; flipR = 60 - 50 * u; x -= 40 * u; }
    if (r > GIVE[1] + 0.2) { flipL = 10; flipR = 10; lids = 0; y -= 10 * hop(r, LIFT[1], 0.3); }
    if (r > PUT[1] + 0.3) { lids = 0.2; rot = 4; }   // 發現太小，冷汗
    if (r > GRAB[0] - 0.15) { const u = E.io(clamp((r - GRAB[0] + 0.15) / 0.3)); flipL = 10 + 95 * u * (1 - clamp((r - GRAB[1] - 0.2) / 0.3)) + 30 * clamp((r - GRAB[1] - 0.2) / 0.3); rot = -6; lids = 0; }
  } else {
    x = MU.x - 20; lids = 0; look = 1; rot = 4; flipL = 10; flipR = 120 + 15 * Math.sin(t * 9);
    if (t > VO.c02 + 0.4) { y -= 12 * hop(t, VO.c02 + 0.5, 0.3); lids = 1; }
  }
  lids = blink(r, [1.4, 8.4, 10.1], lids);
  const talk = t < 11 ? mouthFrom('c01', t) : mouthFrom('c02', t);
  return { x, y, pose: 'stand', rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: Math.sin(r * 2.4) * 2 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let front = greenPenguin(f) + penguin(m);
  if (r < 13) {
    const pm = toWorld(m, -20, -150), pf = toWorld(f, 20, -150), u = E.io(clamp((r - GIVE[0]) / (GIVE[1] - GIVE[0])));
    const gp = { x: pm.x + (pf.x - pm.x) * u, y: pm.y + (pf.y - pm.y) * u - 30 * Math.sin(u * Math.PI) };
    const boxK = 1 - clamp((r - LIFT[1] - 0.1) / 0.2);
    let sw = '';
    if (r > LIFT[0] - 0.05) {
      const held = toWorld(f, 0, -250), head = toWorld(f, 0, -430), back = toWorld(m, -30, -190);
      let p = { x: pf.x + (held.x - pf.x) * E.out(clamp((r - LIFT[0]) / 0.5)), y: pf.y - 20 + (held.y - pf.y + 20) * E.out(clamp((r - LIFT[0]) / 0.5)) }, k = 1, rot = 0;
      if (r > PUT[0]) { const v = E.io(clamp((r - PUT[0]) / (PUT[1] - PUT[0]))); p = { x: p.x + (head.x - p.x) * v, y: p.y + (head.y - p.y) * v }; k = 1 - 0.1 * v; rot = f.rot; }
      if (r > GRAB[0]) { const v = E.io(clamp((r - GRAB[0]) / (GRAB[1] - GRAB[0]))); p = { x: p.x + (back.x - p.x) * v, y: p.y + (back.y - p.y) * v }; k = 0.9 - 0.1 * v; rot = 0; }
      sw = sweater(p, k * 0.62 * 1.1, rot);
    }
    front = greenPenguin(f) + penguin(m) + (boxK > 0 ? gift(gp, clamp((r - OPEN) / 0.35), 0.62 * 1.3 * boxK) : '') + sw + sweatDrop(m, r, PUT[1] + 0.3);
  } else {
    const hk = E.back(clamp((t - 13.2) / 0.3));
    front = saleSign(t) + greenPenguin(f) + penguin(m) + (hk > 0 ? `<path d="M${SIGN.x - 30},${SIGN.y - 190} L${SIGN.x},${SIGN.y - 140} L${SIGN.x + 30},${SIGN.y - 190}" fill="none" stroke="${INK}" stroke-width="4"/>` + sweater({ x: SIGN.x, y: SIGN.y - 110 }, 0.62 * 0.95 * hk, Math.sin(t * 5) * 5) : '');
  }
  return frame2({ roomOpts: { time: [16, 0], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind: TREE_BG(r), front, frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}
function TREE_BG(t) {   // 上一集的聖誕樹（已經裝飾好）
  let s = `<g transform="translate(980,1270) scale(0.85)"><path d="M-62,0 L-50,-70 H50 L62,0 Z" fill="#c4553f" stroke="${INK}" stroke-width="6"/><rect x="-18" y="-110" width="36" height="44" fill="#8a5a38" stroke="${INK}" stroke-width="5"/>`;
  [[-200, -100, 360], [-160, -270, 300], [-115, -420, 240]].forEach(([hw, by, h]) => { s += `<path d="M${hw},${by} Q0,${by + 26} ${-hw},${by} L0,${by - h} Z" fill="#4f8f53" stroke="${INK}" stroke-width="6"/>`; });
  [[-120, -140, '#e2574c'], [90, -170, '#5fa6d9'], [-60, -320, '#f3c64a'], [70, -360, '#e2574c'], [0, -520, '#5fa6d9'], [-140, -250, '#7cc06e'], [130, -280, '#f3c64a']].forEach(([x, y, c], i) => { s += `<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="${INK}" stroke-width="5" opacity="${(Math.floor(t * 3) + i) % 4 ? 1 : 0.7}"/>`; });
  return s + `<path d="M0,-706 l13,28 l31,4 l-23,21 l6,31 l-27,-15 l-27,15 l6,-31 l-23,-21 l31,-4 Z" fill="#f3c64a" stroke="${INK}" stroke-width="6"/></g>`;
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.38, b: 4.5, en: "It's a little small...", text: '好像有點小……' },
  { a: 4.58, b: 6.4, en: 'Never mind!', text: '算了，沒關係！' },
  { a: 13.68, b: 15, en: 'For sale!', text: '大拍賣！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">Never <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">mind</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(80, -40)}<text y="44" font-size="54" fill="${INK}">＝ 算了，沒關係</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">叫對方不用在意、當我沒說</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(84, -6)}<text y="80" font-size="54" fill="${INK}">算了，沒關係</text>`, { w: 740, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Never mind <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">那我賣</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">不合穿？算了，那我拿去賣！</text></g>`;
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
  const ev = [['whoosh', GIVE[0]], ['tagpop', OPEN], ['rustle', LIFT[0], 0.5], ['sparkle', LIFT[1]], ['rustle', PUT[0], 1.5], ['sweat', PUT[1] + 0.3], ['whoosh', GRAB[0]],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['rustle', r(PUT[0]), 1.0],
    ['reveal', 13.0], ['zoom', 13.05], ['stamp', 13.15], ['coin', 13.5], ['land', VO.c02 + 0.65], ['endchime', 14.7]];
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
