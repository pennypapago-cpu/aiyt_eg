// 英文日常 EP13《打雪仗打中了，該說 Gotcha!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP12 後面，同一片雪地（frameSnow）。朋友躲在雪人後面的雪牆探頭找人，小幕捏好雪球丟過去，
// 啪一聲打中朋友的頭，小幕說 Gotcha!；揭曉時朋友把頭上的雪甩掉
// 結構同前幾集：A 特寫 → B 全身 → C 雙人中景 → D 中近景教單字 → C 重播提問 → D 揭曉
//
// 用法：
//   node ep13_gotcha.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep13_gotcha.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep13_gotcha.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: track(t, [[0, 246], [0.867, 248]]), cy: 1290, z: track(t, [[0, 4.0], [0.867, 4.2]]) }),   // 捏雪球
  B: t => ({ cx: track(t, [[0.867, 600], [3, 610]]), cy: 1150, z: 2.0 }),            // 朋友在雪牆後探頭
  C: () => ({ cx: 462, cy: 1104, z: 1.42 }),                                          // 丟雪球
  D: t => ({ cx: t < 13 ? 250 : track(t, [[13, 250], [13.5, 440, 'io']]), cy: 1166, z: t < 13 ? track(t, [[7, 2.6], [11, 2.66]]) : track(t, [[13, 2.66], [13.5, 1.9, 'io']]) }),   // 小幕；揭曉時拉遠看到朋友
};

// ---------------- 配音時間表 ----------------
const VO = { cf1: 3.2, c01: 5.15, n01: 7.42, r01: 9.15, c02: 13.4 };   // r01＝c01 重播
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

// ---------------- 雪人（EP12 堆好的，戴紅毛帽）＋雪牆 ----------------
const SM = { x: 560, y: 1400 }, SM_TOP = 1036;
function snowman() {
  let s = `<ellipse cx="${SM.x}" cy="${SM.y + 4}" rx="110" ry="16" fill="#c9d8e6" opacity=".8"/>`;
  const ball = (cy, r) => `<circle cx="${SM.x}" cy="${cy}" r="${r}" fill="#fdfeff" stroke="${INK}" stroke-width="${SW}"/><path d="M${SM.x - r * 0.55},${cy + r * 0.55} q${r * 0.55},${r * 0.25} ${r * 1.1},0" stroke="#c9d8e6" stroke-width="6" fill="none"/>`;
  s += ball(1320, 80) + ball(1182, 58);
  s += `<path d="M${SM.x - 50},1170 L${SM.x - 120},1130 M${SM.x - 98},1143 L${SM.x - 112},1112 M${SM.x + 50},1170 L${SM.x + 122},1124 M${SM.x + 100},1137 L${SM.x + 118},1108" stroke="#7a5235" stroke-width="7" stroke-linecap="round"/>`;
  s += `<circle cx="${SM.x}" cy="1166" r="6" fill="${INK}"/><circle cx="${SM.x}" cy="1196" r="6" fill="${INK}"/>`;
  s += ball(1080, 44);
  s += `<circle cx="${SM.x - 15}" cy="1070" r="5.5" fill="${INK}"/><circle cx="${SM.x + 15}" cy="1070" r="5.5" fill="${INK}"/>`;
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.25 + i * 0.125); s += `<circle cx="${(SM.x + Math.cos(a) * 22).toFixed(1)}" cy="${(1086 + Math.sin(a) * 12).toFixed(1)}" r="3" fill="${INK}"/>`; }
  s += `<g transform="translate(${SM.x + 4},1080)"><path d="M0,-6 L34,1 L0,7 Z" fill="#f08a2c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
  return s + `<g transform="translate(${SM.x},${SM_TOP}) scale(0.4)"><path d="M-118,40 C-118,-60 -60,-118 0,-118 C60,-118 118,-60 118,40 Z" fill="#c8473c" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M-60,-90 L-60,30 M-20,-112 L-20,30 M20,-112 L20,30 M60,-90 L60,30" stroke="#a9362d" stroke-width="6"/>
    <rect x="-128" y="18" width="256" height="48" rx="20" fill="#f3e6d2" stroke="${INK}" stroke-width="${SW}"/><circle cx="0" cy="-128" r="30" fill="#fffaf0" stroke="${INK}" stroke-width="${SW}"/></g>`;
}
function wall() {   // 雪牆：朋友蹲下就整個藏起來（填色往下延伸蓋住蹲下的身體，只在地面以上描邊）
  const top = 'M566,1404 L570,1300 Q578,1268 630,1276 Q690,1260 750,1274 Q820,1266 828,1300 L832,1404';
  let s = `<path d="${top} L836,1640 L562,1640 Z" fill="#fdfeff"/><path d="${top}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  for (const [x, y] of [[640, 1320], [726, 1314], [682, 1366], [758, 1372]]) s += `<path d="M${x - 26},${y} q26,-10 52,0" stroke="#c9d8e6" stroke-width="6" fill="none"/>`;
  return s;
}

// ---------------- 小幕（黃圍巾）----------------
const MU = { x: 240, y: 1400 };
const THROW = 4.5, HIT = 4.95, REP = 4.4;   // 出手、打中；重播 4.4–5.15
function muWorld(t) {
  // 0–4.2 兩翅在胸前拍雪球；4.25 右翅往後拉、4.5 甩出去；5.1 舉翅膀耶
  const pat = t < 4.2 ? 22 + Math.sin(t * 2 * Math.PI * 2.2) * 8 : 8;
  const flipR = t < 4.2 ? pat : track(t, [[4.2, 22], [4.4, 150, 'out'], [THROW, 30, 'in'], [4.85, 50], [5.05, 150, 'out'], [6.3, 150], [6.7, 8, 'io']]);
  const flipL = t < 4.2 ? pat : 8;
  const rot = track(t, [[4.2, 0], [4.4, -6, 'out'], [THROW, 8, 'in'], [4.8, 0, 'io']]);
  const sq = Math.sin(t * 2.0) * 0.01 + track(t, [[5.0, 0], [5.1, -0.05, 'out'], [5.4, 0, 'io']]);
  let lids = track(t, [[0, 0], [5.05, 0], [5.2, 0.38, 'io'], [6.7, 0.38], [6.9, 0, 'io']]);
  lids = blink(t, [1.7, 2.8, 3.8, 8.6, 10.2], lids);
  const look = track(t, [[0, -0.2], [0.9, -0.2], [1.1, 1, 'io'], [6.7, 1], [7.0, 0.3, 'io'], [7.3, 0, 'io']]);
  return { x: MU.x, y: MU.y, rot, pose: 'stand', squash: sq, lids, look, flipL, flipR, mouth: mouthFrom('c01', t) };
}
function muDisplay(t) {
  if (t < 11) return muWorld(t);
  if (t < 11.75) return Object.assign(muWorld(REP + (t - 11)), { mouth: 0 });   // 重播出手→打中
  const m = muWorld(7.3);
  m.mouth = mouthFrom('c02', t);
  m.lids = blink(t, [12.3], 0);
  if (t >= 13.6) { m.lids = 0.4; m.look = 1; m.squash = Math.abs(Math.sin((t - 13.6) * 2 * Math.PI * 2.5)) * -0.05; m.flipL = m.flipR = 40; }   // 偷笑
  return m;
}
// 雪球：0–4.3 在胸前被拍圓（越來越大），4.3–4.5 跟著右翅，4.5–4.95 飛過去
function snowball(t, m, f) {
  if (t > HIT) return '';
  let x, y, r;
  const belly = toWorld(m, 0, -130);
  if (t < 4.25) { x = belly.x + 4; y = belly.y; r = 22 + 6 * clamp(t / 2.5); }
  else if (t < THROW) { const p = finTip(m, 1); x = p.x; y = p.y; r = 26; }
  else { const k = (t - THROW) / (HIT - THROW), p0 = { x: MU.x + 60, y: 1180 }, p1 = toWorld(f, 0, -400); x = p0.x + (p1.x - p0.x) * k; y = p0.y + (p1.y - p0.y) * k - Math.sin(Math.PI * k) * 170; r = 24; }
  const sq = t < 4.25 ? 1 + Math.sin(t * 2 * Math.PI * 2.2) * 0.12 : 1;
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(r * sq).toFixed(1)}" ry="${(r / sq).toFixed(1)}" fill="#fdfeff" stroke="${INK}" stroke-width="4"/>`;
}
// 打中：雪花噴開；之後頭上留一團雪（揭曉時甩掉）
function splat(t, f) {
  let s = '';
  const top = toWorld(f, 0, -400);
  if (t >= HIT && t < HIT + 0.45) {
    const k = (t - HIT) / 0.45;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8), d = 30 + 90 * E.out(k); s += `<circle cx="${(top.x + Math.cos(a) * d).toFixed(1)}" cy="${(top.y + Math.sin(a) * d + 60 * k * k).toFixed(1)}" r="${(7 * (1 - k) + 2).toFixed(1)}" fill="#fdfeff" stroke="${INK}" stroke-width="2.5" opacity="${(1 - k).toFixed(2)}"/>`; }
  }
  const off = t >= 13.75 ? clamp((t - 13.75) / 0.35) : 0;
  if (t >= HIT && off < 1) {
    const dx = off * 120, dy = -off * 60 + off * off * 140;
    s += `<g opacity="${(1 - off).toFixed(2)}" transform="translate(${(top.x + dx).toFixed(1)},${(top.y + 6 + dy).toFixed(1)}) rotate(${((f.rot || 0) + off * 90).toFixed(1)})"><path d="M-46,10 Q-50,-14 -24,-18 Q-14,-38 8,-30 Q30,-38 40,-16 Q58,-6 46,12 Z" fill="#fdfeff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
  }
  return s;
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

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 700, y: 1400 };
function friendWorld(t) {
  // 探頭：0 蹲在雪牆後，1 站起來露出頭
  const peek = track(t, [[0, 0], [1.05, 0], [1.25, 1, 'out'], [1.65, 1], [1.8, 0, 'in'], [2.3, 0], [2.5, 1, 'out']]);
  const hitSq = track(t, [[HIT, 0], [HIT + 0.04, 0.09, 'out'], [HIT + 0.3, 0, 'io']]);
  const shake = t > HIT && t < HIT + 0.5 ? Math.sin((t - HIT) * 2 * Math.PI * 5) * 5 * (1 - (t - HIT) / 0.5) : 0;
  let lids = track(t, [[0, 0], [HIT, 0], [HIT + 0.05, 1], [HIT + 0.55, 1], [HIT + 0.75, 0.45, 'io']]);
  lids = blink(t, [2.0, 3.9], lids);
  const look = track(t, [[0, 0.6], [1.3, 0.6], [1.5, -0.6, 'io'], [2.6, -0.6], [2.75, 1, 'io'], [HIT + 0.6, 1], [HIT + 0.8, -1, 'io']]);
  return { x: FR.x, y: FR.y + 170 * (1 - peek), rot: shake + Math.sin(t * 1.3) * 0.8, pose: 'stand', lids, look, squash: Math.sin(t * 2.1 + 1) * 0.012 + hitSq, flipL: 8, flipR: 8, mouth: mouthFrom('cf1', t), tail: 0 };
}
function friendDisplay(t) {
  if (t < 11) return friendWorld(t);
  if (t < 11.75) return Object.assign(friendWorld(REP + (t - 11)), { mouth: 0 });
  const f = friendWorld(7.0);
  if (t >= 13.6) { const k = t - 13.6; f.rot = k < 0.6 ? Math.sin(k * 2 * Math.PI * 4) * 12 * (1 - k / 0.6) : 0; f.lids = track(t, [[13.6, 1], [14.3, 1], [14.45, 0, 'io']]); }
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)];
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const tr = t >= 11 && t < 11.75 ? REP + t - 11 : t >= 11.75 ? Math.max(7, t) : t;   // 重播時雪球重丟一次
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="105" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  return frameSnow({ t, mid: greenPenguin(f) + splat(tr, f) + wall() + snowman() + shadow(m) + penguin(m) + snowball(tr, m, f), cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.18, b: 4.2, en: 'Where are you?', text: '你在哪裡？' },
  { a: 5.1, b: 6.6, en: 'Gotcha!', text: '抓到你了！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Gotcha</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 抓到你了！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">＝ Got you 連起來念</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">抓到你了！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Gotcha <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">咔嚓</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">咔嚓！被我逮到了！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [['rustle', 0.0, 0.8], ['rustle', 1.0, 0.25], ['rustle', 1.62, 0.2], ['rustle', 2.3, 0.25],
    ['rustle', 3.4, 0.6], ['whoosh', 4.25], ['whoosh', THROW], ['splat', HIT],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['whoosh', 11 + THROW - REP], ['splat', 11 + HIT - REP], ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['reveal', 13.0], ['rustle', 13.6, 0.5], ['poof', 13.8]];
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
