// 英文日常 EP16《還沒準備好，該說 Hold on!》15 秒直式 Shorts（1080×1920，30fps）
// 新故事線：隔天早上，小幕家客廳（scene.js 的 frame2，沿用 EP01–03）。朋友敲門、開門探頭問 Are you ready?，
// 小幕還在沙發上睡，驚醒跳起來、抓起圍巾說 Hold on!；揭曉時圍巾終於圍好，但打了大歪結
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep16_holdon.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep16_holdon.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep16_holdon.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, tableOnly, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 1010], [0.867, 1004]]), cy: 790, z: track(t, [[0, 2.6], [0.867, 2.7]]) }),   // 敲門
  B: t => ({ cx: track(t, [[0.867, 520], [3, 500]]), cy: 1000, z: track(t, [[0.867, 1.18], [3, 1.26]]) }),   // 客廳全景，小幕在沙發睡
  C: () => ({ cx: 640, cy: 1010, z: 1.25 }),                                          // 小幕＋門口的朋友
  D: t => ({ cx: 450, cy: 1056, z: track(t, [[7, 2.6], [11, 2.66]]) }),             // 小幕中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.72, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 共用：局部座標轉世界座標 ----------------
function toWorld(o, lx, ly) {
  const s = o.s || 0.62, r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}
const finTip = (o, side) => { const f = side > 0 ? o.flipR : o.flipL, th = (18 + f) * Math.PI / 180; return toWorld(o, side * (150 + 123 * Math.sin(th)), -190 + 123 * Math.cos(th)); };

// ---------------- 敲門、早晨窗戶、Zzz ----------------
const KNOCKS = [0.15, 0.38, 0.61];
function knock(t) {
  let s = '';
  for (const k of KNOCKS) {
    const u = (t - k) / 0.25;
    if (u < 0 || u > 1) continue;
    const o = 1 - u, r = 20 + 40 * u;
    s += `<g opacity="${o.toFixed(2)}" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M${930 - r},${760 - r * 0.6} l-18,-10 M${930 - r - 6},${760} l-22,0 M${930 - r},${760 + r * 0.6} l-18,10"/></g>`;
  }
  return s;
}
function morningWindow() {   // 早上的天空蓋在窗戶上（窗框之內）
  return `<defs><linearGradient id="morning" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ee"/><stop offset="1" stop-color="#f3e6c4"/></linearGradient></defs>
    <rect x="79" y="159" width="382" height="452" fill="url(#morning)" opacity=".95"/><circle cx="380" cy="250" r="44" fill="#ffe08a" opacity=".9"/>`;
}
function zzz(t, m) {
  if (t > WAKE) return '';
  let s = '';
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.55 + i / 3) % 1), p = toWorld(m, 120, -440);
    s += `<text x="${(p.x + u * 60 + i * 6).toFixed(1)}" y="${(p.y - u * 110).toFixed(1)}" font-family="DejaVu Sans" font-weight="bold" font-size="${(26 + u * 18).toFixed(1)}" fill="#7d98ad" stroke="${INK}" stroke-width="2" opacity="${(Math.sin(u * Math.PI)).toFixed(2)}">Z</text>`;
  }
  return s;
}
// 圍巾：掛在沙發椅背上 → 4.55 被小幕抓起，拿在左翅尖甩
const GRAB = 4.55;
function looseScarf(t, m) {
  if (t >= GRAB_DONE) return '';
  if (t < GRAB) return `<path d="M150,822 Q210,808 270,822 L272,842 Q210,828 150,842 Z M246,830 l26,0 l6,108 l-24,4 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;   // 搭在沙發椅背上
  const p = finTip(m, -1), sw = Math.sin((t - GRAB) * 2 * Math.PI * 2.4);
  return `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(sw * 30).toFixed(1)})"><path d="M-12,0 Q${(-30 + sw * 20).toFixed(1)},60 ${(-10 + sw * 30).toFixed(1)},130 L${(10 + sw * 30).toFixed(1)},126 Q${(-6 + sw * 20).toFixed(1)},60 12,0 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;
}
const GRAB_DONE = 99;   // 揭曉前一直拿在手上（揭曉時另外處理）

// ---------------- 小幕（黃圍巾）----------------
const SOFA = { x: 340, y: 1048 }, STANDP = { x: 440, y: 1290 };
const WAKE = 3.95, HOP = 4.2, REP = 3.95;   // 驚醒、跳下沙發；重播 3.95–4.7
function muWorld(t) {
  if (t < HOP) {
    const startle = track(t, [[WAKE, 0], [WAKE + 0.08, 1, 'out']]);
    const sq = track(t, [[WAKE, 0], [WAKE + 0.06, -0.08, 'out'], [HOP, 0.05, 'io']]);
    const lids = t < WAKE ? 1 : track(t, [[WAKE, 1], [WAKE + 0.06, 0, 'out']]);
    const breathe = t < WAKE ? Math.sin(t * 2 * Math.PI * 0.4) * 0.02 : 0;
    return { x: SOFA.x, y: SOFA.y, pose: 'sit', sink: 1, rot: 12 * (1 - startle), squash: sq + breathe, lids, look: 0.8 * startle, flipL: 4 + 40 * startle, flipR: 4 + 40 * startle, mouth: 0, scarf: 'none' };
  }
  const k = clamp((t - HOP) / 0.3);
  const x = SOFA.x + (STANDP.x - SOFA.x) * k, y = SOFA.y + (STANDP.y - SOFA.y) * k - Math.sin(Math.PI * k) * 80;
  // 4.6 右翅舉起「等一下」；之後手忙腳亂轉圈圍圍巾
  const stop = track(t, [[4.55, 0], [4.7, 1, 'out'], [5.4, 1], [5.6, 0, 'io']]);
  const flail = t > 5.4 ? Math.sin((t - 5.4) * 2 * Math.PI * 1.8) : 0;
  const rot = t > 5.4 ? flail * 9 : 0;
  const flipL = t < GRAB ? 40 : 70 + flail * 30, flipR = 8 + 130 * stop + (t > 5.4 ? 30 + flail * 25 : 0);
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[HOP + 0.28, 0], [HOP + 0.32, 0.07, 'out'], [HOP + 0.5, 0, 'io']]);
  let lids = blink(t, [8.6, 10.2], 0);
  const look = track(t, [[HOP, 0.8], [5.4, 0.8], [5.6, 0, 'io']]) + (t > 5.6 ? flail * 0.6 : 0);
  return { x, y, rot, pose: 'stand', squash: sq, lids, look, flipL, flipR, mouth: mouthFrom('c01', t), scarf: 'none' };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播驚醒、跳下沙發、抓圍巾
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  if (t >= 13.55) {   // 揭曉：圍巾圍好了，但是打歪結；挺胸
    m.scarf = 'messy'; m.rot = 0; m.flipL = 8 + 20 * Math.sin(Math.min(1, (t - 13.55) / 0.3) * Math.PI); m.flipR = 8; m.look = 0;
    m.squash = track(t, [[13.55, 0.06], [13.75, -0.05, 'out'], [14.1, -0.02, 'io']]);
    m.lids = track(t, [[13.9, 0], [14.1, 0.4, 'io']]);
  }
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
    const acc = -190 * a - 7 * v - 0.5 * rotAcc + 0.12 * xAcc - 260 * sqVel;
    v += acc * dt; a = clamp(a + v * dt, -32, 32);
    out.push([a, v]); prev2 = prev; prev = cur;
  }
  return { at: t => out[clamp(Math.round((t - t0) / dt), 0, out.length - 1)] };
}
const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(REP + 0.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(REP + t - 11)[0] : TAIL_B.at(t)[0]; }

// ---------------- 朋友（綠圍巾）：開門探頭 ----------------
const FR = { x: 1012, y: 1180 }, OPEN = 3.0;
function friendWorld(t) {
  const x = track(t, [[OPEN, 1095], [OPEN + 0.3, FR.x, 'out']]);
  let lids = blink(t, [4.9, 9.6], 0);
  const look = -1, rot = -6 + Math.sin(t * 1.3);
  const wave = track(t, [[OPEN + 0.1, 0], [OPEN + 0.25, 1, 'out'], [4.3, 1], [4.6, 0, 'io']]);
  const tilt = track(t, [[HOP + 0.3, 0], [HOP + 0.5, -6, 'io']]);   // 看小幕手忙腳亂，歪頭
  return { x, y: FR.y, rot: rot + tilt, pose: 'stand', lids, look, squash: Math.sin(t * 2.1 + 1) * 0.012, flipL: 8 + 120 * wave + Math.sin((t - OPEN) * 2 * Math.PI * 2.4) * 18 * wave, flipR: 8, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  const f = friendWorld(7.0);
  if (t >= 13.9) f.lids = track(t, [[13.9, 0], [14.1, 1, 'io']]);   // 看到歪結笑瞇眼
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tr = t >= 11 && t < 11.75 ? REP + t - 11 : t;
  const doorOpen = track(tr >= 11.75 && t >= 11.75 ? 7 : tr, [[OPEN - 0.05, 0], [OPEN + 0.25, 0.8, 'out']]);
  const scarfLoose = t >= 13.55 ? '' : looseScarf(tr, m);
  const fr = tr >= OPEN - 0.02 || t >= 11 ? greenPenguin(f) : '';
  const sitting = m.pose === 'sit';
  return frame2({ roomOpts: { time: [7, 50], note: null, lampOn: false, doorOpen, shoes: 'door', mat: 'none' },
    behind: morningWindow() + fr + (sitting ? (t < GRAB ? looseScarf(t, m) : '') + penguin(m) + zzz(tr, m) : '') + knock(t),
    front: sitting ? '' : penguin(m) + scarfLoose,
    fg: tableOnly(), frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.2, en: 'Are you ready?', text: '準備好了嗎？' },
  { a: 4.67, b: 6.2, en: 'Hold on!', text: '等一下！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Hold on</tspan>!</text>`;
const WORDCARD = { x: 540, y: 380, tilt: -2 };   // D 鏡字卡：小幕頭上
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${NOW(96, 34)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 等一下！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">打電話說「請稍等」也用它</text>` : '');
      h = 320;
    }
    s += card(t, 7, 11, inner, { w: 680, h, ...WORDCARD, outAt: 0.12 });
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">等一下！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Hold on <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">齁等</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">齁～等一下啦！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [...KNOCKS.map(k => ['tap', k]), ['creak', OPEN],
    ['subpop', WAKE], ['hopair', HOP], ['land', HOP + 0.3], ['rustle', GRAB, 0.3], ['rustle', 5.4, 1.2],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6], ['rustle', 7.0, 0.6], ['rustle', 8.6, 0.6], ['rustle', 10.2, 0.6],
    ['subpop', 11 + WAKE - REP], ['hopair', 11 + HOP - REP], ['land', 11 + HOP - REP + 0.3], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['poof', 13.55], ['ding', 14.15]];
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
