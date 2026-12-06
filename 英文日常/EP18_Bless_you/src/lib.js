// 共用的緩動與關鍵影格工具（與原專案 opening.js 相同的寫法）
const E = {
  lin: x => x,
  io: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  back: x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
};
// keys: [[秒, 值, 進入這個關鍵影格的緩動], ...]
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const k = (t - t0) / (t1 - t0); return v0 + (v1 - v0) * E[e](k); }
  }
  return keys[keys.length - 1][1];
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
module.exports = { E, track, clamp };
