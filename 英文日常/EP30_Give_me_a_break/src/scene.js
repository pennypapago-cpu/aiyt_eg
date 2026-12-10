// 「日常讀一幕」2D 手繪生活漫畫風：場景與小幕（SVG 產生器）
// 固定鏡位的客廳，所有分鏡與動畫共用同一套座標，確保配置一致。

const INK = '#3b2f2a';
const SW = 5; // outline width
const C = {
  wall: '#f2dfc2', wallShade: '#e9d0ad', floor: '#d6a26c', floorLine: '#b98654', paper: '#f1dcbc',
  sofa: '#7d98ad', sofaDark: '#6a8499', cushion: '#e0874a', throwC: '#f4e6cf', throwStripe: '#d0644d',
  lampShade: '#f7d9a2', lampPole: '#4a3d36', windowFrame: '#6b4a33', skyTop: '#3e3f6d', skyBot: '#d99a7c',
  bldg: '#4a4c67', bldgLight: '#ffd37a', curtain: '#f0d6a8', mat: '#a98fc4', matDark: '#8a70a8',
  door: '#6a5348', rug: '#f3e7d2', table: '#a8724a', mug: '#f6efe3', plant: '#7aa35a', plantDark: '#5d8443', pot: '#efe2cc',
  peng: '#4a4b55', cream: '#f8ecd8', beak: '#f2913a', blush: '#f2a89f', scarf: '#E1AD01', scarfDark: '#b88a00',
  bag: '#efe3cc', note: '#ffe27a', shoe: '#f7f3ea',
};

const W = 1080, H = 1920;

// ---------------- penguin ----------------
// pose: 'stand' | 'sit' | 'lie'.  lids: 0 open .. 0.55 half .. 1 closed.  look: pupil shift (-1..1)
// sink: 0..1 extra squash into the sofa.  phone: holds phone.  bag: tote on shoulder.  flip: mirror.
function eye(cx, cy, lids, look) {
  const rx = 12, ry = 15, px = cx + look * 6;
  if (lids >= 0.95) return `<path d="M${cx - 16},${cy} Q${cx},${cy + 12} ${cx + 16},${cy}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  const top = cy - ry, lidY = top + lids * 2 * ry;
  let s = `<ellipse cx="${px}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}"/>`;
  if (lids < 0.3) s += `<circle cx="${px + 4}" cy="${cy - 6}" r="4" fill="#fff"/>`;
  if (lids > 0.05) {
    s += `<rect x="${cx - 22}" y="${top - 6}" width="44" height="${lidY - top + 6}" fill="${C.cream}"/>`;
    s += `<path d="M${cx - 20},${lidY + 1} Q${cx},${lidY - 3} ${cx + 20},${lidY + 1}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return s;
}

function penguin(o) {
  const { x, y, s = 0.6, rot = 0, pose = 'stand', lids = 0, look = 0, sink = 0, phone = false, bag = false,
    flipL = 0, flipR = 0, flip = false, sway = 0, squash = 0, tail = 0, mouth = 0, scarf = 'on' } = o;   // scarf：'on' 正常｜'none' 沒戴｜'messy' 打了歪結（EP16 起）
  const sy = 1 - squash - (pose === 'sit' ? 0.06 + sink * 0.06 : 0);
  const sx = 1 + squash * 0.6 + (pose === 'sit' ? sink * 0.04 : 0);
  let g = `<g transform="translate(${x},${y}) rotate(${rot + sway}) scale(${(flip ? -1 : 1) * s * sx},${s * sy})" stroke-linejoin="round">`;
  // feet behind when standing
  if (pose !== 'sit') g += `<ellipse cx="-58" cy="-6" rx="46" ry="17" fill="${C.beak}" stroke="${INK}" stroke-width="${SW}"/><ellipse cx="58" cy="-6" rx="46" ry="17" fill="${C.beak}" stroke="${INK}" stroke-width="${SW}"/>`;
  // flippers (behind body)
  // flippers raised past horizontal are drawn in front of the body so a stretch reads clearly
  const upL = Math.max(0, flipL - 90) / 80 * 130, upR = Math.max(0, flipR - 90) / 80 * 130;
  const finL = `<g transform="translate(${-150 - upL * 0.15},${-190 - upL}) rotate(${18 + flipL})"><ellipse cx="0" cy="45" rx="30" ry="78" fill="${C.peng}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  const finR = `<g transform="translate(${150 + upR * 0.15},${-190 - upR}) rotate(${-18 - flipR})"><ellipse cx="0" cy="45" rx="30" ry="78" fill="${C.peng}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  if (flipL <= 90) g += finL;
  if (!phone && flipR <= 90) g += finR;
  // body
  g += `<path d="M0,-415 C120,-415 175,-320 172,-210 C170,-90 120,0 0,0 C-120,0 -170,-90 -172,-210 C-175,-320 -120,-415 0,-415 Z" fill="${C.peng}" stroke="${INK}" stroke-width="${SW}"/>`;
  // hair tuft
  g += `<path d="M-6,-412 q-6,-26 -26,-28 M4,-414 q4,-30 20,-32" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  // belly
  g += `<ellipse cx="0" cy="-130" rx="118" ry="118" fill="${C.cream}"/>`;
  // heart face mask
  g += `<path d="M-128,-268 C-136,-345 -46,-372 0,-322 C46,-372 136,-345 128,-268 C122,-210 64,-192 0,-196 C-64,-192 -122,-210 -128,-268 Z" fill="${C.cream}"/>`;
  // eyes, blush, beak
  g += eye(-56, -276, lids, look) + eye(56, -276, lids, look);
  g += `<ellipse cx="-92" cy="-238" rx="20" ry="11" fill="${C.blush}" opacity="0.75"/><ellipse cx="92" cy="-238" rx="20" ry="11" fill="${C.blush}" opacity="0.75"/>`;
  if (mouth < 0.05) g += `<path d="M-15,-258 Q0,-262 15,-258 Q6,-240 0,-238 Q-6,-240 -15,-258 Z" fill="${C.beak}" stroke="${INK}" stroke-width="4"/>`;
  else { // talking: lower beak drops open, dark mouth inside
    const d = 4 + mouth * 13;
    g += `<path d="M-13,-252 Q0,${-250 + d} 13,-252 Z" fill="#5a2e2a" stroke="${INK}" stroke-width="3"/>`;
    g += `<path d="M-11,${-251 + d * 0.55} Q0,${-246 + d} 11,${-251 + d * 0.55} Q4,${-238 + d} 0,${-237 + d} Q-4,${-238 + d} -11,${-251 + d * 0.55} Z" fill="${C.beak}" stroke="${INK}" stroke-width="4"/>`;
    g += `<path d="M-15,-260 Q0,-264 15,-260 Q6,-248 0,-246 Q-6,-248 -15,-260 Z" fill="${C.beak}" stroke="${INK}" stroke-width="4"/>`; }
  if (scarf === 'messy') {   // 歪結：圍巾斜一邊、結打在另一側又大又亂，尾巴交叉
    g += `<g transform="rotate(-9 0 -200)"><path d="M-158,-232 Q0,-182 158,-232 L162,-188 Q0,-138 -162,-188 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/></g>`;
    g += `<g transform="translate(-96,-196) rotate(${-30 + tail})"><path d="M-20,0 L20,0 L34,110 L-6,118 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/></g>`;
    g += `<g transform="translate(-112,-200) rotate(${34 - tail})"><path d="M-18,0 L18,0 L10,104 L-24,98 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/></g>`;
    g += `<g transform="translate(-30,-262) rotate(-20)"><path d="M0,0 q30,-40 56,-6 q-20,24 -56,6 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="5"/></g>`;
    g += `<circle cx="-104" cy="-196" r="40" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/><path d="M-124,-206 q20,14 40,0 M-120,-186 q16,8 30,-2" fill="none" stroke="${C.scarfDark}" stroke-width="3"/>`;
  } else if (scarf !== 'none') {
  // scarf band (knot on the penguin's own left = viewer's right when facing us)
    g += `<path d="M-158,-232 Q0,-182 158,-232 L162,-188 Q0,-138 -162,-188 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/>`;
    for (let i = -130; i <= 130; i += 22) { const yy = -206 + (i * i) / 1500 * 0.9 * -1 + 22; g += `<path d="M${i},${yy - 22} l0,20" stroke="${C.scarfDark}" stroke-width="3" opacity="0.7"/>`; }
  // tails swing with `tail`
    g += `<g transform="translate(100,-178) rotate(${8 + tail})"><path d="M-22,0 L22,0 L28,118 L-12,124 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/><path d="M-10,124 l-2,14 M2,123 l0,15 M14,121 l2,14 M25,119 l3,13" stroke="${INK}" stroke-width="3"/></g>`;
    g += `<g transform="translate(118,-182) rotate(${-22 + tail * 1.3})"><path d="M-18,0 L20,0 L22,96 L-14,100 Z" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/></g>`;
    g += `<circle cx="104" cy="-190" r="30" fill="${C.scarf}" stroke="${INK}" stroke-width="${SW}"/><path d="M92,-200 q12,8 24,0" fill="none" stroke="${C.scarfDark}" stroke-width="3"/>`;
  }
  // feet in front when sitting (sticking out)
  if (pose === 'sit') g += `<ellipse cx="-70" cy="-30" rx="34" ry="46" fill="${C.beak}" stroke="${INK}" stroke-width="${SW}" transform="rotate(-12 -70 -30)"/><ellipse cx="70" cy="-30" rx="34" ry="46" fill="${C.beak}" stroke="${INK}" stroke-width="${SW}" transform="rotate(12 70 -30)"/>`;
  // phone held in right flipper over the belly
  if (phone) g += `<g transform="translate(95,-150) rotate(-14)"><rect x="-30" y="-52" width="60" height="104" rx="10" fill="#f4efe6" stroke="${INK}" stroke-width="${SW}"/><rect x="-21" y="-42" width="42" height="80" rx="5" fill="#bcd6e8"/></g><g transform="translate(118,-120) rotate(-60)"><ellipse cx="0" cy="0" rx="28" ry="62" fill="${C.peng}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  // tote bag on shoulder
  if (bag) g += `<path d="M-150,-260 Q-215,-240 -200,-200" fill="none" stroke="${C.bag}" stroke-width="14"/><path d="M-150,-260 Q-215,-240 -200,-200" fill="none" stroke="${INK}" stroke-width="3" opacity=".5"/><path d="M-250,-200 L-140,-200 L-130,-60 L-262,-60 Z" fill="${C.bag}" stroke="${INK}" stroke-width="${SW}"/><rect x="-232" y="-218" width="60" height="26" rx="4" fill="#c9714a" stroke="${INK}" stroke-width="4"/>`;
  if (flipL > 90) g += finL;
  if (!phone && flipR > 90) g += finR;
  return g + '</g>';
}

// ---------------- room ----------------
function clock(cx, cy, hh, mm) {
  const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
  return `<g><circle cx="${cx}" cy="${cy}" r="52" fill="#fbf4e8" stroke="${INK}" stroke-width="${SW}"/>
  ${[0, 90, 180, 270].map(a => `<line x1="${cx}" y1="${cy - 42}" x2="${cx}" y2="${cy - 34}" stroke="${INK}" stroke-width="4" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}
  <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 26}" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="rotate(${ha} ${cx} ${cy})"/>
  <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 40}" stroke="${INK}" stroke-width="4" stroke-linecap="round" transform="rotate(${ma} ${cx} ${cy})"/>
  <circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/></g>`;
}

function plant(x, y, s = 1) {
  let g = `<g transform="translate(${x},${y}) scale(${s})">`;
  const leaves = [[-40, -70, -30], [-10, -95, -5], [25, -80, 25], [45, -50, 50], [-50, -35, -60], [5, -55, 10]];
  for (const [lx, ly, r] of leaves) g += `<ellipse cx="${lx}" cy="${ly}" rx="17" ry="30" fill="${C.plant}" stroke="${INK}" stroke-width="4" transform="rotate(${r} ${lx} ${ly})"/>`;
  g += `<path d="M-38,-12 L38,-12 L30,48 L-30,48 Z" fill="${C.pot}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  return g;
}

// sticky note: lines of text, centred at (cx,cy)
function noteSVG(lines, sc = 1, cx = 880, cy = 962, rot = -6) {
  if (sc <= 0.01) return '';
  const w = 74, lh = 17, h = 16 + lh * lines.length;
  let g = `<g transform="translate(${cx},${cy}) rotate(${rot}) scale(${sc})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${C.note}" stroke="${INK}" stroke-width="3"/>`;
  lines.forEach((ln, i) => { g += `<text x="0" y="${-h / 2 + 8 + lh * (i + 0.8)}" font-size="14" text-anchor="middle" font-family="WenQuanYi Zen Hei" fill="${INK}">${ln}</text>`; });
  return g + '</g>';
}
// mat: 'rolled' (leaning by the door) or 'flat' (on the rug).  noteOn: sticky note on the rolled mat
function room({ time = [19, 40], mat = 'rolled', matTip = 0, matU = 1, note = { lines: ['今天', '要運動'] }, shoes = 'door', bagOnFloor = false, lampOn = true, doorOpen = 0 } = {}) {
  let s = '';
  // wall + floor
  s += `<rect x="-600" width="${W + 1200}" height="${H}" fill="${C.paper}"/>`;
  s += `<rect x="-600" width="${W + 1200}" height="1300" fill="${C.wall}"/>`;
  s += `<path d="M-600,1180 L1680,1180 L1680,1460 Q540,1500 -600,1460 Z" fill="${C.floor}"/>`;
  for (let i = 0; i < 9; i++) s += `<path d="M-600,${1215 + i * 32} L1680,${1205 + i * 34}" stroke="${C.floorLine}" stroke-width="3" opacity=".55"/>`;
  // fade floor into the paper area for subtitles
  s += `<rect x="0" y="1380" width="${W}" height="140" fill="url(#fadeDown)"/>`;
  s += `<rect x="0" y="1500" width="${W}" height="420" fill="${C.paper}"/>`;
  s += `<line x1="-600" y1="1180" x2="1680" y2="1180" stroke="${INK}" stroke-width="4"/>`;
  s += `<rect x="-600" y="1168" width="2280" height="14" fill="#e5cfa9" stroke="${INK}" stroke-width="3"/>`;

  // window with Taipei skyline at dusk
  s += `<rect x="70" y="150" width="400" height="470" fill="url(#sky)" stroke="${C.windowFrame}" stroke-width="18"/>`;
  s += `<path d="M300,620 L300,300 L292,300 L296,250 L312,250 L316,300 L308,300 L308,620 Z" fill="${C.bldg}"/>`;
  for (let k = 0; k < 6; k++) s += `<path d="M${286},${330 + k * 42} L${322},${330 + k * 42} L${316},${358 + k * 42} L${292},${358 + k * 42} Z" fill="${C.bldg}"/>`;
  s += `<line x1="304" y1="250" x2="304" y2="200" stroke="${C.bldg}" stroke-width="4"/>`;
  s += `<path d="M80,620 L80,430 L170,430 L170,380 L250,380 L250,620 Z M340,620 L340,450 L420,450 L420,410 L462,410 L462,620 Z" fill="${C.bldg}"/>`;
  const lights = [[100, 460], [130, 500], [190, 410], [220, 450], [190, 520], [100, 560], [360, 480], [400, 520], [440, 440], [360, 560], [225, 560]];
  for (const [lx, ly] of lights) s += `<rect x="${lx}" y="${ly}" width="16" height="20" fill="${C.bldgLight}"/>`;
  s += `<line x1="270" y1="150" x2="270" y2="620" stroke="${C.windowFrame}" stroke-width="12"/>`;
  s += `<rect x="58" y="612" width="424" height="26" fill="#8a6446" stroke="${INK}" stroke-width="4"/>`;
  // curtain
  s += `<path d="M470,120 Q520,400 470,700 L540,700 Q585,420 548,120 Z" fill="${C.curtain}" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M498,150 Q530,420 500,690" fill="none" stroke="#d9b884" stroke-width="3"/>`;
  s += `<line x1="40" y1="122" x2="600" y2="122" stroke="${C.windowFrame}" stroke-width="10" stroke-linecap="round"/>`;
  // shelf with books + framed photo
  s += `<rect x="600" y="330" width="300" height="18" fill="#a5714a" stroke="${INK}" stroke-width="4"/>`;
  const books = [['#c9714a', 34, 110], ['#6f8fae', 26, 96], ['#e3c58a', 30, 118], ['#8aa36a', 24, 90], ['#d99a7c', 32, 104]];
  let bx = 616; for (const [col, bw, bh] of books) { s += `<rect x="${bx}" y="${330 - bh}" width="${bw}" height="${bh}" fill="${col}" stroke="${INK}" stroke-width="4"/>`; bx += bw + 3; }
  s += `<rect x="790" y="240" width="90" height="90" fill="#f7efe0" stroke="${INK}" stroke-width="5"/><path d="M800,320 L830,280 L850,300 L870,270 L870,320 Z" fill="#9db6c9"/>`;
  // wall clock (time of the scene)
  s += clock(790, 520, time[0], time[1]);
  // floor lamp
  s += `<path d="M770,1180 L770,760 Q770,700 720,700" fill="none" stroke="${C.lampPole}" stroke-width="10"/>`;
  s += `<ellipse cx="770" cy="1178" rx="46" ry="12" fill="${C.lampPole}"/>`;
  if (lampOn) s += `<ellipse cx="690" cy="900" rx="320" ry="300" fill="url(#glow)"/>`;
  s += `<path d="M640,640 L760,640 L790,740 L610,740 Z" fill="${C.lampShade}" stroke="${INK}" stroke-width="${SW}"/>`;
  // door + sneakers
  // door swings open on its right-hand hinge, revealing the dark hallway
  s += `<rect x="940" y="430" width="160" height="750" fill="#3b3330" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<rect x="955" y="1040" width="120" height="140" fill="#4a403b" opacity=".6"/>`;
  s += `<g transform="translate(1100,0) scale(${(1 - doorOpen * 0.82).toFixed(3)},1) translate(-1100,0)">`;
  s += `<rect x="940" y="430" width="160" height="750" fill="${C.door}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<rect x="958" y="800" width="20" height="70" rx="6" fill="#c9b8a6" stroke="${INK}" stroke-width="3"/><rect x="955" y="700" width="24" height="44" rx="4" fill="#c9b8a6" stroke="${INK}" stroke-width="3"/>`;
  s += `</g>`;
  if (shoes === 'door') s += `<path d="M880,1170 q0,-34 40,-34 l40,10 q20,6 20,24 Z M960,1180 q0,-34 40,-34 l40,10 q20,6 20,24 Z" fill="${C.shoe}" stroke="${INK}" stroke-width="4"/>`;
  // rug
  s += `<ellipse cx="560" cy="1330" rx="380" ry="70" fill="${C.rug}" stroke="${INK}" stroke-width="4"/>`;
  // yoga mat
  if (mat === 'rolled') {
    s += `<g transform="rotate(${8 + matTip} 880 1170)"><rect x="840" y="760" width="78" height="410" rx="36" fill="${C.mat}" stroke="${INK}" stroke-width="${SW}"/><ellipse cx="879" cy="772" rx="38" ry="14" fill="${C.matDark}" stroke="${INK}" stroke-width="4"/><path d="M866,772 a12,6 0 1,1 26,0" fill="none" stroke="${INK}" stroke-width="3"/><rect x="840" y="880" width="78" height="16" fill="${C.matDark}"/><rect x="840" y="1060" width="78" height="16" fill="${C.matDark}"/>`;
    if (note) s += noteSVG(note.lines, note.scale == null ? 1 : note.scale, 880, 962, -6);
    s += `</g>`;
  } else if (mat === 'unroll') {
    // unrolling from the right edge to the left: flat part behind the moving roll
    const u = Math.max(0, Math.min(1, matU)), tx = 820 - u * 440, bx = 880 - u * 550, r = 10 + 26 * (1 - u);
    s += `<path d="M${tx},1300 L820,1300 L880,1385 L${bx},1385 Z" fill="${C.mat}" stroke="${INK}" stroke-width="${SW}"/>`;
    s += `<path d="M${tx},1300 L${bx},1385" stroke="${INK}" stroke-width="${2 * r + 10}" stroke-linecap="round"/><path d="M${tx},1300 L${bx},1385" stroke="${C.mat}" stroke-width="${2 * r}" stroke-linecap="round"/>`;
    s += `<path d="M${tx + r * 0.3},1306 L${bx + r * 0.3},1379" stroke="${C.matDark}" stroke-width="${r * 0.6}" stroke-linecap="round" opacity=".7"/>`;
  } else if (mat !== 'none') {   // 'none'：沒有瑜伽墊（EP16 起）
    s += `<path d="M380,1300 L820,1300 L880,1385 L330,1385 Z" fill="${C.mat}" stroke="${INK}" stroke-width="${SW}"/><path d="M362,1330 L846,1330" stroke="${C.matDark}" stroke-width="3" opacity=".6"/>`;
  }
  // sofa (back, cushion, throw)
  s += `<path d="M60,880 Q60,820 130,820 L560,820 Q630,820 630,880 L630,1000 L60,1000 Z" fill="${C.sofa}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M300,830 L300,1000" stroke="${C.sofaDark}" stroke-width="4"/>`;
  s += `<g transform="rotate(14 545 900)"><rect x="480" y="840" width="130" height="120" rx="26" fill="${C.cushion}" stroke="${INK}" stroke-width="${SW}"/></g>`;
  return s;
}

// sofa front parts drawn AFTER the penguin so it sinks "into" the seat
function sofaSeat() {   // seat cushion top, drawn BEFORE the penguin
  return `<path d="M40,1000 Q40,960 90,960 L600,960 Q650,960 650,1000 L650,1060 L40,1060 Z" fill="${C.sofa}" stroke="${INK}" stroke-width="${SW}"/>`;
}
// cushion lip, base and arms drawn AFTER the penguin so it sinks "into" the seat
function sofaFront({ throwOn = true } = {}) {
  let s = '';
  s += `<path d="M36,1040 Q345,1022 654,1040 L654,1092 L36,1092 Z" fill="${C.sofa}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M20,920 Q20,890 55,890 Q90,890 90,920 L90,1110 L20,1110 Z" fill="${C.sofa}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M600,920 Q600,890 635,890 Q670,890 670,920 L670,1110 L600,1110 Z" fill="${C.sofa}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<rect x="40" y="1090" width="610" height="40" fill="${C.sofaDark}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M80,1130 L95,1175 L120,1175 L115,1130 Z M575,1130 L570,1175 L595,1175 L610,1130 Z" fill="#a5714a" stroke="${INK}" stroke-width="4"/>`;
  if (throwOn) {
    s += `<path d="M560,950 Q640,940 680,960 L690,1150 L600,1160 Q590,1050 560,950 Z" fill="${C.throwC}" stroke="${INK}" stroke-width="4"/>`;
    s += `<path d="M576,990 Q640,980 682,995 M590,1060 Q640,1052 686,1064" fill="none" stroke="${C.throwStripe}" stroke-width="5"/>`;
    s += `<path d="M605,1160 l-2,14 M625,1158 l0,14 M645,1156 l0,14 M665,1154 l1,14 M685,1150 l2,14" stroke="${INK}" stroke-width="3"/>`;
  }
  return s;
}

function foreground({ steam = 0 } = {}) {
  let s = '';
  // round coffee table with mug + books, plant (bottom-left foreground)
  s += `<ellipse cx="190" cy="1330" rx="190" ry="40" fill="${C.table}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M110,1360 L95,1470 M270,1360 L285,1470" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M110,1360 L95,1470 M270,1360 L285,1470" stroke="#8a5a38" stroke-width="5" stroke-linecap="round"/>`;
  s += `<rect x="40" y="1270" width="120" height="26" fill="#e6b78f" stroke="${INK}" stroke-width="4"/><rect x="50" y="1246" width="110" height="24" fill="#8fa8c2" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M220,1250 L285,1250 L280,1315 L225,1315 Z" fill="${C.mug}" stroke="${INK}" stroke-width="${SW}"/><path d="M284,1262 q26,4 20,26 q-6,16 -24,12" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M240,1290 q8,-14 16,0 q8,-14 16,0" fill="none" stroke="#7aa35a" stroke-width="3"/>`;
  const st = 0.6 + 0.4 * Math.sin(steam);
  s += `<path d="M245,1235 q-12,-20 0,-40 q12,-20 0,-40 M262,1238 q-10,-18 0,-34" fill="none" stroke="#fff" stroke-width="4" opacity="${st.toFixed(2)}"/>`;
  return s;
}

function defs(seed = 7) {
  return `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="1" stop-color="${C.skyBot}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient>
  <linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.paper}" stop-opacity="0"/><stop offset="1" stop-color="${C.paper}"/></linearGradient>
  <filter id="hand" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="${seed}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="4"/>
  </filter>
  <filter id="paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0.16 0"/>
  </filter>
  <filter id="warm"><feColorMatrix type="matrix" values="1.02 0.02 0 0 0  0 1 0 0 0  0 0 0.94 0 0  0 0 0 1 0"/></filter>
</defs>`;
}

// compose a full frame
function frame({ roomOpts = {}, peng = null, pengBehindSofa = true, front = {}, extra = '', cam = null, overlay = '', seed = 7 } = {}) {
  let body = room(roomOpts) + sofaSeat();
  if (peng && pengBehindSofa) body += penguin(peng);
  body += sofaFront(front);
  if (peng && !pengBehindSofa) body += penguin(peng);
  if (roomOpts.bagOnFloor) body += `<g transform="translate(250,${1180 + (roomOpts.bagY || 0)}) rotate(${-8 + (roomOpts.bagRot || 0)})"><path d="M-70,-90 L60,-90 L72,40 L-80,40 Z" fill="${C.bag}" stroke="${INK}" stroke-width="${SW}"/><path d="M-50,-90 Q-5,-170 40,-90" fill="none" stroke="${INK}" stroke-width="5"/><rect x="-50" y="-112" width="56" height="30" rx="4" fill="#c9714a" stroke="${INK}" stroke-width="4"/></g>`;
  body += foreground(front);
  body += extra;
  const z = cam ? cam.z : 1, tx = cam ? W / 2 - cam.cx * z : 0, ty = cam ? 760 - cam.cy * z : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(seed)}
  <g filter="url(#warm)"><g transform="translate(${tx},${ty}) scale(${z})"><g filter="url(#hand)">${body}</g></g></g>
  <rect x="0" y="1400" width="${W}" height="130" fill="url(#fadeDown)"/><rect x="0" y="1528" width="${W}" height="${H - 1528}" fill="${C.paper}"/>
  ${overlay}
  <rect width="${W}" height="${H}" filter="url(#paper)"/></svg>`;
}

// 新增（英文日常 EP02）：可放多個角色的組圖。behind＝坐在沙發上、被沙發前緣擋住的東西；front＝站在沙發前的東西
function frame2({ roomOpts = {}, behind = '', front = '', frontOpts = {}, extra = '', cam = null, overlay = '', seed = 7, fg = null } = {}) {
  const body = room(roomOpts) + sofaSeat() + behind + sofaFront(frontOpts) + front + (fg == null ? foreground(frontOpts) : fg) + extra;
  const z = cam ? cam.z : 1, tx = cam ? W / 2 - cam.cx * z : 0, ty = cam ? 760 - cam.cy * z : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(seed)}
  <g filter="url(#warm)"><g transform="translate(${tx},${ty}) scale(${z})"><g filter="url(#hand)">${body}</g></g></g>
  <rect x="0" y="1400" width="${W}" height="130" fill="url(#fadeDown)"/><rect x="0" y="1528" width="${W}" height="${H - 1528}" fill="${C.paper}"/>
  ${overlay}
  <rect width="${W}" height="${H}" filter="url(#paper)"/></svg>`;
}

// 新增（英文日常 EP03）：只畫茶几和書，不畫杯子（杯子要會翻倒，由各集自己畫）
function tableOnly() {
  let s = '';
  s += `<ellipse cx="190" cy="1330" rx="190" ry="40" fill="${C.table}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M110,1360 L95,1470 M270,1360 L285,1470" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M110,1360 L95,1470 M270,1360 L285,1470" stroke="#8a5a38" stroke-width="5" stroke-linecap="round"/>`;
  s += `<rect x="40" y="1270" width="120" height="26" fill="#e6b78f" stroke="${INK}" stroke-width="4"/><rect x="50" y="1246" width="110" height="24" fill="#8fa8c2" stroke="${INK}" stroke-width="4"/>`;
  return s;
}

// 新增（英文日常 EP07）：咖啡廳場景。鏡頭站在櫃台裡面（店員的位置）往外看：
// 後面是牆、下雪的窗、黑板菜單、吊燈；角色站在櫃台後面，櫃台畫在角色前面。
const CAFE = { wall: '#efd8b4', wainscot: '#b98654', wainscotDark: '#9c6d43', floor: '#cf9d6a', counterTop: '#c8935f', counterFront: '#8a5a38',
  night1: '#2c3558', night2: '#56658d', snow: '#fbfaf5', board: '#3a423d', chalk: '#f3efe2', lamp: '#f6c96b' };
function cafeBack({ t = 0 } = {}) {
  let s = `<defs><linearGradient id="cafeNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CAFE.night1}"/><stop offset="1" stop-color="${CAFE.night2}"/></linearGradient>
    <radialGradient id="cafeGlow"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".8"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect x="-600" width="${W + 1200}" height="${H}" fill="${C.paper}"/>`;
  s += `<rect x="-600" width="${W + 1200}" height="1200" fill="${CAFE.wall}"/>`;
  // 地板（角色腳下，大多被櫃台擋住）
  s += `<rect x="-600" y="1180" width="${W + 1200}" height="200" fill="${CAFE.floor}"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M-600,${1210 + i * 34} L1680,${1206 + i * 36}" stroke="${C.floorLine}" stroke-width="3" opacity=".5"/>`;
  // 腰板
  s += `<rect x="-600" y="940" width="${W + 1200}" height="240" fill="${CAFE.wainscot}" stroke="${INK}" stroke-width="4"/>`;
  for (let x = -560; x < 1680; x += 90) s += `<path d="M${x},950 L${x},1170" stroke="${CAFE.wainscotDark}" stroke-width="4"/>`;
  s += `<rect x="-600" y="930" width="${W + 1200}" height="16" fill="#d7a874" stroke="${INK}" stroke-width="3"/>`;
  // 大窗：夜晚的街道在下雪
  s += `<rect x="60" y="250" width="460" height="560" fill="url(#cafeNight)" stroke="#6b4a33" stroke-width="18"/>`;
  s += `<path d="M70,700 Q200,680 300,700 T510,690 L510,800 L70,800 Z" fill="${CAFE.snow}"/>`;
  s += `<path d="M150,700 L150,520" stroke="#2a2d40" stroke-width="8"/><circle cx="150" cy="510" r="16" fill="${CAFE.lamp}"/><ellipse cx="150" cy="560" rx="70" ry="90" fill="url(#cafeGlow)" opacity=".6"/>`;
  s += `<path d="M380,700 L420,600 L460,700 Z M392,640 L420,560 L448,640 Z" fill="#3f6a4a"/><path d="M398,628 q22,-10 44,0 M386,690 q34,-12 68,0" stroke="${CAFE.snow}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const x0 = 80 + r() * 420, sp = 40 + r() * 50, ph = r() * 560, y = 260 + ((ph + t * sp) % 540), x = x0 + Math.sin(t * 1.5 + i) * 8;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3 + r() * 3).toFixed(1)}" fill="${CAFE.snow}" opacity=".9"/>`;
  }
  s += `<line x1="290" y1="250" x2="290" y2="810" stroke="#6b4a33" stroke-width="12"/><line x1="60" y1="520" x2="520" y2="520" stroke="#6b4a33" stroke-width="10"/>`;
  s += `<rect x="46" y="800" width="488" height="26" fill="#8a6446" stroke="${INK}" stroke-width="4"/>`;
  // 黑板菜單
  s += `<rect x="620" y="250" width="390" height="330" rx="8" fill="${CAFE.board}" stroke="#7a5235" stroke-width="16"/>`;
  s += `<text x="815" y="320" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="44" fill="${CAFE.chalk}">MENU</text>`;
  s += `<path d="M700,338 L930,338" stroke="${CAFE.chalk}" stroke-width="3" stroke-dasharray="10 8"/>`;
  const items = [['HOT COCOA', 390], ['LATTE', 450], ['TEA', 510]];
  for (const [txt, y] of items) s += `<text x="660" y="${y}" font-family="DejaVu Sans" font-size="34" fill="${CAFE.chalk}">${txt}</text><circle cx="965" cy="${y - 12}" r="7" fill="none" stroke="${CAFE.chalk}" stroke-width="3"/>`;
  // 吊燈
  for (const lx of [300, 800]) {
    s += `<line x1="${lx}" y1="-200" x2="${lx}" y2="140" stroke="${INK}" stroke-width="4"/>`;
    s += `<ellipse cx="${lx}" cy="230" rx="170" ry="140" fill="url(#cafeGlow)" opacity=".55"/>`;
    s += `<path d="M${lx - 50},190 Q${lx - 46},140 ${lx},138 Q${lx + 46},140 ${lx + 50},190 Z" fill="${CAFE.lamp}" stroke="${INK}" stroke-width="${SW}"/>`;
  }
  // 右邊的層架：杯子和罐子
  s += `<rect x="1040" y="620" width="300" height="16" fill="#a5714a" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${1056 + i * 64},620 l0,-44 l44,0 l-4,44 Z" fill="${i % 2 ? '#e7d6bd' : C.mug}" stroke="${INK}" stroke-width="4"/>`;
  return s;
}
// 櫃台（畫在角色前面）＋桌上的立牌菜單
function cafeCounter() {
  let s = '';
  s += `<rect x="-600" y="1336" width="${W + 1200}" height="420" fill="${CAFE.counterFront}" stroke="${INK}" stroke-width="${SW}"/>`;
  for (let x = -540; x < 1680; x += 160) s += `<rect x="${x}" y="1372" width="120" height="150" rx="6" fill="none" stroke="#6e4428" stroke-width="5"/>`;
  s += `<rect x="-600" y="1306" width="${W + 1200}" height="36" rx="6" fill="${CAFE.counterTop}" stroke="${INK}" stroke-width="${SW}"/>`;
  // 立牌菜單：熱可可
  s += `<g transform="translate(160,1312)"><path d="M-62,0 L-50,-128 L50,-128 L62,0 Z" fill="#fbf3e2" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="M-24,-46 L-20,-90 L22,-90 L18,-46 Z" fill="${C.mug}" stroke="${INK}" stroke-width="4"/><path d="M21,-82 q16,2 12,16 q-4,10 -14,8" fill="none" stroke="${INK}" stroke-width="4"/><ellipse cx="1" cy="-90" rx="21" ry="5" fill="#7a4a2e"/>`;
  s += `<path d="M-6,-100 q-6,-10 0,-20 M8,-100 q-6,-10 0,-20" fill="none" stroke="#c9b8a6" stroke-width="3"/>`;
  s += `<text y="-18" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="17" fill="${INK}">HOT COCOA</text></g>`;
  // 餐巾盒
  s += `<rect x="880" y="1270" width="70" height="40" rx="5" fill="#d9d4cc" stroke="${INK}" stroke-width="4"/><path d="M895,1270 q20,-22 40,0" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  return s;
}
// 咖啡廳用的組圖：back＝背景、mid＝站在櫃台後面的角色、front＝櫃台上的東西
function frameCafe({ t = 0, mid = '', front = '', cam = null, overlay = '', seed = 7 } = {}) {
  const body = cafeBack({ t }) + mid + cafeCounter() + front;
  const z = cam ? cam.z : 1, tx = cam ? W / 2 - cam.cx * z : 0, ty = cam ? 760 - cam.cy * z : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(seed)}
  <g filter="url(#warm)"><g transform="translate(${tx},${ty}) scale(${z})"><g filter="url(#hand)">${body}</g></g></g>
  <rect x="0" y="1400" width="${W}" height="130" fill="url(#fadeDown)"/><rect x="0" y="1528" width="${W}" height="${H - 1528}" fill="${C.paper}"/>
  ${overlay}
  <rect width="${W}" height="${H}" filter="url(#paper)"/></svg>`;
}

// ---------------- 戶外雪地（EP12 起）----------------
const SNOW = { sky1: '#b7cbe0', sky2: '#e9eff4', hill: '#f3f6f9', hillLine: '#a9bdd0', ground: '#f8fafc', shade: '#dbe6f0', pine: '#4f7a5a', pineDark: '#3c6046', trunk: '#7a5235' };
const GROUND_Y = 1150;
function pine(x, y, k = 1) {
  let s = `<g transform="translate(${x},${y}) scale(${k})"><rect x="-12" y="-40" width="24" height="44" fill="${SNOW.trunk}" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M0,-300 L-70,-180 L-40,-180 L-100,-90 L-60,-90 L-130,-30 L130,-30 L60,-90 L100,-90 L40,-180 L70,-180 Z" fill="${SNOW.pine}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  s += `<path d="M-36,-196 q36,-16 72,0 M-70,-104 q70,-20 140,0 M-104,-44 q104,-22 208,0" stroke="${SNOW.ground}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  return s + '</g>';
}
function snowBack({ t = 0, dusk = 0 } = {}) {   // dusk 0–1：傍晚模式（夕陽天空、太陽、窗戶更亮），0 就是原本的白天
  let s = `<defs><linearGradient id="snowSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SNOW.sky1}"/><stop offset="1" stop-color="${SNOW.sky2}"/></linearGradient>
    <radialGradient id="cafeGlow2"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect x="-800" y="-400" width="${W + 1600}" height="${H + 800}" fill="url(#snowSky)"/>`;
  if (dusk > 0) {
    s += `<defs><linearGradient id="duskSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f86b8"/><stop offset=".55" stop-color="#f0a57e"/><stop offset="1" stop-color="#f9d7a8"/></linearGradient></defs>`;
    s += `<rect x="-800" y="-400" width="${W + 1600}" height="${H + 800}" fill="url(#duskSky)" opacity="${dusk}"/>`;
    s += `<circle cx="820" cy="1000" r="90" fill="#ffc46b" opacity="${(0.9 * dusk).toFixed(2)}"/><circle cx="820" cy="1000" r="170" fill="#ffd79a" opacity="${(0.35 * dusk).toFixed(2)}"/>`;
  }
  // 遠山
  s += `<path d="M-800,1010 Q-500,880 -200,990 T400,960 T1000,980 T1600,950 T2000,990 L2000,${GROUND_Y + 10} L-800,${GROUND_Y + 10} Z" fill="${SNOW.hill}" stroke="${SNOW.hillLine}" stroke-width="5"/>`;
  // 咖啡廳外觀（左後方，窗戶亮著）
  s += `<g transform="translate(-60,${GROUND_Y})"><rect x="-260" y="-420" width="400" height="420" fill="#c98f5b" stroke="${INK}" stroke-width="6"/>`;
  s += `<path d="M-300,-420 L-60,-560 L180,-420 Z" fill="#8a5a38" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-250,-440 L-60,-548 L130,-440" stroke="${SNOW.ground}" stroke-width="22" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cx="-110" cy="-230" rx="140" ry="120" fill="url(#cafeGlow2)" opacity=".7"/><rect x="-200" y="-300" width="150" height="130" fill="#ffd98a" stroke="#6b4a33" stroke-width="10"/><path d="M-125,-300 L-125,-170 M-200,-235 L-50,-235" stroke="#6b4a33" stroke-width="7"/>`;
  s += `<rect x="20" y="-210" width="90" height="210" fill="#7a4a2e" stroke="${INK}" stroke-width="5"/><circle cx="92" cy="-105" r="6" fill="#e9c46a"/>`;
  s += `<rect x="-170" y="-380" width="220" height="50" rx="8" fill="#fbf3e2" stroke="${INK}" stroke-width="5"/><text x="-60" y="-344" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="30" fill="${INK}">CAFÉ</text></g>`;
  // 松樹
  s += pine(980, GROUND_Y + 10, 1.25) + pine(1180, GROUND_Y + 20, 0.95) + pine(250, GROUND_Y + 4, 0.8);
  // 雪地
  s += `<rect x="-800" y="${GROUND_Y}" width="${W + 1600}" height="${H}" fill="${SNOW.ground}"/>`;
  s += `<path d="M-800,${GROUND_Y} Q-300,${GROUND_Y - 18} 200,${GROUND_Y} T1200,${GROUND_Y} T2000,${GROUND_Y}" fill="none" stroke="${SNOW.hillLine}" stroke-width="5"/>`;
  for (const [x, y, w] of [[-200, 1250, 260], [700, 1230, 200], [1250, 1300, 300], [200, 1470, 240], [900, 1520, 280]]) s += `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.08}" fill="${SNOW.shade}" opacity=".8"/>`;
  return s;
}
function snowFlakes({ t = 0 } = {}) {
  let s = '', seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x0 = -300 + r() * 1700, sp = 50 + r() * 70, ph = r() * 1400, y = 500 + ((ph + t * sp) % 1300), x = x0 + Math.sin(t * 1.2 + i) * 14;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4 + r() * 5).toFixed(1)}" fill="#fff" stroke="${SNOW.hillLine}" stroke-width="1.5" opacity=".9"/>`;
  }
  return s;
}
function frameSnow({ t = 0, mid = '', front = '', cam = null, overlay = '', seed = 7, dusk = 0 } = {}) {
  const body = snowBack({ t, dusk }) + mid + front + snowFlakes({ t }) + (dusk > 0 ? `<rect x="-800" y="-400" width="${W + 1600}" height="${H + 800}" fill="#f39a5f" opacity="${(0.12 * dusk).toFixed(3)}"/>` : '');
  const z = cam ? cam.z : 1, tx = cam ? W / 2 - cam.cx * z : 0, ty = cam ? 760 - cam.cy * z : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(seed)}
  <g filter="url(#warm)"><g transform="translate(${tx},${ty}) scale(${z})"><g filter="url(#hand)">${body}</g></g></g>
  <rect x="0" y="1400" width="${W}" height="130" fill="url(#fadeDown)"/><rect x="0" y="1528" width="${W}" height="${H - 1528}" fill="${C.paper}"/>
  ${overlay}
  <rect width="${W}" height="${H}" filter="url(#paper)"/></svg>`;
}

module.exports = { frame, frame2, tableOnly, frameCafe, frameSnow, snowBack, SNOW, GROUND_Y, cafeBack, cafeCounter, CAFE, penguin, noteSVG, W, H, C, INK, SW };
