// 英文日常 EP02《累到倒進沙發，該說 I'm beat》15 秒直式 Shorts（1080×1920，30fps）
// 結構沿用 EP01：A 腳部特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
// 角色與客廳沿用「日常讀一幕」scene.js；本檔新增：包包落地、綠圍巾朋友坐沙發、小幕趴進沙發、字卡。
//
// 用法：
//   node ep02_beat.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep02_beat.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep02_beat.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, penguin, W, H, C, INK } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（以格號為準，與 EP01 相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 1012], [0.867, 940]]), cy: 1182, z: 9 }),          // 門口腳部特寫
  B: t => ({ cx: track(t, [[0.867, 880], [3, 840]]), cy: 1075, z: 1.8 }),          // 全身
  C: () => ({ cx: 470, cy: 1000, z: 1.35 }),                                         // 雙人中景
  D: t => ({ cx: 470, cy: 965, z: track(t, [[7, 2.25], [11, 2.32]]) }),           // 中近景（趴著的小幕）
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.5, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 小幕（黃圍巾）----------------
// 0–2.4 從門口拖著腳步走進來（1.85 包包滑落）→ 2.4–3.4 停下看沙發 → 3.4–4.1 再挪幾步 → 4.1 撲上沙發 → 4.5 趴進坐墊
const LIE = { x: 615, y: 985 };
const HOP = 4.1, LAND = 4.5;
function muX(t) { return t < 2.4 ? 1010 - 111 * t : t < 3.4 ? 743.6 : t < HOP ? track(t, [[3.4, 743.6], [HOP, 700, 'lin']]) : track(t, [[HOP, 700], [LAND, LIE.x, 'out']]); }
function muWorld(t) {
  const walking = t < 2.4 || (t >= 3.4 && t < HOP);
  const ph = t * 2 * Math.PI * 1.7, wa = walking ? 1 : 0;
  const sway = Math.sin(ph) * 9 * wa, bob = -Math.abs(Math.sin(ph)) * 6 * wa;
  const ground = track(t, [[0, 1236], [2.4, 1215], [HOP, 1205]]);
  const y = t < HOP ? ground + bob : track(t, [[HOP, 1205], [4.3, 935, 'out'], [LAND, LIE.y, 'in']]);
  const rot = t < HOP ? -2 : track(t, [[HOP, -2], [4.18, 6, 'out'], [LAND, -90, 'in'], [4.62, -84, 'out'], [4.78, -90, 'in']]);
  const sq = t < HOP ? 0.05 + track(t, [[3.95, 0], [HOP, 0.1, 'io']]) : track(t, [[HOP, 0.1], [4.18, -0.08, 'out'], [LAND, 0], [4.56, 0.12, 'out'], [4.85, 0, 'io']]);
  let lids = track(t, [[0, 0.62], [2.4, 0.62], [2.55, 0.4, 'out'], [3.3, 0.4], [3.5, 0.62, 'io'], [4.18, 0.62], [4.3, 1, 'in'], [4.9, 1], [5.1, 0.62, 'io'],
    [6.9, 0.62], [7.3, 0.72, 'io']]);
  lids = blink(t, [1.3, 3.05, 6.2, 8.6, 10.4], lids);
  const look = track(t, [[0, 0], [2.4, 0], [2.6, -1, 'out'], [3.3, -1], [3.5, -0.4, 'io'], [5.1, -0.4], [5.3, -1, 'out'], [6.9, -1], [7.3, 0, 'io']]);
  return { x: muX(t), y, rot, sway, pose: 'stand', squash: sq + Math.sin(t * 2.0) * 0.01, lids, look, bag: t < 1.85,
    flipL: track(t, [[HOP, 0], [4.25, 70, 'out'], [LAND, 20, 'in']]), flipR: track(t, [[HOP, 0], [4.25, 70, 'out'], [LAND, 20, 'in']]),
    mouth: mouthFrom('c01', t), onSofa: t >= 4.28 };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.0 + (t - 11)), { mouth: 0 });   // 重播 4.0–4.75 的撲進沙發
  const m = muWorld(5.2);                                                       // 趴定
  m.squash = Math.sin(t * 2.0) * 0.012; m.look = t < 13 ? -0.4 : 0; m.mouth = mouthFrom('c02', t);
  m.lids = t < 13 ? blink(t, [12.4], 0.62) : track(t, [[13, 0.7], [14.0, 0.7], [14.35, 1, 'io']]);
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
    const acc = -190 * a - 7 * v - 0.4 * rotAcc + 0.12 * xAcc - 260 * sqVel;
    v += acc * dt; a = clamp(a + v * dt, -32, 32);
    out.push([a, v]); prev2 = prev; prev = cur;
  }
  return { at: t => out[clamp(Math.round((t - t0) / dt), 0, out.length - 1)] };
}
const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(5.2));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(4.0 + t - 11)[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾，坐在沙發左側滑手機）----------------
function friendWorld(t) {
  let lids = track(t, [[0, 0.4], [2.9, 0.4], [3.05, 0, 'out'], [4.1, 0], [4.25, 0.15, 'io'], [4.6, 0, 'out']]);
  lids = blink(t, [3.9, 6.3, 6.5, 9.8], lids);
  const look = track(t, [[0, 0.3], [2.9, 0.3], [3.05, -1, 'out']]);
  const sq = track(t, [[LAND, 0], [4.55, 0.05, 'out'], [4.8, 0, 'io']]) + Math.sin(t * 2.1 + 1) * 0.012;   // 小幕撲上來，坐墊一震
  return { x: 175, y: 1048, pose: 'sit', sink: 1, rot: 5, lids, look, flip: true, phone: true, squash: sq, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.0 + (t - 11)), { mouth: 0 });
  const f = friendWorld(5.2); f.lids = blink(t, [12.7], 0); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 包包：1.85 從肩上滑落，2.15 落地 ----------------
function bag(t) {
  if (t < 1.85) return '';
  const x0 = muX(1.85) - 78, y0 = 1110;
  const k = clamp((t - 1.85) / 0.3), x = x0 - 8 * k, y = t < 2.15 ? y0 + (1222 - y0) * E.in(k) : 1222 - Math.max(0, Math.sin((t - 2.15) / 0.15 * Math.PI)) * 8 * (t < 2.3 ? 1 : 0);
  const rot = track(t, [[1.85, -6], [2.15, -18, 'in'], [2.3, -10, 'out']]);
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(0.72)"><path d="M-70,-90 L60,-90 L72,40 L-80,40 Z" fill="${C.bag}" stroke="${INK}" stroke-width="${5 / 0.72}"/><path d="M-50,-90 Q-5,-170 40,-90" fill="none" stroke="${INK}" stroke-width="7"/><rect x="-50" y="-112" width="56" height="30" rx="4" fill="#c9714a" stroke="${INK}" stroke-width="5"/></g>`;
}
// 撲進沙發的坐墊灰塵
function poofFx(t) {
  if (t < LAND || t > LAND + 0.55) return '';
  const k = (t - LAND) / 0.55, o = 1 - clamp((k - 0.4) / 0.6);
  let s = `<g opacity="${o.toFixed(2)}">`;
  for (const [dx, dy, r] of [[-170, -30, 16], [-120, -70, 12], [40, -60, 14], [90, -20, 12]]) s += `<circle cx="${LIE.x - 120 + dx + Math.sign(dx) * k * 40}" cy="${LIE.y + dy - k * 30}" r="${r * (0.6 + k)}" fill="#efe2c9" stroke="${INK}" stroke-width="3"/>`;
  return s + '</g>';
}
// 揭曉後睡著冒出的 Z
function zzz(t) {
  if (t < 14.3) return '';
  let s = '';
  for (let i = 0; i < 2; i++) {
    const k = ((t - 14.3) / 1.2 + i / 2) % 1, o = Math.sin(Math.PI * k) * clamp((t - 14.3) / 0.3);
    s += `<text x="${(LIE.x - 300 - k * 40 + i * 4).toFixed(1)}" y="${(LIE.y - 60 - k * 70).toFixed(1)}" font-size="${(22 + k * 14).toFixed(1)}" font-family="${FONT}" font-weight="bold" fill="${INK}" opacity="${o.toFixed(2)}">Z</text>`;
  }
  return s;
}

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  let behind = greenPenguin(f), front = '';
  const mu = penguin(m);
  if (m.onSofa) behind += mu; else front += mu;
  front += bag(t >= 11 ? 4.0 : t);
  const extra = (t < 11 ? poofFx(t) : '') + zzz(t);
  const doorOpen = track(t, [[0, 0.15], [0.35, 1, 'out'], [2.3, 1], [2.72, 0, 'in']]);
  return frame2({ roomOpts: { time: [21, 35], note: null, doorOpen: t >= 11 ? 0 : doorOpen, shoes: 'door' }, behind, front, extra,
    frontOpts: { throwOn: false, steam: t * 3 }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.1, en: 'Long day?', text: '今天很累喔？' },
  { a: 5.45, b: 6.95, en: 'I’m beat.', text: '我累死了。' },
];
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,1690) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    if (sb.en) { // 雙語：英文在上、中文在下
      s += `<text y="-44" font-size="68" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.en}</text>`;
      s += `<text y="44" font-size="54" fill="#fffaf0" stroke="${INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.text}</text></g>`;
      continue;
    }
    s += `<text font-size="72" fill="#fffaf0" stroke="${INK}" stroke-width="11" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${sb.text}</text></g>`;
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
const BEAT = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">I’m <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">beat</tspan>.</text>`;
const WORDCARD = { x: 430, y: 380, tilt: -2 };   // D 鏡字卡：小幕上方偏左，避開右側按鈕
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${BEAT(104, 36)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${BEAT(100, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我累死了。</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">本意是「打敗」，被打敗＝累垮</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${BEAT(104, -4)}<text y="84" font-size="58" fill="${INK}">我累死了。</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'I’m beat <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">俺被逼特累</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">被逼到累垮了</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['latch', 0.0], ['creak', 0.04]];
  for (const s of [0.22, 0.8, 1.38, 1.96]) ev.push(['scuff', s]);
  ev.push(['rustle', 1.85, 0.3], ['bagthud', 2.15], ['bagbounce', 2.3], ['doorclose', 2.72], ['latch2', 2.76],
    ['scuff', 3.5], ['scuff', 3.85], ['hopair', 4.12], ['poof', LAND], ['settle', 4.65], ['sigh', 4.85],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['hopair', 11.12], ['poof', 11.5], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['snore', 14.3]);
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
