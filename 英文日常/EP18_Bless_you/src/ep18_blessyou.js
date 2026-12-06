// 英文日常 EP18《打噴嚏了，要說 Bless you!》15 秒直式 Shorts（1080×1920，30fps）
// 接在 EP17 後面，小幕頭上還頂著雪帽子，冷到鼻子癢，「哈啾！」雪帽子飛到朋友頭上；
// 朋友頂著雪帽子還是溫柔地說 Bless you!。揭曉換朋友打噴嚏，雪帽子飛回來，小幕回一句 Bless you!
//
// 用法：
//   node ep18_blessyou.js clean   <outdir> [frames]  畫面層（無字幕、無字卡）JPG
//   node ep18_blessyou.js overlay <outdir> [frames]  字幕與字卡層（透明 PNG）
//   node ep18_blessyou.js events                     只寫出音效事件 events.json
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
  A: t => ({ cx: 570, cy: track(t, [[0, 1196], [0.867, 1200]]), z: track(t, [[0, 3.5], [0.867, 3.65]]) }),   // 雪帽子融化、水滴到嘴上
  B: t => ({ cx: 430, cy: track(t, [[0.867, 1080], [3, 1100]]), z: track(t, [[0.867, 1.3], [3, 1.38]]) }),   // 雪地全景
  C: () => ({ cx: 420, cy: 1110, z: 1.42 }),                                          // 雙人
  D: t => t < 13 ? ({ cx: 300, cy: 1166, z: track(t, [[7, 2.6], [11, 2.66]]) })        // 朋友戴著雪帽子
    : ({ cx: track(t, [[13, 300], [13.4, 420, 'io']]), cy: track(t, [[13, 1166], [13.4, 1150, 'io']]), z: track(t, [[13, 2.66], [13.4, 1.85, 'io']]) }),   // 揭曉：拉遠看兩隻
};

// ---------------- 配音時間表 ----------------
const VO = { c01: 3.1, cf1: 4.5, n01: 7.42, r01: 9.15, cf2: 13.02, c02: 13.6 };   // r01＝cf1 重播；cf2：朋友打噴嚏；c02：小幕回一句 Bless you!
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

// ---------------- 時間：11–13 秒重播 2.95–4.75 秒（打噴嚏、雪帽子飛過去、朋友開口）----------------
const REP = 2.95;
const story = t => t < 11 ? t : t < 13 ? REP + (t - 11) * 0.9 : t;

// ---------------- 大樹（EP17 那棵，積雪已經掉光）＋雪堆 ----------------
const TRUNK = { x: 320, y: 1330 }, PIVOT = { x: 340, y: 930 };
const clump = (x, y, rx, ry, rot = 0) => `<path transform="rotate(${rot.toFixed(1)},${x.toFixed(1)},${y.toFixed(1)})" d="M${x - rx},${y} Q${x - rx},${y - ry * 1.1} ${x - rx * 0.3},${y - ry} Q${x},${y - ry * 1.5} ${x + rx * 0.4},${y - ry * 0.95} Q${x + rx},${y - ry} ${x + rx},${y} Q${x},${y + ry * 0.45} ${x - rx},${y} Z" fill="#fdfeff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
function tree(t) {
  const a = Math.sin(t * 2.3) * 0.35;
  let s = `<ellipse cx="${TRUNK.x}" cy="${TRUNK.y + 6}" rx="80" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  s += `<path d="M${TRUNK.x - 34},${TRUNK.y} Q${TRUNK.x - 22},1080 ${TRUNK.x - 14},820 L${TRUNK.x - 40},700 L${TRUNK.x - 20},694 L${TRUNK.x + 4},790 L${TRUNK.x + 30},680 L${TRUNK.x + 50},690 L${TRUNK.x + 18},840 Q${TRUNK.x + 22},1080 ${TRUNK.x + 34},${TRUNK.y} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M${TRUNK.x - 6},1250 q8,-40 0,-80 M${TRUNK.x + 10},1100 q-6,-30 2,-60" stroke="#6b452b" stroke-width="5" fill="none"/>`;
  s += clump(TRUNK.x - 30, 698, 24, 12) + clump(TRUNK.x + 40, 686, 24, 12);
  s += `<g transform="rotate(${a.toFixed(2)},${PIVOT.x},${PIVOT.y})">`;
  s += `<path d="M${PIVOT.x - 10},${PIVOT.y - 30} Q560,876 800,872 L804,896 Q560,920 ${PIVOT.x + 4},${PIVOT.y + 30} Z" fill="#8a5d3b" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="M610,898 L650,850 M700,890 L730,850" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M610,898 L650,850 M700,890 L730,850" stroke="#8a5d3b" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M370,${PIVOT.y - 30} Q500,884 620,892" stroke="#fdfeff" stroke-width="15" fill="none" stroke-linecap="round"/></g>`;
  const P = { x: 800, y: 1398 };   // EP17 砸下來的雪堆
  return s + `<ellipse cx="${P.x}" cy="${P.y + 4}" rx="110" ry="16" fill="#c9d8e6" opacity=".8"/>` + clump(P.x, P.y, 106, 44);
}

// ---------------- 走路／小工具 ----------------
const ease = (t, a, b) => E.io(clamp((t - a) / (b - a)));

// ---------------- 小幕（黃圍巾，亂綁的結）----------------
const MU = { x: 570, y: 1400 }, SNEEZE = 3.12;
function muWorld(t) {
  const shiv = track(t, [[0.7, 0], [1.0, 1], [3.0, 1], [3.2, 0]]);
  const prep = track(t, [[2.0, 0], [2.4, 0.5, 'out'], [2.55, 0.35], [2.85, 1, 'out'], [SNEEZE, 1]]);   // 啊……啊……往後仰
  const sn = t >= SNEEZE ? track(t, [[SNEEZE, 1], [SNEEZE + 0.08, 1], [3.75, 0, 'io']]) : 0;   // 哈啾！往前一甩
  const after = track(t, [[3.6, 0], [3.9, 1, 'io'], [6.6, 1], [7.2, 0.4, 'io']]);   // 不好意思，翅膀摀嘴
  const rot = Math.sin(t * 2 * Math.PI * 8) * 1.4 * shiv + 10 * prep * (t < SNEEZE ? 1 : 0) - 16 * sn;
  let lids = t < SNEEZE ? 0.15 + 0.5 * prep : sn > 0.2 ? 1 : 0.35 * after;
  lids = blink(t, [1.2, 5.6, 8.3, 10.1], lids);
  const mouth = t < SNEEZE ? 0.45 * prep * (0.7 + 0.3 * Math.sin(t * 30)) : mouthFrom('c01', t);
  return { x: MU.x, y: MU.y, rot, pose: 'stand', squash: Math.sin(t * 2.0) * 0.01 + 0.05 * sn, lids, look: -1, flipL: 8 + 95 * after, flipR: 8 + 30 * prep * (t < SNEEZE ? 1 : 0), mouth, scarf: 'messy' };
}
function muDisplay(t) {
  if (t < 13) return muWorld(story(t));
  const m = muWorld(9.5);
  const offer = track(t, [[13.45, 0], [13.6, 1, 'out']]);   // 伸翅：Bless you!
  m.flipL = 8 + 70 * offer; m.mouth = mouthFrom('c02', t);
  m.lids = t < HAT_BACK ? 0 : t < HAT_BACK + 0.3 ? 1 : 0.4;   // 帽子又飛回來；最後一臉得意
  if (t >= HAT_BACK) m.squash = 0.08 * (1 - E.out(clamp((t - HAT_BACK) / 0.3)));
  return m;
}
function sneezeBurst(t, m, dir = -1) {   // 噴嚏：嘴前面噴出幾條線＋小水珠
  const u = (t - (dir < 0 ? SNEEZE : FR_SNEEZE)) / 0.45;
  if (u < 0 || u > 1) return '';
  const b = toWorld(m, dir * 175, -255);
  let s = `<g opacity="${(1 - u).toFixed(2)}">`;
  for (let i = 0; i < 5; i++) {
    const ang = (dir < 0 ? Math.PI : 0) + (i - 2) * 0.32, r0 = 6 + 60 * E.out(u), r1 = r0 + 40;
    s += `<path d="M${(b.x + Math.cos(ang) * r0).toFixed(1)},${(b.y + Math.sin(ang) * r0).toFixed(1)} L${(b.x + Math.cos(ang) * r1).toFixed(1)},${(b.y + Math.sin(ang) * r1).toFixed(1)}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    s += `<circle cx="${(b.x + Math.cos(ang + 0.16) * (r0 + 50)).toFixed(1)}" cy="${(b.y + Math.sin(ang + 0.16) * (r0 + 50) + u * 20).toFixed(1)}" r="5" fill="#bfe0f5" stroke="${INK}" stroke-width="2"/>`;
  }
  return s + '</g>';
}
function drip(t, m) {   // A：雪帽子融化，水滴滴到嘴上
  let s = '';
  for (const t0 of [0.2, 1.7]) {
    const u = (t - t0) / 0.45; if (u < 0 || u > 1.2) continue;
    const a = toWorld(m, 18, -372), b = toWorld(m, 10, -262);
    if (u <= 1) { const y = a.y + (b.y - a.y) * u * u; s += `<path transform="translate(${a.x.toFixed(1)},${y.toFixed(1)}) scale(.8)" d="M0,-14 Q10,2 0,10 Q-10,2 0,-14 Z" fill="#8ec5ea" stroke="${INK}" stroke-width="3"/>`; }
    else { const k = (u - 1) / 0.2; for (const d of [-1, 1]) s += `<circle cx="${(b.x + d * 14 * k).toFixed(1)}" cy="${(b.y - 6 * k).toFixed(1)}" r="4" fill="#8ec5ea" opacity="${(1 - k).toFixed(2)}"/>`; }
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

// ---------------- 朋友（綠圍巾）----------------
const FR = { x: 270, y: 1400 }, HAT_LAND = 3.58, FR_SNEEZE = 13.05, HAT_BACK = 13.42;
function friendWorld(t, voice = true) {
  const hit = t >= HAT_LAND ? 1 - E.out(clamp((t - HAT_LAND) / 0.35)) : 0;
  const kind = track(t, [[4.35, 0], [4.55, 1, 'out'], [6.2, 1], [6.8, 0.5, 'io']]);   // 溫柔地伸翅說 Bless you!
  let lids = t >= HAT_LAND && t < HAT_LAND + 0.3 ? 1 : 0.3 * kind;
  lids = blink(t, [1.6, 2.7, 5.9, 8.0, 9.9], lids);
  const look = t < 1.3 ? track(t, [[0, 0], [1.3, 0]]) : 1;
  return { x: FR.x, y: FR.y, rot: Math.sin(t * 1.3) * 0.8 + 4 * kind, pose: 'stand', lids, look, squash: Math.sin(t * 2.1 + 1) * 0.012 + 0.09 * hit, flipL: 8, flipR: 8 + 60 * kind, mouth: voice ? mouthFrom('cf1', t) : 0, tail: Math.sin(t * 2.4) * 2 };
}
function friendDisplay(t) {
  if (t < 13) return friendWorld(story(t), t < 11);
  const f = friendWorld(9.5);
  const pre = track(t, [[13.0, 0.6], [FR_SNEEZE, 1]]), sn = t >= FR_SNEEZE ? track(t, [[FR_SNEEZE, 1], [FR_SNEEZE + 0.08, 1], [13.7, 0, 'io']]) : 0;
  f.rot = t < FR_SNEEZE ? -8 * pre : 15 * sn; f.lids = t < FR_SNEEZE ? 0.6 : sn > 0.2 ? 1 : blink(t, [14.4], 0.2);
  f.mouth = mouthFrom('cf2', t); f.flipR = 8; f.squash = 0.04 * sn;
  return f;
}
function greenPenguin(o) { return penguin(o).split(C.scarf).join(GREEN).split(C.scarfDark).join(GREEN_DARK); }

// ---------------- 雪帽子：小幕頭上 → 打噴嚏飛到朋友頭上 → 揭曉又飛回來 ----------------
function snowHat(t, ts, m, f) {
  const topM = toWorld(m, 0, -400), topF = toWorld(f, 0, -400);
  const arc = (a, b, k, h) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * h });
  const melt = clamp(ts / 3);
  if (t < 13) {
    if (ts < SNEEZE) return clump(topM.x, topM.y + 6, 44 - 4 * melt, 24 - 3 * melt, m.rot);
    if (ts < HAT_LAND) { const k = (ts - SNEEZE) / (HAT_LAND - SNEEZE), p = arc(topM, topF, k, 150); return clump(p.x, p.y, 40, 21, -k * 300); }
    return clump(topF.x, topF.y + 6, 40, 21, f.rot);
  }
  if (t < FR_SNEEZE) return clump(topF.x, topF.y + 6, 40, 21, f.rot);
  if (t < HAT_BACK) { const k = (t - FR_SNEEZE) / (HAT_BACK - FR_SNEEZE), p = arc(topF, topM, k, 130); return clump(p.x, p.y, 40, 21, k * 300); }
  return clump(topM.x, topM.y + 6, 40, 21, m.rot);
}

const TAIL_A = simTail(muWorld, 0, 11);
const TAIL_B = simTail(muDisplay, 13, 15, TAIL_A.at(9.5));
function muTail(t) { return t < 13 ? TAIL_A.at(story(t))[0] : TAIL_B.at(t)[0]; }

// ---------------- 合成一格畫面（無字）----------------
function sceneAt(fi) {
  const t = fi / FPS, shot = SHOT[shotOf(fi)], ts = story(t);
  const m = Object.assign({ s: 0.62 }, muDisplay(t)); m.tail = muTail(t);
  const f = Object.assign({ s: 0.62 }, friendDisplay(t));
  const shadow = o => `<ellipse cx="${o.x.toFixed(1)}" cy="${MU.y + 4}" rx="105" ry="14" fill="#c9d8e6" opacity=".8"/>`;
  const fx = t < 13 ? sneezeBurst(ts, m, -1) : sneezeBurst(t, f, 1);
  const mid = tree(t) + shadow(f) + shadow(m) + greenPenguin(f) + penguin(m) + snowHat(t, ts, m, f) + (t < 3 ? drip(t, m) : '') + fx;
  return frameSnow({ t, mid, cam: CAM[shot](t), seed: 7 + (Math.floor(fi / 4) % 3) * 5 });
}

// ---------------- 字幕與字卡（獨立透明層）----------------
const SUBS = [
  { a: 3.08, b: 4.0, en: 'Achoo!', text: '哈啾！' },
  { a: 4.47, b: 6.0, en: 'Bless you!', text: '保重！' },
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
const NOW = (size, y) => `<text y="${y}" font-size="${size}" font-weight="bold" fill="${INK}"><tspan fill="${C.scarf}" stroke="${INK}" stroke-width="7" paint-order="stroke">Bless you</tspan>!</text>`;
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
      inner = `<g opacity="${k.toFixed(2)}" transform="scale(${(0.9 + 0.1 * E.back(k)).toFixed(3)})">${NOW(92, -40)}<text y="46" font-size="58" fill="${INK}">＝ 保重！</text></g>` +
        (note > 0 ? `<text y="${112 + (1 - note) * 10}" font-size="38" fill="#5a4a3e" opacity="${note.toFixed(2)}">打噴嚏時說，對方回 Thanks!</text>` : '');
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
  if (t >= 13) s += card(t, 13, DUR + 1, `${NOW(96, -6)}<text y="84" font-size="58" fill="${INK}">保重！</text>`, { w: 680, h: 300, ...WORDCARD });
  // 諧音條：7 秒出現、留到結束；11–13 秒提問時藏英文，只留諧音和聯想
  if (t >= 7) {
    const k = fadeIn(t, 7.0, 0.25), quiz = t >= 11 && t < 13;
    s += `<g opacity="${k.toFixed(2)}" font-family="${FONT}" text-anchor="middle" transform="translate(540,${(1450 + (1 - k) * 16).toFixed(1)})">
      <rect x="-360" y="-62" width="720" height="140" rx="36" fill="#fbf3e2" opacity=".93" stroke="${INK}" stroke-width="5"/>
      <text y="-2" font-size="50" font-weight="bold" fill="${INK}">${quiz ? '' : 'Bless you <tspan fill="#8a7a6c" font-weight="normal">≈</tspan> '}<tspan fill="#b07800">不累休</tspan></text>
      <text y="52" font-size="38" fill="#5a4a3e">哈啾！不累不累，休息一下就好！</text></g>`;
  }
  return s;
}
function overlaySVG(fi) {
  const t = fi / FPS;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${subtitle(t)}${overlays(t)}</svg>`;
}

// ---------------- 音效事件 ----------------
function events() {
  const r = x => +(11 + (x - REP) / 0.9).toFixed(2);   // 重播時間換算
  const ev = [['rustle', 0.9, 0.5], ['rustle', 2.2, 0.4],
    ['whoosh', SNEEZE + 0.03], ['splat', HAT_LAND], ['rustle', 3.7, 0.3], ['rustle', 4.4, 0.3],
    ['cardpop', 7.0], ['subpop', 7.15], ['cardpop', 9.0], ['subpop', 9.6],
    ['cardpop', 11.0], ['tick', 11.0], ['tick', 11.5], ['tick', 12.0], ['tick', 12.5],
    ['whoosh', r(SNEEZE + 0.03)], ['splat', r(HAT_LAND)],
    ['reveal', 13.0], ['whoosh', FR_SNEEZE + 0.03], ['splat', HAT_BACK], ['rustle', 13.5, 0.3], ['endchime', 14.3]];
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
