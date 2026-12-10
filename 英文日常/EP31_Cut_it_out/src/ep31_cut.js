// 英文日常 EP31《一直被戳，要說 Cut it out!》15 秒直式 Shorts（1080×1920，30fps）
// 小幕感冒好了，閒到發慌，坐在沙發上一直戳旁邊看書的朋友的臉頰。朋友冒青筋：Cut it out!
// 揭曉：小幕拿出剪刀和紙，喀嚓喀嚓「剪下來」一顆愛心送給朋友：Cut it out? Done!
//
// 用法：
//   node ep31_cut.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep31_cut.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep31_cut.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 262], [0.867, 258]]), cy: 940, z: track(t, [[0, 3.0], [0.867, 3.15]]) }),   // 朋友專心看書
  B: t => ({ cx: track(t, [[0.867, 520], [3, 500]]), cy: 990, z: track(t, [[0.867, 1.3], [3, 1.36]]) }),
  C: () => ({ cx: 360, cy: 960, z: 1.9 }),
  D: t => t < 13 ? ({ cx: 280, cy: 940, z: track(t, [[7, 2.55], [11, 2.62]]) })   // 朋友說的，D 鏡對朋友
    : ({ cx: track(t, [[13, 280], [13.3, 380, 'io']]), cy: track(t, [[13, 940], [13.3, 930, 'io']]), z: track(t, [[13, 2.62], [13.3, 1.9, 'io']]) }),
};
const VO = { cf1: 4.4, n01: 7.42, r01: 9.15, c02: 13.95 };
const REP = 3.4;

// ---------------- 位置與動作時間 ----------------
const FRS = { x: 230, y: 1048 }, MUS = { x: 470, y: 1048 }, POKES = [3.0, 3.35, 3.7, 4.05], ANGRY = 4.3, SCI = 13.05, CUTS2 = [13.25, 13.45, 13.65], HEART = 13.85, GIVE = [14.1, 14.4];
function book(o, t) {   // 朋友手上的書
  const p = toWorld(o, 0, -150), fl = Math.sin(t * 0.7) > 0.95 ? 1 : 0;
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${((o.rot || 0) * 0.5).toFixed(1)})"><path d="M0,-6 L-62,-16 L-62,40 L0,50 Z" fill="#fffaf0" stroke="${INK}" stroke-width="5"/><path d="M0,-6 L62,-16 L62,40 L0,50 Z" fill="#fffaf0" stroke="${INK}" stroke-width="5"/>
    <path d="M-52,2 L-10,8 M-52,14 L-10,20 M-52,26 L-10,32 M10,8 L52,2 M10,20 L52,14 M10,32 L52,26" stroke="#9a8a7a" stroke-width="3"/><path d="M0,-6 L0,50" stroke="${INK}" stroke-width="4"/><path d="M-66,-20 L-66,44 L0,56 L66,44 L66,-20" fill="none" stroke="#c9714a" stroke-width="6"/></g>`;
}
function pokeOf(r) { let k = 0; for (const p of POKES) k = Math.max(k, track(r, [[p - 0.12, 0], [p, 1], [p + 0.12, 0]])); return k; }
function angryMark(o, t) {   // 生氣的青筋
  const k = E.back(clamp((t - ANGRY) / 0.2)); if (k <= 0 || t > 6.4) return '';
  return local(o, `<g transform="translate(-110,-330) scale(${k.toFixed(3)})" fill="none" stroke="#d24b3a" stroke-width="9" stroke-linecap="round"><path d="M-22,-6 q10,-4 8,-16 M6,-22 q4,10 16,8 M22,6 q-10,4 -8,16 M-6,22 q-4,-10 -16,-8"/></g>`);
}
function pokeStar(o, t) {   // 戳到臉頰的小星星
  for (const p of POKES) { const u = (t - p) / 0.25; if (u >= 0 && u < 1) { const c = toWorld(o, 100, -238); return `<g transform="translate(${c.x.toFixed(1)},${c.y.toFixed(1)})" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}"><path d="M8,-12 l${(8 + 8 * u).toFixed(1)},-8 M12,0 l${(12 + 8 * u).toFixed(1)},0 M8,12 l${(8 + 8 * u).toFixed(1)},8"/></g>`; } }
  return '';
}
function scissors(p, t) {
  const open = Math.max(...CUTS2.map(c => track(t, [[c - 0.1, 1], [c, 0], [c + 0.1, 1]]))) * 18;
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(-30)"><g transform="rotate(${(-open).toFixed(1)})"><path d="M0,0 L54,-4" stroke="#c9c2b8" stroke-width="7" stroke-linecap="round"/><circle cx="-12" cy="8" r="10" fill="none" stroke="#d24b3a" stroke-width="6"/></g><g transform="rotate(${open.toFixed(1)})"><path d="M0,0 L54,4" stroke="#c9c2b8" stroke-width="7" stroke-linecap="round"/><circle cx="-12" cy="-8" r="10" fill="none" stroke="#d24b3a" stroke-width="6"/></g></g>`;
}
function paper(p, t) {   // 剪剪剪 → 變出一顆愛心
  const h = clamp((t - HEART) / 0.25);
  if (h <= 0) { const bits = CUTS2.filter(c => t > c).length; return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><rect x="-34" y="-40" width="68" height="80" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>${bits > 0 ? `<path d="M-34,-40 L-20,-28 L-34,-14" fill="none" stroke="${INK}" stroke-width="3"/>` : ''}</g>`; }
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${(1 + 0.3 * E.back(h)).toFixed(3)})"><path d="M0,30 C-50,-4 -36,-44 0,-20 C36,-44 50,-4 0,30 Z" fill="#f2a89f" stroke="${INK}" stroke-width="4"/></g>`;
}
function scraps(t) {   // 剪下來的紙屑飄落
  let s = ''; CUTS2.forEach((c, i) => { const u = (t - c) / 0.8; if (u < 0 || u > 1) return; s += `<rect x="${(520 + i * 18 + 10 * Math.sin(u * 8)).toFixed(1)}" y="${(880 + 160 * u).toFixed(1)}" width="12" height="9" fill="#fffaf0" stroke="${INK}" stroke-width="2" transform="rotate(${(u * 300).toFixed(0)},${(526 + i * 18).toFixed(1)},${(884 + 160 * u).toFixed(1)})" opacity="${(1 - u).toFixed(2)}"/>`; });
  return s;
}

// ---------------- 朋友（坐著看書）＋小幕（坐旁邊，好無聊）----------------
function frAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.35, look = 0.3, rot = -2 + Math.sin(r * 1.1) * 1, squash = Math.sin(r * 1.6) * 0.01, flipL = 70, flipR = 70, mouth = 0;
  if (r < 13) {
    const pk = pokeOf(r); rot -= 6 * pk; squash += 0.03 * pk;
    if (r > POKES[1]) lids = 0.55;
    if (r > ANGRY) { const a = track(r, [[ANGRY, 0], [ANGRY + 0.15, 1, 'out'], [6.3, 1], [6.6, 0]]); rot = -2 + 8 * a; lids = 0.6; look = 1; flipR = 70 + 40 * a; }
  } else {
    lids = 0.55; look = 1;
    if (t > HEART) lids = 0;
    if (t > 14.45) lids = 1;
  }
  lids = blink(r, [1.3, 8.0, 9.7], lids);
  const laugh = laughAt(t, 14.45);
  const talk = t < 11 ? mouthFrom('cf1', t) : 0;
  return { x: FRS.x, y: FRS.y - 4 * laugh, pose: 'sit', sink: 1, rot, squash: squash + 0.02 * laugh, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : 0.2 * laugh, tail: 0 };
}
function muAt(t) {
  const ts = story(t), r = t < 13 ? ts : t;
  let lids = 0.5, look = -1, rot = 4 + Math.sin(r * 1.2) * 2, squash = Math.sin(r * 2) * 0.01, flipL = 8, flipR = 8, mouth = 0, y = MUS.y;
  if (r < 13) {
    if (r < 2.9) { lids = 0.55; rot += 4 * Math.sin(r * 2.2); flipR = 8 + 12 * Math.abs(Math.sin(r * 2)); }   // 好無聊，晃來晃去
    const pk = pokeOf(r), reach = track(r, [[2.8, 0], [2.95, 1], [ANGRY + 0.05, 1], [ANGRY + 0.2, 0]]);
    flipL = 8 + (94 + 16 * pk) * reach; rot -= 8 * reach; lids = reach > 0.5 ? 0.1 : lids; mouth = reach > 0.5 ? 0.12 : 0;
    if (r > ANGRY) { lids = 0; y -= 18 * hop(r, ANGRY, 0.25); flipL = 8; flipR = 8; mouth = 0; }
    if (r > 5.0) lids = 0.3;
  } else {
    flipL = 8 + 75 * track(t, [[SCI - 0.1, 0], [SCI + 0.1, 1]]); flipR = 8 + 75 * track(t, [[SCI - 0.1, 0], [SCI + 0.1, 1]]); lids = 0.1; rot = -2;
    if (t > HEART) { lids = 1; mouth = 0.1; }
  }
  lids = blink(r, [1.7, 8.3, 10.0], lids);
  const talk = t >= 13 ? mouthFrom('c02', t) : 0;
  return { x: MUS.x, y, pose: 'sit', sink: 1, rot, squash, lids, look, flipL, flipR, mouth: talk > 0.05 ? talk : mouth, scarf: 'messy', tail: 0 };
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t), r = t < 13 ? ts : t;
  const m = Object.assign({ s: 0.62 }, muAt(t)), f = Object.assign({ s: 0.62 }, frAt(t));
  let behind = greenPenguin(f) + book(f, r) + penguin(m);
  if (r < 13) behind += pokeStar(f, r) + angryMark(f, r) + (r > ANGRY + 0.3 && r < 6.5 ? sweatDrop(m, r, ANGRY + 0.3) : '');
  else {
    const hp = finTip(m, -1, 100), sp = finTip(m, 1, 100);
    const g = E.io(clamp((t - GIVE[0]) / (GIVE[1] - GIVE[0]))), fc = toWorld(f, 60, -120);
    const pp = { x: hp.x + (fc.x - hp.x) * g, y: hp.y - 20 + (fc.y - hp.y + 20) * g };
    behind += paper(pp, t) + (t < HEART + 0.2 ? scissors({ x: sp.x - 50, y: sp.y - 30 }, t) : '') + scraps(t);
  }
  return frame2({ roomOpts: { time: [10, 30], note: null, lampOn: false, doorOpen: 0, shoes: 'door', mat: 'none' }, behind, front: '', frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 4.38, b: 6.0, en: 'Cut it out!', text: '夠了，別鬧了！' },
  { a: 13.93, b: 15, en: 'Cut it out? Done!', text: '剪下來？剪好了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Cut it out</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(86, 30)}`; h = 230;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(82, -40)}<text y="44" font-size="54" fill="${INK}">＝ 夠了，別鬧了</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">叫人停止煩人的行為</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 700, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(86, -6)}<text y="80" font-size="54" fill="${INK}">夠了，別鬧了</text>`, { w: 700, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Cut it out <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">卡ㄉ掉</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">夠了！給我卡掉！</text></g>`;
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
  const ev = [['page', 0.4], ['sigh', 1.3], ['poke', POKES[0]], ['poke', POKES[1]], ['poke', POKES[2]], ['poke', POKES[3]], ['stamp', ANGRY], ['sweat', ANGRY + 0.4], ['page', 5.6],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5], ['poke', r(POKES[1])], ['poke', r(POKES[2])], ['poke', r(POKES[3])],
    ['reveal', 13.0], ['snip', CUTS2[0]], ['snip', CUTS2[1]], ['snip', CUTS2[2]], ['sparkle', HEART], ['rustle', GIVE[0], 0.3], ['endchime', 14.5]];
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
