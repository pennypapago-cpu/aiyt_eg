// 英文日常 EP12《雪人堆好了，該說 So cute!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP11 後面，第一次走到戶外（scene.js 新增的 frameSnow）。雪人快堆好了，朋友把紅毛帽戴到雪人頭上說 Ta-da!，
// 小幕眼睛冒星星說 So cute!；揭曉時小幕抱住雪人
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep12_socute.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep12_socute.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep12_socute.js events                     只寫出音效事件 events.json
const fs = require('fs'), path = require('path');
const { frameSnow, penguin, W, H, C, INK, SW } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 15, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const GREEN = '#5f9e62', GREEN_DARK = '#3f7643';

// ---------------- 鏡頭表（切點與前幾集相同）----------------
const CUTS = [0, 26, 90, 210, 330, 390, 450];
const SHOT = ['A', 'B', 'C', 'D', 'C', 'D'];
function shotOf(fi) { for (let i = 0; i < 6; i++) if (fi < CUTS[i + 1]) return i; return 5; }
const CAM = {
  A: t => ({ cx: track(t, [[0, 562], [0.867, 566]]), cy: 1112, z: track(t, [[0, 3.4], [0.867, 3.55]]) }),   // 紅蘿蔔鼻子插上去
  B: t => ({ cx: track(t, [[0.867, 500], [3, 512]]), cy: 1112, z: 1.6 }),           // 幫雪人戴帽子
  C: () => ({ cx: 545, cy: 1104, z: 1.42 }),                                          // 三個一起（朋友、雪人、小幕）
  D: t => ({ cx: t < 13 ? 790 : track(t, [[13, 790], [13.5, 690, 'io']]), cy: 1166, z: track(t, [[7, 2.6], [11, 2.66]]) }),   // 小幕中近景；揭曉時往雪人那邊帶
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 4.95, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const ENV = Object.assign({}, read('vo_mu_env.json'), read('vo_friend_env.json'));
const mouthFrom = (key, t) => { const e = ENV[key]; if (!e) return 0; const i = Math.floor((t - VO[key]) * FPS); return i >= 0 && i < e.length ? e[i] : 0; };
const blink = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.1) lids = Math.max(lids, 1 - d / 0.1); } return lids; };

// ---------------- 共用：局部座標轉世界座標（星星眼、帽子位置）----------------
function toWorld(o, lx, ly) {
  const s = o.s || 0.62, r = ((o.rot || 0) + (o.sway || 0)) * Math.PI / 180, sx = s * (1 + (o.squash || 0) * 0.6), sy = s * (1 - (o.squash || 0));
  const px = lx * sx, py = ly * sy;
  return { x: o.x + px * Math.cos(r) - py * Math.sin(r), y: o.y + px * Math.sin(r) + py * Math.cos(r) };
}

// ---------------- 雪人 ----------------
const SM = { x: 540, y: 1400 }, SM_HEAD = { x: 540, y: 1080 }, SM_TOP = 1036;
const NOSE = 0.42;   // 紅蘿蔔鼻子插上去
function snowman(t) {
  let s = `<ellipse cx="${SM.x}" cy="${SM.y + 4}" rx="110" ry="16" fill="#c9d8e6" opacity=".8"/>`;
  const ball = (cy, r) => `<circle cx="${SM.x}" cy="${cy}" r="${r}" fill="#fdfeff" stroke="${INK}" stroke-width="${SW}"/><path d="M${SM.x - r * 0.55},${cy + r * 0.55} q${r * 0.55},${r * 0.25} ${r * 1.1},0" stroke="#c9d8e6" stroke-width="6" fill="none"/>`;
  s += ball(1320, 80) + ball(1182, 58);
  // 樹枝手
  s += `<path d="M${SM.x - 50},1170 L${SM.x - 120},1130 M${SM.x - 98},1143 L${SM.x - 112},1112 M${SM.x + 50},1170 L${SM.x + 122},1124 M${SM.x + 100},1137 L${SM.x + 118},1108" stroke="${'#7a5235'}" stroke-width="7" stroke-linecap="round"/>`;
  s += `<circle cx="${SM.x}" cy="1166" r="6" fill="${INK}"/><circle cx="${SM.x}" cy="1196" r="6" fill="${INK}"/>`;
  s += ball(SM_HEAD.y, 44);
  s += `<circle cx="${SM.x - 15}" cy="1070" r="5.5" fill="${INK}"/><circle cx="${SM.x + 15}" cy="1070" r="5.5" fill="${INK}"/>`;
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.25 + i * 0.125); s += `<circle cx="${(SM.x + Math.cos(a) * 22).toFixed(1)}" cy="${(1086 + Math.sin(a) * 12).toFixed(1)}" r="3" fill="${INK}"/>`; }
  // 紅蘿蔔：從左邊被翅膀推進來
  const dx = track(t, [[0, -150], [NOSE, 0, 'out']]);
  s += `<g transform="translate(${(SM.x + 4 + dx).toFixed(1)},1080)"><path d="M0,-6 L34,1 L0,7 Z" fill="#f08a2c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M10,-4 l2,8 M20,-2 l2,6" stroke="#c96a18" stroke-width="2.5"/></g>`;
  const fx = track(t, [[0, -150], [NOSE, 0, 'out'], [0.6, 0], [0.95, -260, 'in']]);
  if (t < 1.0) s += `<g transform="translate(${(SM.x + 2 + fx).toFixed(1)},1082) rotate(38) scale(0.5)"><ellipse cx="0" cy="45" rx="30" ry="80" fill="${C.peng}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  return s;
}
// 紅毛帽（EP11 朋友戴的那頂）：1.25–1.85 從朋友頭上移到雪人頭上
const HAT_A = 1.25, HAT_B = 1.85;
function hatSVG(x, y, k, rot = 0) {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})">
    <path d="M-118,40 C-118,-60 -60,-118 0,-118 C60,-118 118,-60 118,40 Z" fill="#c8473c" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M-60,-90 L-60,30 M-20,-112 L-20,30 M20,-112 L20,30 M60,-90 L60,30" stroke="#a9362d" stroke-width="6"/>
    <rect x="-128" y="18" width="256" height="48" rx="20" fill="#f3e6d2" stroke="${INK}" stroke-width="${SW}"/>
    <circle cx="0" cy="-128" r="30" fill="#fffaf0" stroke="${INK}" stroke-width="${SW}"/></g>`;
}
function hat(f, t) {
  const top = toWorld(f, 0, -415);
  const k = E.io(clamp((t - HAT_A) / (HAT_B - HAT_A)));
  const x = top.x + (SM.x - top.x) * k, y = top.y + (SM_TOP - top.y) * k - Math.sin(Math.PI * k) * 90;
  return hatSVG(x, y, 0.62 + (0.4 - 0.62) * k, (f.rot || 0) * (1 - k) + Math.sin(Math.PI * k) * 14);
}

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 780, y: 1400 };
const STAR = 4.75, REP = 4.65;   // 星星眼；重播 4.65–5.4
function muWorld(t) {
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[STAR - 0.1, 0], [STAR + 0.02, 0.07, 'out'], [STAR + 0.2, -0.06, 'out'], [STAR + 0.5, 0, 'io']]);
  const wig = t > STAR + 0.2 && t < 6.5 ? Math.sin((t - STAR - 0.2) * 2 * Math.PI * 2.6) * 5 * Math.min(1, (6.5 - t) / 0.4) : 0;
  const fl = 8 + 46 * track(t, [[STAR, 0], [STAR + 0.15, 1, 'out'], [6.3, 1], [6.7, 0, 'io']]);
  let lids = track(t, [[0, 0], [7, 0]]);
  lids = blink(t, [1.6, 2.7, 3.8, 8.6, 10.2], lids);
  const look = track(t, [[0, -0.8], [3.0, -0.8], [3.15, -1, 'io'], [STAR - 0.1, -1], [STAR + 0.05, 0, 'io'], [6.6, 0], [6.9, -0.6, 'io'], [7.3, 0, 'io']]);
  return { x: MU.x, y: MU.y, rot: wig, pose: 'stand', squash: sq, lids, look, flipL: fl, flipR: fl, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播星星眼
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.lids = blink(t, [12.3, 14.4], 0);
  if (t >= 13.6) {   // 揭曉：走過去抱住雪人
    const k = track(t, [[13.6, 0], [14.1, 1, 'io']]);
    m.x = MU.x + (SM.x + 120 - MU.x) * k; m.y = MU.y - Math.abs(Math.sin((t - 13.6) / 0.5 * Math.PI * 2)) * 12 * (1 - k);
    m.rot = -9 * k; m.flipL = 8 + 70 * k; m.look = -0.6 * k; m.lids = track(t, [[14.0, 0], [14.2, 0.7, 'io']]);
  }
  return m;
}
// 星星眼＋愛心（跟著小幕的臉）
const STAR_PATH = (r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1); } return p + 'Z'; };
function starEyes(t, m) {
  if (t < STAR || t > 6.6) return '';
  const k = E.back(clamp((t - STAR) / 0.2)) * clamp((6.6 - t) / 0.2), spin = (t - STAR) * 60;
  let s = '';
  for (const ex of [-56, 56]) { const p = toWorld(m, ex, -276); s += `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${spin.toFixed(1)}) scale(${(k * 0.62).toFixed(3)})"><path d="${STAR_PATH(34)}" fill="#ffd84a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`; }
  return s;
}
function hearts(t, m) {
  let s = '';
  for (let i = 0; i < 3; i++) {
    const a = STAR + 0.15 + i * 0.35, u = (t - a) / 1.3;
    if (u < 0 || u > 1) continue;
    const top = toWorld(m, 0, -415), x = top.x + (i - 1) * 70 + Math.sin(u * 6 + i) * 12, y = top.y - 20 - u * 150, o = Math.min(1, u * 5) * (1 - u);
    s += `<path transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(0.8 + 0.3 * u).toFixed(2)})" d="M0,10 C-26,-8 -18,-28 0,-16 C18,-28 26,-8 0,10 Z" fill="#f07a8a" stroke="${INK}" stroke-width="4" opacity="${o.toFixed(2)}"/>`;
  }
  return s;
}
function counterStuff() { return ''; }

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

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 300, y: 1400 };
function friendWorld(t) {
  let lids = track(t, [[0, 0], [7, 0]]);
  lids = blink(t, [0.9, 2.6, 4.3, 9.6], lids);
  const look = track(t, [[0, 0.8], [2.6, 0.8], [2.8, 1, 'io']]);
  // 1.1 舉翅膀摘帽子、1.85 放到雪人頭上，2.0–2.45 跳回來
  const lift = track(t, [[1.05, 0], [1.25, 1, 'out'], [1.85, 1], [2.1, 0, 'io']]);
  const x = track(t, [[0, 410], [2.0, 410], [2.45, FR.x, 'io']]);
  const hop = t > 2.0 && t < 2.45 ? Math.sin((t - 2.0) / 0.45 * Math.PI) * 26 : 0;
  // 3.05 Ta-da! 張開雙翅
  const tada = track(t, [[3.0, 0], [3.15, 1, 'out'], [4.4, 1], [4.75, 0, 'io']]);
  const rot = Math.sin(t * 1.3) + 6 * lift + track(t, [[3.0, 0], [3.15, -4, 'out'], [4.4, -4], [4.75, 0, 'io']]);
  const sq = Math.sin(t * 2.1 + 1) * 0.012 + track(t, [[2.4, 0], [2.48, 0.06, 'out'], [2.7, 0, 'io'], [3.0, 0], [3.12, -0.05, 'out'], [3.4, 0, 'io']]);
  const fl = 8 + 150 * Math.max(lift, tada);
  return { x, y: FR.y - hop, rot, pose: 'stand', lids, look, squash: sq, flipL: 8 + 120 * tada, flipR: fl, mouth: mouthFrom('cf1', t), tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  const f = friendWorld(7.0); f.lids = blink(t, [12.7], 0); if (t >= 14.0) f.lids = track(t, [[14.0, 0], [14.2, 1, 'io']]); return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tr = t >= 11 && t < 11.75 ? REP + t - 11 : t >= 11.75 ? 99 : t;   // 重播時星星眼和愛心跟著重來
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="${(105 - (MU.y - o.y) * 0.6).toFixed(1)}" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  return frameSnow({ t, mid: snowman(t) + hatAt(f, t) + shadow(f) + shadow(m) + greenPenguin(f) + (t < HAT_B ? hat(f, t) : '') + penguin(m) + starEyes(tr, m) + hearts(tr, m), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}
// 帽子：戴到雪人頭上之後就留在雪人頭上（要畫在雪人上面）
function hatAt(f, t) { return t >= HAT_B ? hatSVG(SM.x, SM_TOP, 0.4, 0) : ''; }

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.3, en: 'Ta-da!', text: '鏘鏘！' },
  { a: 4.9, b: 6.4, en: 'So cute!', text: '好可愛！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">So cute</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 好可愛！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">so＝好、很；cute＝可愛</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">好可愛！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'So cute <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">搜Q</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">搜到一個超Q的雪人！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['whoosh', 0.05], ['tap', NOSE],
    ['rustle', 1.08, 0.3], ['whoosh', HAT_A + 0.1], ['flop', HAT_B], ['step', 2.05], ['land', 2.45],
    ['rustle', 3.0, 0.3], ['endchime', 3.15],
    ['ding', STAR + 0.02], ['rustle', STAR + 0.2, 0.4],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['ding', 11 + STAR - REP + 0.02], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['step', 13.7], ['step', 13.95], ['poof', 14.1]];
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
