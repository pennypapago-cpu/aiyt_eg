// 英文日常 EP03《打翻朋友的茶，該說 My bad》15 秒直式 Shorts（1080×1920，30fps）
// 結構沿用 EP01／EP02：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
// 本檔新增：會翻倒的杯子、茶灑出來（茶几上和地上各一灘）、冒汗的汗滴。茶几用 scene.js 新增的 tableOnly()。
//
// 用法：
//   node ep03_mybad.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep03_mybad.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep03_mybad.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frame2, tableOnly, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';
const TEA = '#c98a4a', TEA_DARK = '#a86c34';

// ---------------- 鏡頭表（切點與 EP01、EP02 相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 250], [0.867, 256]]), cy: 1236, z: 5 }),            // 茶杯特寫
  B: t => ({ cx: track(t, [[0.867, 225], [3, 232]]), cy: 1170, z: 1.85 }),           // 全身＋茶几
  C: () => ({ cx: 330, cy: 1080, z: 1.35 }),                                          // 雙人中景
  D: t => ({ cx: 240, cy: 1130, z: track(t, [[7, 2.25], [11, 2.32]]) }),            // 中近景
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.5, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 杯子與茶 ----------------
const MUG = { x: 252, y: 1315 };   // 杯底中心（茶几上）
const HIT = 0.95, DOWN = 1.22;     // 翅膀碰到杯子、杯子倒在茶几上
function mugRot(t) { return track(t, [[HIT, 0], [DOWN, 90, 'in'], [1.3, 78, 'out'], [1.4, 90, 'in']]); }
function mug(t) {
  const r = mugRot(t);
  // 以右下角為支點往右倒
  let s = `<g transform="translate(${MUG.x + 30},${MUG.y}) rotate(${r.toFixed(2)}) translate(-30,0)">`;
  s += `<path d="M-32,-65 L33,-65 L28,0 L-27,0 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M32,-53 q26,4 20,26 q-6,16 -24,12" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M-12,-25 q8,-14 16,0 q8,-14 16,0" fill="none" stroke="#7aa35a" stroke-width="3"/>`;
  if (r < 5) s += `<path d="M-26,-60 L27,-60" stroke="${TEA}" stroke-width="6" stroke-linecap="round"/>`;   // 杯口的茶面
  else s += `<ellipse cx="0.5" cy="-65" rx="32" ry="${Math.min(12, r / 6).toFixed(1)}" fill="${TEA_DARK}" stroke="${INK}" stroke-width="4"/>`;   // 倒下後看得到杯口
  s += '</g>';
  // 熱氣：倒之前才有
  if (t < HIT) {
    const st = 0.6 + 0.4 * Math.sin(t * 3);
    s += `<path d="M${MUG.x - 8},${MUG.y - 80} q-12,-20 0,-40 q12,-20 0,-40 M${MUG.x + 10},${MUG.y - 77} q-10,-18 0,-34" fill="none" stroke="#fff" stroke-width="4" opacity="${st.toFixed(2)}"/>`;
  }
  return s;
}
function spill(t) {   // 茶几上的一灘（從杯口往右擴散）＋從茶几前緣滴到地上的一灘
  if (t < DOWN) return '';
  let s = '';
  const k = E.out(clamp((t - DOWN) / 0.6)), cx = MUG.x + 95 + 20 * k, cy = 1322;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${(20 + 60 * k).toFixed(1)}" ry="${(6 + 11 * k).toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="3" opacity=".92"/>`;
  s += `<path d="M${cx - 30 * k},${cy - 4} q16,-5 30,-2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="${(0.7 * k).toFixed(2)}"/>`;
  // 滴落：茶几前緣往下
  if (t > 1.5) {
    const d = clamp((t - 1.5) / 0.25);
    s += `<path d="M352,1340 L352,${(1340 + 26 * d).toFixed(1)}" stroke="${TEA}" stroke-width="7" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) {
      const tt = (t - 1.6 - i * 0.22); if (tt < 0 || tt > 0.4) continue;
      const y = 1368 + 0.5 * 1600 * tt * tt; if (y > 1462) continue;
      s += `<ellipse cx="352" cy="${y.toFixed(1)}" rx="5" ry="8" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="2"/>`;
    }
    const f = E.out(clamp((t - 1.75) / 1.2));
    if (f > 0) s += `<ellipse cx="356" cy="1466" rx="${(8 + 44 * f).toFixed(1)}" ry="${(3 + 9 * f).toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="3" opacity=".92"/>`;
  }
  return s;
}
// 杯子倒下時噴出的茶滴
const DROPS = (() => { let seed = 23; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = []; for (let i = 0; i < 10; i++) d.push({ vx: 120 + r() * 260, vy: -(120 + r() * 220), r: 4 + r() * 4 }); return d; })();
function drops(t) {
  let s = '';
  for (const d of DROPS) {
    const dt = t - (DOWN - 0.02); if (dt < 0 || dt > 0.6) continue;
    const x = MUG.x + 60 + d.vx * dt, y = 1290 + d.vy * dt + 0.5 * 1500 * dt * dt; if (y > 1330) continue;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${d.r.toFixed(1)}" fill="${TEA}" stroke="${TEA_DARK}" stroke-width="2"/>`;
  }
  return s;
}

// ---------------- 小幕（黃圍巾）：從左邊走進來，右翅掃到杯子 ----------------
const MUX = { stand: 175 };
function muX(t) { return t < HIT ? 30 + 136 * t : track(t, [[HIT, 30 + 136 * HIT], [1.2, MUX.stand, 'out']]); }
function muWorld(t) {
  const walking = t < HIT;
  const ph = t * 2 * Math.PI * 2.2, wa = walking ? 1 : clamp(1 - (t - HIT) / 0.15);
  const sway = Math.sin(ph) * 7 * wa, bob = -Math.abs(Math.sin(ph)) * 7 * wa;
  // 走路時右翅前後擺，正好在 0.95 秒掃到杯子
  const swing = walking ? 22 + 20 * Math.sin(ph - 0.3) : track(t, [[HIT, 40], [1.15, 8, 'out']]);
  // 4.05–4.75：縮起身體認錯（重播的就是這一段）
  const sq = track(t, [[HIT, 0], [1.02, 0.08, 'out'], [1.25, -0.06, 'out'], [1.5, 0, 'io'],
    [4.05, 0], [4.35, 0.1, 'io'], [4.75, 0.08, 'io'], [6.9, 0.08], [7.3, 0.04, 'io']]) + Math.sin(t * 2.2) * 0.01;
  const y = 1290 + bob + track(t, [[4.05, 0], [4.35, 10, 'io'], [4.75, 8]]);
  let lids = track(t, [[0, 0.15], [HIT, 0.15], [1.02, 0, 'out'], [2.5, 0], [4.05, 0], [4.4, 0.45, 'io'], [5.4, 0.45], [5.5, 0.3, 'io'], [6.9, 0.3]]);
  lids = blink(t, [0.4, 2.0, 2.15, 6.4, 8.5, 10.3], lids);
  const look = track(t, [[0, 0.5], [HIT, 0.5], [1.1, 0.9, 'out'], [2.2, 0.9], [2.55, 1, 'io'], [4.05, 1], [4.4, 0.3, 'io'], [5.3, 0.3], [5.45, 1, 'out'], [6.9, 1], [7.3, 0, 'io']]);
  const flipL = track(t, [[4.05, 0], [4.35, 26, 'io'], [6.9, 26], [7.3, 12, 'io']]);
  const rot = track(t, [[4.05, 0], [4.35, 4, 'io'], [6.9, 4], [7.3, 2, 'io']]);
  return { x: muX(t), y, rot, sway, pose: 'stand', squash: sq, lids, look, flipL, flipR: Math.max(swing, flipL), mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(4.05 + (t - 11)), { mouth: 0 });   // 重播 4.05–4.75 的縮起身體
  const m = muWorld(4.75);                                                         // 站定
  m.mouth = mouthFrom('c02', t); m.look = t < 13 ? 1 : 0;
  m.lids = blink(t, [12.3], t < 13 ? 0.45 : track(t, [[13, 0.3], [14.2, 0.3], [14.35, 1, 'in'], [14.5, 0.3, 'out']]));
  m.squash = 0.08 + Math.sin(t * 2.2) * 0.01;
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
const TAIL_B = simTail(muDisplay, 11.75, 15, TAIL_A.at(4.75));
function muTail(t) { return t < 11 ? TAIL_A.at(t)[0] : t < 11.75 ? TAIL_A.at(4.05 + t - 11)[0] : TAIL_B.at(t)[0]; }

// 汗滴：認錯時頭邊冒一滴
function sweat(t, m) {
  if (t < 4.2 || t > 7.0) return '';
  const k = clamp((t - 4.2) / 0.25), o = k * clamp((7.0 - t) / 0.3), slide = clamp((t - 4.45) / 2.4) * 18;
  const x = m.x + 125, y = m.y - 235 + slide;
  return `<g opacity="${o.toFixed(2)}" transform="translate(${x},${y}) scale(${(0.6 + 0.4 * E.back(k)).toFixed(2)})"><path d="M0,-22 C8,-8 14,2 14,10 A14,14 0 0 1 -14,10 C-14,2 -8,-8 0,-22 Z" fill="#cfe8f5" stroke="${INK}" stroke-width="3"/><path d="M-5,6 q0,6 5,8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
}

// ---------------- 朋友（綠圍巾，坐在沙發中間）----------------
function friendWorld(t) {
  let lids = track(t, [[0, 0.3], [DOWN, 0.3], [1.32, 0, 'out'], [3.0, 0], [3.1, 0, 'io']]);
  lids = blink(t, [2.6, 4.9, 6.35, 6.55, 9.6], lids);
  const look = track(t, [[0, 0.2], [DOWN, 0.2], [1.32, -1, 'out']]);
  const sq = track(t, [[DOWN, 0], [1.3, -0.06, 'out'], [1.6, 0, 'io'], [3.15, 0], [3.25, -0.04, 'out'], [3.6, 0, 'io']]) + Math.sin(t * 2.1 + 1) * 0.012;
  const reach = track(t, [[3.1, 0], [3.3, 55, 'out'], [3.9, 55], [4.3, 8, 'io']]);   // 「My tea!」時翅膀伸向杯子
  return { x: 470, y: 1048, pose: 'sit', sink: 1, rot: -4, lids, look, squash: sq, flipL: reach, flipR: 0, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(4.05 + (t - 11)), { mouth: 0 });
  const f = friendWorld(4.75); f.lids = blink(t, [12.7, 14.0], 0); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], tw = t >= 11 ? 4.75 : t;   // 重播段之後杯子、茶維持倒下的樣子
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const fg = tableOnly() + spill(tw) + mug(tw) + (t < 11 ? drops(t) : '');
  return frame2({ roomOpts: { time: [15, 20], note: null }, behind: greenPenguin(f), front: penguin(m) + sweat(t, m), fg,
    frontOpts: { throwOn: false }, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.1, en: 'My tea!', text: '我的茶！' },
  { a: 5.45, b: 6.95, en: 'My bad!', text: '我的錯！' },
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
const MYBAD = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}">My <tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">bad</tspan>.</text>`;
const WORDCARD = { x: 560, y: 380, tilt: -2 };   // D 鏡字卡：小幕右上方，右緣不超過 870
function overlays(t) {
  let s = '';
  // D：單字卡（同一張卡，原位置換內容）：英文＋真人發音 → 中文意思；諧音放在下方諧音條
  if (t >= 7 && t < 11) {
    let inner, h;
    if (t < 9.0) {
      inner = `${MYBAD(104, 36)}`; h = 240;
    } else {
      const k = fadeIn(t, 9.0, 0.18);
      const note = fadeIn(t, 9.6);
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${MYBAD(100, -40)}<text y="46" font-size="58" fill="${INK}">＝ 我的錯。</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">輕鬆的道歉，用在小失誤</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${MYBAD(104, -4)}<text y="84" font-size="58" fill="${INK}">我的錯。</text>`, { w: 620, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'My bad <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">賣爸的</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">賣了爸爸的東西＝我的錯</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['step', 0.12], ['step', 0.57], ['flail', 0.78], ['clink', HIT], ['mugthunk', DOWN], ['splat', DOWN + 0.02], ['spillpour', 1.25]];
  for (let i = 0; i < 6; i++) ev.push(['drip', 1.6 + i * 0.22 + 0.2]);
  ev.push(['rustle', 4.08, 0.4], ['sweat', 4.25],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['rustle', 11.03, 0.4], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0]);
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
