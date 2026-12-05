// 日常讀一幕（英文）EP02《The Courage to Be Disliked》切角 B：腦中兩個聲音吵架（約 92 秒，30fps，9:16）
// 小幕坐在沙發上回群組訊息：第一天被「擔心」的聲音拖到別人先回 → 隔天第二個聲音問「那是誰的事？」→ 第三天一次送出
// 角色與客廳沿用 scene.js（不改原配置）；本檔新增：手機群組面板、左右思考泡泡、草稿計數、茶几便條。
// 用法：node ep02.js <outdir> [frames]   （frames 可用逗號列出格號做抽格檢查）
//       node ep02.js events              （只寫出 events.json）
const fs = require('fs'), path = require('path');
const { frame, C, INK } = require('./scene');
const { E, track, clamp } = require('./lib');

const FPS = 30, DUR = 92, NF = DUR * FPS;
const FONT = 'DejaVu Sans, WenQuanYi Zen Hei';
const between = (t, a, b) => t >= a && t < b;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------- 配音時間表（開始秒數，與已確認的腳本相同）----------------
const VO = {
  n01: 0.5, n02: 5.0, n03: 6.5,
  c01: 14.0, w01: 17.5, w02: 21.0, w03: 24.0, c02: 30.0, c03: 35.0,
  w04: 40.0, k01: 43.0, n04: 46.0, c04: 55.0,
  w05: 59.0, c05: 64.0,
  n05: 67.0, n06: 71.0, n07: 72.5, n08: 77.0, n09: 80.5, n10: 84.5, n11: 88.5,
};
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const LEN = read('vo_len.json'), ENV = read('vo_env.json');
function mouthAt(t) {
  for (const k of Object.keys(VO)) {
    if (k[0] !== 'c' || !ENV[k]) continue;
    const i = Math.floor((t - VO[k]) * FPS);
    if (i >= 0 && i < ENV[k].length) return ENV[k][i];
  }
  return 0;
}

// ---------------- 下方字幕（旁白 n、台詞 c；腦中聲音放在泡泡裡）----------------
const CHUNKS = {
  n01: [["There's a book that says"], ["you don't need everyone", 'to like you.']],
  n02: [["So here's a question."]],
  n03: [['Is it your job to make', 'everyone like you?']],
  c01: [["I can't.", "I'm already behind."]],
  c02: [['Okay. Sending.']],
  c03: [['...Oh.']],
  n04: [['So Mu sorts it out.']],
  c04: [["...That's it?"]],
  c05: [['One draft.']],
  n05: [['So, is it your job to make', 'everyone like you?']],
  n06: [['No.']],
  n07: [['Your part is saying it kindly.'], ['How they feel is theirs.']],
  n08: [['The book calls this', 'separating tasks.']],
  n09: [['Just ask:', 'whose task is this?']],
  n10: [["What's one message you've", 'rewritten way too many times?']],
  n11: [['Tell me in the comments.'], ['First draft only.']],
};
const SUBS = [];
for (const [k, chunks] of Object.entries(CHUNKS)) {
  const total = chunks.reduce((a, c) => a + c.join('').length, 0), d = LEN[k];
  let acc = 0;
  chunks.forEach((c, i) => {
    const a = VO[k] + d * acc / total; acc += c.join('').length;
    const b = i === chunks.length - 1 ? VO[k] + d + 0.35 : VO[k] + d * acc / total - 0.02;
    SUBS.push({ a, b: Math.max(b, a + 0.7), who: k[0], lines: c });
  });
}
function subtitle(t) {
  let s = '';
  for (const sb of SUBS) {
    if (t < sb.a - 0.06 || t > sb.b + 0.1) continue;
    const o = clamp((t - (sb.a - 0.06)) / 0.08) * clamp((sb.b + 0.1 - t) / 0.1), pop = 1 + 0.04 * (1 - clamp((t - sb.a) / 0.15));
    const n = sb.lines.length, y0 = n === 1 ? 1690 : 1650;
    s += `<g opacity="${o.toFixed(3)}" transform="translate(540,${y0}) scale(${pop.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    sb.lines.forEach((ln, i) => {
      if (sb.who === 'c') s += `<text y="${i * 80}" font-size="58" fill="#fffaf0" stroke="${INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke" font-weight="bold">${esc(ln)}</text>`;
      else s += `<text y="${i * 72}" font-size="50" fill="${INK}" font-weight="bold">${esc(ln)}</text>`;
    });
    if (sb.who === 'n') s += `<rect x="-60" y="${(n - 1) * 72 + 22}" width="120" height="8" rx="4" fill="${C.scarf}"/>`;
    s += '</g>';
  }
  return s;
}

// ---------------- 字卡、日期標籤、換日轉場、印章（與 Shorts01 v2 同樣式）----------------
function card(t, a, b, inner, w = 860, h = 360, y = 330, tilt = -2) {
  if (t < a || t > b) return '';
  const k = clamp((t - a) / 0.35), out = clamp((b - t) / 0.25);
  const sc = E.back(k) * (0.6 + 0.4 * out), o = Math.min(1, k * 3) * out;
  return `<g opacity="${o.toFixed(3)}" transform="translate(540,${y}) rotate(${tilt}) scale(${sc.toFixed(3)})" font-family="${FONT}" text-anchor="middle">
    <rect x="${-w / 2 + 10}" y="${-h / 2 + 12}" width="${w}" height="${h}" rx="18" fill="${INK}" opacity=".18"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="18" fill="#fbf3e2" stroke="${INK}" stroke-width="6"/>
    <rect x="-90" y="${-h / 2 - 22}" width="180" height="40" rx="6" fill="${C.scarf}" opacity=".85" transform="rotate(3)"/>${inner}</g>`;
}
function tag(t, a, b, text) {
  if (t < a || t > b) return '';
  const k = clamp((t - a) / 0.3), o = Math.min(1, k * 3) * clamp((b - t) / 0.25), w = text.length * 30 + 60;
  return `<g opacity="${o.toFixed(3)}" transform="translate(${80 + (1 - E.out(k)) * -60},150) rotate(-3)" font-family="${FONT}">
    <rect x="0" y="-50" width="${w}" height="80" rx="12" fill="${C.scarf}" stroke="${INK}" stroke-width="5"/>
    <text x="${w / 2}" y="8" font-size="50" font-weight="bold" text-anchor="middle" fill="${INK}">${text}</text></g>`;
}
function wipe(t, a, b, text) {
  if (t < a || t > b) return '';
  const o = clamp((t - a) / 0.3) * clamp((b - t) / 0.3);
  return `<g opacity="${o.toFixed(3)}"><rect width="1080" height="1920" fill="#efe2c9"/>
    <g font-family="${FONT}" text-anchor="middle" transform="translate(540,900) rotate(-2)">
    <rect x="-260" y="-90" width="520" height="150" rx="16" fill="${C.scarf}" stroke="${INK}" stroke-width="6"/>
    <text y="20" font-size="84" font-weight="bold" fill="${INK}">${text}</text></g></g>`;
}
function stamp(t, a, b) {
  if (t < a || t > b) return '';
  const k = clamp((t - a) / 0.18), sc = 1.8 - 0.8 * E.out(k), o = Math.min(1, k * 2) * clamp((b - t) / 0.25);
  return `<g opacity="${o.toFixed(3)}" transform="translate(790,520) rotate(-14) scale(${sc.toFixed(3)})" font-family="${FONT}" text-anchor="middle">
    <circle r="100" fill="#fffaf0" stroke="#c0392b" stroke-width="10"/><circle r="82" fill="none" stroke="#c0392b" stroke-width="4"/>
    <text y="-6" font-size="34" font-weight="bold" fill="#c0392b">NOT YOUR</text><text y="34" font-size="40" font-weight="bold" fill="#c0392b">TASK</text></g>`;
}

// ---------------- 手機群組面板（畫面上方，不跟鏡頭）----------------
// 面板出現的時段（換日、看茶几、手機翻面時收起）
const PANEL = [[12.6, 37.0], [38.6, 46.0], [48.8, 50.5], [53.25, 57.0], [58.4, 61.6], [62.4, 63.8]];
const MSGS = [ // [出現秒, 誰, 文字]
  [12.65, 'Sam', "Can anyone cover Friday's report?"], [32.0, 'Sam', 'I got it 👍'],
  [38.65, 'Sam', 'Can someone take the 8 a.m. client call?'], [49.05, 'me', "Can't do 8, sorry!"], [53.3, 'Sam', 'No problem!'],
  [58.45, 'Sam', 'Karaoke Saturday? 🎤'], [61.05, 'me', "I'll pass. Have fun!"],
];
const DAY_START = [12, 38, 58, 999];
// 草稿：[開始打字, 打完, 清掉(或送出), 第幾稿, 內容]
const DRAFTS = [
  [14.0, 15.6, 19.0, 1, "I can't. I'm already behind."],
  [19.4, 20.8, 22.6, 2, "Sorry, I can't this week."],
  [22.8, 23.9, 26.4, 3, "So sorry!! I can't this week, sorry!"],
  [26.5, 27.4, 27.6, 4, "So sorry!! 🙂 I really can't this week…"],
  [27.7, 28.8, 37.0, 5, "Hi all! Hope you're well! So so sorry, I really…"],
  [48.85, 49.0, 49.05, 1, "Can't do 8, sorry!"],
  [60.5, 60.95, 61.05, 1, "I'll pass. Have fun!"],
];
function wrap(text, n) { const w = text.split(' '), out = ['']; for (const x of w) { if ((out[out.length - 1] + ' ' + x).trim().length > n) out.push(x); else out[out.length - 1] = (out[out.length - 1] + ' ' + x).trim(); } return out; }
function phoneTime(t) {
  const m = t < 26.4 ? 21 * 60 + 12 + Math.floor((t - 12) / 60) : t < 29.5 ? 21 * 60 + 12 + Math.round(track(t, [[26.4, 0], [29.5, 88, 'io']])) : 22 * 60 + 40 + Math.floor((t - 29.5) / 60);
  const hh = Math.floor(m / 60) % 12 || 12, mm = String(m % 60).padStart(2, '0');
  return t < 37 ? `${hh}:${mm} PM` : t < 58 ? '8:41 AM' : '6:15 PM';
}
function phonePanel(t) {
  const iv = PANEL.find(([a, b]) => t >= a && t < b); if (!iv) return '';
  const [a, b] = iv, k = clamp((t - a) / 0.3), out = clamp((b - t) / 0.2);
  const sc = E.back(k) * (0.85 + 0.15 * out), o = Math.min(1, k * 3) * out;
  const W = 660, H = 440, x0 = -W / 2, y0 = -H / 2;
  const day = DAY_START.findIndex(d => t < d) - 1;
  let s = `<g opacity="${o.toFixed(3)}" transform="translate(540,400) scale(${sc.toFixed(3)})" font-family="${FONT}">
    <rect x="${x0 + 10}" y="${y0 + 12}" width="${W}" height="${H}" rx="34" fill="${INK}" opacity=".18"/>
    <rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="34" fill="#fbf7ef" stroke="${INK}" stroke-width="6"/>
    <path d="M${x0 + 3},${y0 + 70} L${x0 + 3},${y0 + 34} Q${x0 + 3},${y0 + 3} ${x0 + 34},${y0 + 3} L${-x0 - 34},${y0 + 3} Q${-x0 - 3},${y0 + 3} ${-x0 - 3},${y0 + 34} L${-x0 - 3},${y0 + 70} Z" fill="#dfe8ee"/>
    <line x1="${x0}" y1="${y0 + 70}" x2="${-x0}" y2="${y0 + 70}" stroke="${INK}" stroke-width="4"/>
    <text x="${x0 + 30}" y="${y0 + 48}" font-size="30" font-weight="bold" fill="${INK}">Team chat</text>
    <text x="${-x0 - 30}" y="${y0 + 48}" font-size="28" fill="${INK}" text-anchor="end">${phoneTime(t)}</text>`;
  // 訊息：只顯示當天、已出現的，從上往下排
  let y = y0 + 96;
  for (const [mt, who, text] of MSGS) {
    if (mt > t || mt < DAY_START[day] || mt >= DAY_START[day + 1]) continue;
    const kk = clamp((t - mt) / 0.2), lines = wrap(text, 26), bh = 26 + lines.length * 36 + (who === 'me' ? 0 : 26);
    const bw = Math.max(...lines.map(l => l.length)) * 17 + 44, me = who === 'me';
    const bx = me ? -x0 - 24 - bw : x0 + 24;
    s += `<g opacity="${kk.toFixed(2)}" transform="translate(0,${((1 - kk) * 12).toFixed(1)})">
      <rect x="${bx}" y="${y}" width="${bw}" height="${bh}" rx="20" fill="${me ? '#f6e3a6' : '#e9e4dc'}" stroke="${INK}" stroke-width="4"/>`;
    if (!me) s += `<text x="${bx + 20}" y="${y + 30}" font-size="22" font-weight="bold" fill="#7a6a5e">${who}</text>`;
    lines.forEach((l, i) => { s += `<text x="${bx + 20}" y="${y + (me ? 44 : 66) + i * 36}" font-size="30" fill="${INK}">${esc(l)}</text>`; });
    s += '</g>'; y += bh + 14;
  }
  // 輸入框：草稿逐字打出、刪掉
  const dr = DRAFTS.find(d => t >= d[0] && t < d[2]);
  let typed = '';
  if (dr) { const n = Math.round(dr[4].length * clamp((t - dr[0]) / (dr[1] - dr[0]))); typed = [...dr[4]].slice(0, n).join(''); }
  if (typed.length > 30) typed = '…' + [...typed].slice(-29).join('');
  const caret = Math.floor(t * 2.5) % 2 === 0 ? '|' : '';
  s += `<rect x="${x0 + 22}" y="${-y0 - 82}" width="${W - 130}" height="60" rx="30" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <text x="${x0 + 46}" y="${-y0 - 42}" font-size="28" fill="${typed ? INK : '#a89a8c'}">${typed ? esc(typed) + caret : 'Message…'}</text>
    <circle cx="${-x0 - 54}" cy="${-y0 - 52}" r="30" fill="${C.scarf}" stroke="${INK}" stroke-width="4"/><path d="M${-x0 - 66},${-y0 - 52} l24,0 m-10,-10 l10,10 l-10,10" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  // 草稿計數（貼在面板右上角的小標籤）
  const cn = t >= 14.0 && t < 37 ? DRAFTS.filter(d => d[0] <= t && d[0] < 37).length : (between(t, 48.85, 50.5) || between(t, 60.5, 61.6)) ? 1 : 0;
  if (cn) {
    const lastStart = Math.max(...DRAFTS.filter(d => d[0] <= t).map(d => d[0])), p = 1 + 0.25 * (1 - clamp((t - lastStart) / 0.2));
    s += `<g transform="translate(${-x0 - 70},${y0 - 8}) rotate(6) scale(${p.toFixed(3)})"><rect x="-92" y="-30" width="184" height="56" rx="10" fill="${cn >= 3 ? '#e8846a' : C.scarf}" stroke="${INK}" stroke-width="5"/>
      <text y="10" font-size="32" font-weight="bold" fill="${INK}" text-anchor="middle">DRAFT ${cn}</text></g>`;
  }
  return s + '</g>';
}

// ---------------- 思考泡泡：左＝擔心（灰）、右＝冷靜（芥末黃）----------------
const BUBBLES = [ // [出現, 消失, 側, 文字, 大小]
  [17.4, 19.3, 'L', "Too short. They'll think you're mad.", 1], [20.9, 22.6, 'L', 'Add a sorry. Add two.', 1],
  [23.9, 26.4, 'L', "Add a smiley. No. That's weird.", 1],
  [39.9, 45.8, 'L', "Say no, and they'll stop liking you.", 1], [42.9, 45.8, 'R', "Wait. Whose job is that?", 1],
  [58.9, 60.4, 'L', "They'll think you're boring.", 0.72],
];
function bubbles(t) {
  let s = '';
  for (const [a, b, side, text, size] of BUBBLES) {
    if (t < a || t > b) continue;
    const k = clamp((t - a) / 0.3), out = clamp((b - t) / 0.2);
    // 冷靜的聲音出現後，擔心的泡泡變淡、縮小
    const dim = side === 'L' && t > 42.9 && a < 42.9 ? 1 - 0.55 * clamp((t - 42.9) / 0.4) : 1;
    const sc = E.back(k) * size * (0.85 + 0.15 * dim) * (0.7 + 0.3 * out), o = Math.min(1, k * 3) * out * dim;
    const L = side === 'L', cx = L ? 205 : 868, cy = 735, w = 350, lines = wrap(text, 13), h = 56 + lines.length * 50;
    const fill = L ? '#dedad5' : '#f6e3a6', edge = L ? INK : '#9a7400';
    s += `<g opacity="${o.toFixed(3)}" transform="translate(${cx},${cy}) scale(${sc.toFixed(3)})" font-family="${FONT}" text-anchor="middle">`;
    // 雲朵外形：圓角框＋邊緣小圓，尾巴三顆小泡泡指向小幕的頭
    for (let i = 0; i < 7; i++) { const ang = i / 7 * Math.PI * 2; s += `<circle cx="${(Math.cos(ang) * (w / 2 - 20)).toFixed(1)}" cy="${(Math.sin(ang) * (h / 2 - 10)).toFixed(1)}" r="40" fill="${fill}" stroke="${edge}" stroke-width="5"/>`; }
    s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.2}" fill="${fill}" stroke="${edge}" stroke-width="5"/>`;
    s += `<rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="${h / 2.4}" fill="${fill}"/>`;
    for (const [d, r] of [[0, 16], [1, 11], [2, 7]]) s += `<circle cx="${(L ? 1 : -1) * (w / 2 + 10 + d * 34)}" cy="${h / 2 + 10 + d * 22}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="4"/>`;
    lines.forEach((l, i) => { s += `<text y="${-((lines.length - 1) * 50) / 2 + i * 50 + 13}" font-size="38" font-weight="bold" fill="${INK}">${esc(l)}</text>`; });
    s += '</g>';
  }
  return s;
}

// ---------------- 茶几上的兩張便條（世界座標，跟鏡頭）----------------
function tableNote(x, y, rot, l1, l2, sc, col) {
  if (sc <= 0.01) return '';
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${sc.toFixed(3)})" font-family="${FONT}" text-anchor="middle">
    <rect x="-82" y="-50" width="164" height="100" fill="${col}" stroke="${INK}" stroke-width="4"/>
    <text y="-10" font-size="24" font-weight="bold" fill="${INK}">${l1}</text><text y="26" font-size="21" fill="${INK}">${l2}</text></g>`;
}
function notes(t) {
  return tableNote(112, 1352, -5, 'MINE:', 'say it kindly', E.back(clamp((t - 46.6) / 0.3)), C.note) +
    tableNote(318, 1360, 5, 'THEIRS:', 'how they feel', E.back(clamp((t - 47.4) / 0.3)), '#cfe3c4');
}

// ---------------- 小幕（坐在沙發上，抱著手機）----------------
const blinks = (t, list, lids) => { for (const b of list) { const d = Math.abs(t - b); if (d < 0.09) lids = Math.max(lids, 1 - d / 0.09); } return lids; };
function mu(t) {
  const phone = !(between(t, 50.5, 53.2) || between(t, 61.6, 62.4) || t >= 64.3);
  const y = 1048 + track(t, [[50.6, 0], [50.75, -46, 'out'], [50.95, 0, 'in'], [52.5, 0], [52.62, -62, 'out'], [52.85, 0, 'in'],
    [61.6, 0], [61.7, -18, 'out'], [61.85, 0, 'in']]);
  const sq = track(t, [[29.6, 0], [29.9, -0.04, 'io'], [30.2, 0.02, 'io'], [30.5, 0, 'io'],
    [35.0, 0], [35.5, 0.07, 'io'], [37.0, 0.07],
    [37.4, 0], [50.6, 0], [50.95, 0], [51.02, 0.12, 'out'], [51.3, 0, 'io'], [52.5, 0], [52.6, -0.1, 'out'], [52.85, 0], [52.92, 0.12, 'out'], [53.2, 0, 'io'],
    [61.85, 0], [61.9, 0.06, 'out'], [62.1, 0, 'io'],
    [64.3, 0], [64.8, -0.08, 'io'], [65.6, -0.08], [66.0, 0.04, 'io'], [66.4, 0, 'io']]) + Math.sin(t * 2.3) * 0.012;
  const rot = track(t, [[0, -6], [35.0, -6], [35.6, -11, 'io'], [37.0, -11], [37.4, -6],
    [55.0, -6], [55.3, -2, 'out'], [56.6, -2], [57.0, -6, 'io'], [70.6, -6], [70.9, 0, 'out'], [71.3, -6, 'io']]);
  // 視線：+ 看右下的手機／右邊泡泡；- 看左邊泡泡／茶几；0 看鏡頭
  const look = track(t, [[0, 0.4], [17.3, 0.4], [17.5, -1, 'out'], [19.2, -1], [19.4, 0.4, 'io'], [20.9, 0.4], [21.0, -1, 'out'], [22.5, -1], [22.7, 0.4, 'io'],
    [23.9, 0.4], [24.0, -1, 'out'], [26.3, -1], [26.5, 0.4, 'io'], [29.5, 0.4], [30.0, 0, 'io'], [31.9, 0], [32.1, 0.4, 'out'],
    [39.9, 0.4], [40.0, -1, 'out'], [42.9, -1], [43.05, 1, 'out'], [45.9, 1], [46.4, -0.8, 'io'], [48.6, -0.8], [48.9, 0.4, 'io'],
    [52.6, 0], [53.4, 0.4, 'io'], [55.0, 0.4], [55.25, -0.9, 'out'], [55.7, -0.9], [55.95, 0.6, 'out'], [56.4, 0.6], [56.6, 0, 'io'],
    [58.4, 0.4], [58.9, -1, 'out'], [60.3, -1], [60.5, 0.4, 'io'], [63.8, 0.4], [64.0, 0, 'io'],
    [72.5, 0], [72.9, -0.8, 'io'], [75.8, -0.8], [76.2, 0, 'io']]);
  let lids = track(t, [[0, 0.5], [12.6, 0.5], [12.75, 0.1, 'out'], [16.0, 0.3, 'io'], [29.0, 0.42, 'io'],
    [30.0, 0.25, 'io'], [32.0, 0.25], [32.1, 0, 'out'], [34.6, 0], [35.2, 0.62, 'io'], [37.2, 0.62], [37.4, 0.45],
    [38.6, 0.45], [38.7, 0.15, 'out'], [42.9, 0.15], [43.05, 0, 'out'], [45.8, 0], [46.2, 0.2, 'io'],
    [52.5, 0.2], [52.55, 0, 'out'], [55.9, 0], [56.6, 0.15, 'io'], [58.4, 0.3], [62.4, 0.25], [64.3, 0.25], [64.6, 1, 'io'], [65.9, 1], [66.2, 0.25, 'io'],
    [70.9, 0.25], [71.0, 0, 'out'], [71.6, 0.25, 'io'], [84.3, 0.25], [84.6, 0, 'io']]);
  lids = blinks(t, [3.2, 9.4, 16.6, 27.2, 41.6, 47.9, 57.6, 63.0, 68.6, 74.4, 79.2, 82.6, 86.4, 90.2], lids);
  const flip = track(t, [[64.3, 0], [64.8, 156, 'out'], [65.6, 156], [66.1, 0, 'io']]);
  const flipR = Math.max(flip, track(t, [[50.35, 0], [50.5, 70, 'out'], [50.65, 0, 'io'], [61.45, 0], [61.6, 70, 'out'], [61.75, 0, 'io']]));
  const tail = track(t, [[51.0, 0], [51.1, 12, 'out'], [51.6, 0, 'io'], [52.9, 0], [53.0, 14, 'out'], [53.6, 0, 'io']]);
  return { x: 352, y, s: 0.62, pose: 'sit', sink: 1, rot, lids, look, squash: sq, phone, flipL: flip, flipR, tail, mouth: mouthAt(t) };
}

// ---------------- 鏡頭 ----------------
const WIDE = { cx: 420, cy: 960, z: 1.3 }, MU = { cx: 352, cy: 820, z: 1.9 }, TABLE = { cx: 285, cy: 1070, z: 1.45 };
const CAMK = [[0, WIDE], [5.0, WIDE], [6.4, MU], [46.0, MU], [46.6, TABLE], [48.3, TABLE], [48.8, MU], [66.8, MU], [67.4, WIDE],
  [72.3, WIDE], [72.9, TABLE], [76.0, TABLE], [76.6, WIDE], [84.3, WIDE], [85.3, MU], [88.0, MU], [88.6, WIDE]];
function cam(t) {
  const o = {};
  for (const key of ['cx', 'cy', 'z']) o[key] = track(t, CAMK.map(([tt, c]) => [tt, c[key]]));
  return o;
}

function overlays(t) {
  let s = '';
  s += card(t, 1.0, 4.8, `<text y="-18" font-size="60" font-weight="bold" fill="${INK}">The Courage</text><text y="56" font-size="60" font-weight="bold" fill="${INK}">to Be Disliked</text>`, 640, 240, 330);
  const hook = `<text y="-28" font-size="54" fill="${INK}">Is it your job to make</text><text y="52" font-size="62" font-weight="bold" fill="${INK}">everyone like you?</text>`;
  s += card(t, 6.5, 11.4, hook, 760, 250, 330);
  s += wipe(t, 11.6, 12.6, 'DAY 1') + tag(t, 12.6, 15.5, 'DAY 1 · 9:12 PM');
  s += wipe(t, 37.0, 38.4, 'DAY 2') + tag(t, 38.4, 41.0, 'DAY 2');
  s += wipe(t, 57.0, 58.3, 'DAY 3') + tag(t, 58.3, 60.6, 'DAY 3');
  s += card(t, 67.0, 71.6, hook, 760, 250, 330) + stamp(t, 71.0, 72.3);
  const k9 = clamp((t - 80.5) / 0.25);
  s += card(t, 76.5, 84.2, `
    <text y="-108" font-size="68" font-weight="bold" fill="${INK}">Separating Tasks</text>
    <text y="-26" font-size="44" fill="${INK}"><tspan font-weight="bold">Yours:</tspan> what you say</text>
    <text y="34" font-size="44" fill="${INK}"><tspan font-weight="bold">Theirs:</tspan> how they take it</text>
    <text y="${108 + (1 - k9) * 10}" font-size="46" font-weight="bold" fill="#b88a00" opacity="${k9.toFixed(2)}">Whose task is this?</text>
    <text y="160" font-size="28" fill="${INK}" opacity=".6">— The Courage to Be Disliked</text>`, 860, 400, 360);
  s += card(t, 88.3, DUR + 1, `
    <text y="-58" font-size="92" font-weight="bold" fill="${INK}">日常讀一幕</text>
    <text y="16" font-size="40" fill="${INK}">The Courage to Be Disliked</text>
    <text y="92" font-size="40" fill="#b88a00" font-weight="bold">Comment: first draft only ✍</text>`, 820, 320, 330, -1.5);
  return s;
}

function svgAt(fi) {
  const t = fi / FPS;
  return frame({
    roomOpts: { time: t < 37 ? [21, 12] : t < 58 ? [8, 41] : [18, 15], note: null }, peng: mu(t), pengBehindSofa: true,
    extra: notes(t), cam: cam(t), overlay: bubbles(t) + phonePanel(t) + subtitle(t) + overlays(t),
    seed: 7 + (Math.floor(fi / 4) % 3) * 5, front: { steam: t * 3 },
  });
}

// ---------------- 音效事件 ----------------
function events() {
  const ev = [];
  for (const [mt] of MSGS) if (!MSGS.find(m => m[0] === mt && m[1] === 'me')) ev.push(['buzz', mt - 0.05], ['msgpop', mt]);
  ev.push(['buzzmuffled', 52.45]);
  for (const d of DRAFTS) ev.push(['typing', d[0], d[1]]);
  for (const tt of [19.0, 22.6, 26.4, 27.6]) ev.push(['delete', tt]);
  ev.push(['send', 49.0], ['send', 61.0], ['ffticks', 26.4, 29.5]);
  for (const [a, , side] of BUBBLES) ev.push([side === 'L' ? 'worrypop' : 'calmpop', a]);
  ev.push(['notepop', 46.6], ['notepop', 47.4]);
  ev.push(['phonedown', 50.5], ['hopair', 50.62], ['poof', 50.95], ['hopair', 52.52], ['poof', 52.85], ['phonedown', 61.6], ['tap', 62.4], ['stretch', 64.7], ['yawn', 64.9]);
  for (const tt of [1.0, 6.5, 67.0, 76.5]) ev.push(['cardpop', tt]);
  ev.push(['page', 11.6], ['page', 37.0], ['page', 57.0], ['tagpop', 12.6], ['tagpop', 38.4], ['tagpop', 58.3]);
  ev.push(['zoom', 46.0], ['zoom', 72.3], ['stamp', 71.0], ['subpop', 80.5], ['endchime', 88.3]);
  return { dur: DUR, events: ev, vo: VO };
}

if (require.main === module) (async () => {
  fs.writeFileSync(path.join(__dirname, 'events.json'), JSON.stringify(events(), null, 1));
  if (process.argv[2] === 'events') return;
  const out = process.argv[2], only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
  fs.mkdirSync(out, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const t0 = Date.now();
  for (let i = 0; i < NF; i++) {
    if (only && !only.includes(i)) continue;
    await page.setContent(`<html><body style="margin:0">${svgAt(i)}</body></html>`);
    await page.screenshot({ path: path.join(out, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  console.log('frames', only ? only.length : NF, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await browser.close();
})();
