/* 火车版：窗外的风景、行车和声音。S 是火车在轨道上的位置（像素），所有东西都由它算出来。 */
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)');
const cv = $('out'), g = cv.getContext('2d'), LAST = STOPS.length - 1, END = STOPS[LAST].x;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const hash = (n, k = 0) => { const s = Math.sin(n * 127.1 + k * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
const HEI = '"Rail Hei","Microsoft YaHei","PingFang SC",sans-serif';
let W = 0, H = 0, S = calm.matches ? 0 : -1500, V = 0, A = 0, ride = null, cur = -1, drag = null, now = 0;

/* ---------- 路上的时间和地貌：按站点插值 ---------- */
const unit = x => { if (x <= 0) return x / 1500; for (let i = 1; i <= LAST; i++) if (x < STOPS[i].x) return i - 1 + (x - STOPS[i - 1].x) / (STOPS[i].x - STOPS[i - 1].x); return LAST + (x - END) / 1500; };
const along = (list, u) => { u = clamp(u, 0, LAST); const i = Math.min(LAST - 1, Math.floor(u)); return lerp(list[i], list[i + 1], u - i); };
const HOUR = [5.7, 7.2, 8.4, 9.6, 11, 12.4, 14, 16, 18.5, 19.7, 22];
const SEA  = [1, 1, .55, 0, 0, 0, 0, 0, 0, 0, 0];
const TREE = [.25, .35, .7, .9, .6, .8, .9, .7, .5, .25, .08];
const HOME = [.12, .25, .3, .2, .55, .3, .25, .3, .5, .75, 0];
const CITY = [0, 0, 0, 0, .1, 0, 0, 0, .3, .55, 1];
const winter = u => smooth((u - 7.08) / .14) * (1 - smooth((u - 7.66) / .16));
const TUNNEL = [7.40, 7.53].map(u => lerp(STOPS[7].x, STOPS[8].x, u - 7));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SKY = [ // 时刻：天顶 中间 天边 远山 近山 地面 太阳
  [5.2,'#33508a','#d98a8e','#ffd29a','#8d7f9f','#5b6a86','#40605c','#fff0c4'],
  [7.4,'#4f97cf','#a6d3df','#ffe9c2','#93abc0','#6f9f92','#58935e','#fff6d6'],
  [11,'#2f86d0','#7fc4ea','#d6f0f0','#88aecd','#63a878','#4f9a50','#ffffff'],
  [15,'#3f90cf','#a5d4dc','#f6eac2','#8fa9c0','#7ea25e','#6c9340','#fff3c0'],
  [17.4,'#4a6fb0','#eaa37e','#ffd27a','#97839f','#7a7257','#5e6237','#ffe08a'],
  [18.7,'#36397e','#d95f78','#ffae5a','#74507f','#523f63','#3a3450','#ffd07a'],
  [19.9,'#1a2560','#5a4a90','#d67f8a','#3b3b72','#2a2d5a','#1e2341','#fff'],
  [22,'#060c26','#142150','#3a4a7e','#1b2654','#131b3e','#0b1230','#f3f1dc'],
].map(r => [r[0], ...r.slice(1).map(rgb)]);
function palette(h) { let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])); return a.slice(1).map((c, k) => c.map((v, j) => lerp(v, b[k + 1][j], t))); }
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const WHITE = [240, 246, 250], BLACK = [8, 10, 18];

const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
// 一层景物：f 是跟着车走的快慢，i 是格子编号，at 是火车开到哪里时它在窗子正中
function cells(f, size, fn) { const o = S * f, a = Math.floor((o - W / 2) / size) - 2, b = Math.ceil((o + W / 2) / size) + 1; for (let i = a; i <= b; i++) fn(i, i * size - o + W / 2, i * size / f); }
function ridge(f, step, base, amp, col, k, snow = 0) {
  const o = S * f, a = Math.floor((o - W / 2) / step) - 1, b = Math.ceil((o + W / 2) / step) + 1, pts = [];
  for (let i = a; i <= b; i++) pts.push([(i + (hash(i, k + 1) - .5) * .5) * step - o + W / 2, base - amp * (i % 2 ? .5 + .5 * hash(i, k) : .3 * hash(i, k)), i % 2]);
  g.beginPath(); g.moveTo(pts[0][0], H); g.lineTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) { const [x0, y0, p0] = pts[i - 1], [x1, y1, p1] = pts[i], w = x1 - x0; g.bezierCurveTo(x0 + w * (p0 ? .16 : .5), y0, x1 - w * (p1 ? .16 : .5), y1, x1, y1); }
  g.lineTo(pts[pts.length - 1][0], H); g.closePath(); g.fillStyle = col; g.fill();
  if (snow > .02) { g.save(); g.clip(); g.globalAlpha = snow; for (const [x, y, p] of pts) if (p) poly('#f2f7fb', x - step * .5, y - 40, x + step * .5, y - 40, x + step * .34, y + amp * .3, x + step * .14, y + amp * .17, x, y + amp * .36, x - step * .16, y + amp * .16, x - step * .32, y + amp * .3); g.restore(); }
}

function scene() {
  const u = unit(S), hour = along(HOUR, u), P = palette(hour), [top, mid, low, far, hill, land, sun] = P, dark = smooth((hour - 17.6) / 3.2), snow = winter(u), hz = H * .6, k = H / 560;
  const inside = smooth((S - TUNNEL[0]) / 400) * (1 - smooth((S - TUNNEL[1]) / 400)); document.documentElement.style.setProperty('--night', Math.max(dark, inside).toFixed(2));
  const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, css(top)); sky.addColorStop(.55, css(mid)); sky.addColorStop(1, css(low)); g.fillStyle = sky; g.fillRect(0, 0, W, H);

  // 星星、太阳、月亮
  if (dark > .5) for (let i = 0; i < 110; i++) { const t = .55 + .45 * Math.sin(now * 1.3 + i * 2); rect(hash(i, 1) * W, hash(i, 2) * hz * .8, hash(i, 3) > .85 ? 2.4 : 1.4, hash(i, 3) > .85 ? 2.4 : 1.4, `rgba(255,250,225,${(dark - .5) * 1.7 * t})`); }
  const day = (hour - 5.3) / 13.7, sx = W * lerp(.66, .3, clamp(day)), sy = hz - Math.sin(clamp(day, 0, 1.03) * Math.PI) * hz * .92 - 6 * k;
  const orb = (x, y, r, c, a) => { for (const [m, o] of [[3.4, .1], [2.2, .16], [1.5, .22], [1, 1]]) { g.fillStyle = css(c, o * a); g.beginPath(); g.arc(x, y, r * m, 0, 7); g.fill(); } };
  if (day < 1.06) orb(sx, sy, 34 * k * (1 + .5 * Math.abs(day - .5)), sun, 1);
  if (hour > 19.8) { const a = smooth((hour - 19.8) / 1.2), mx = W * .74, my = hz * lerp(.6, .27, a); orb(mx, my, 25 * k, sun, a); }

  // 云：几条平底的长条
  cells(.02, 330, (i, x) => { if (hash(i, 4) < .3) return; const y = hz * (.12 + .5 * hash(i, 5)), w = (110 + 190 * hash(i, 6)) * k, c = css(mix(low, WHITE, .55 * (1 - dark)), .75 * (1 - dark * .75));
    g.fillStyle = c; g.beginPath(); for (const [dx, dy, s] of [[0, 0, 1], [.18, -.055, .5], [.5, .05, .62]]) g.roundRect(x + w * dx, y + w * dy, w * s, w * .07, w * .035); g.fill(); });

  ridge(.035, 150 * k, hz + 8, 190 * k, css(mix(mix(far, low, .42), WHITE, snow * .35)), 11, snow);
  ridge(.07, 125 * k, hz + 10, 105 * k, css(mix(far, WHITE, snow * .3)), 23, snow);

  // 远处的楼
  cells(.13, 46 * k, (i, x, at) => { const c = along(CITY, unit(at)); if (hash(i, 31) > c * 1.15) return; tower(x, hz + 30, (34 + 16 * hash(i, 32)) * k, (60 + 175 * hash(i, 33)) * k * (.45 + c * .65), mix(far, land, .35), dark, i, 5 * k); });

  const seaAt = along(SEA, u);
  // 地面
  const ground = mix(land, WHITE, snow * .82), field = g.createLinearGradient(0, hz, 0, H); field.addColorStop(0, css(mix(mix(hill, low, .22), WHITE, snow * .7))); field.addColorStop(1, css(ground)); g.fillStyle = field; g.fillRect(0, hz, W, H - hz);
  // 海：右边界跟着车走，开过去就到了陆地
  if (seaAt > 0) sea(hz, P, sx, sy, k, day);
  if (seaAt < 1) {
    g.save(); g.globalAlpha = 1;
    // 田垄
    cells(.3, 150 * k, (i, x, at) => { if (along(SEA, unit(at)) > .05) return; const y = hz + (26 + 62 * hash(i, 41)) * k, w = (170 + 160 * hash(i, 42)) * k, t = hash(i, 43); poly(css(mix(mix(hill, t > .6 ? [232, 190, 80] : land, .35 + .3 * t), WHITE, snow * .85), .8 * (1 - dark * .55)), x, y, x + w, y - 5 * k, x + w * 1.25, y + 21 * k, x - w * .12, y + 26 * k); });
    ridge(.2, 190 * k, hz + 22 * k, 40 * k * (1 - seaAt), css(mix(mix(hill, land, .3), WHITE, snow * .72), 1 - seaAt), 37);
    g.restore();
  }
  // 近一点的楼；最后一站的楼顶挂着收藏的名字
  for (const [f, row, n0, n1] of [[.24, 0, 0, 7], [.36, 1, 7, 15]]) {
    const size = (row ? 178 : 150) * k, home = Math.round(END * f / size) - (row ? 4 : 3);
    cells(f, size, (i, x, at) => { const c = along(CITY, unit(at)), n = i - home + n0, sign = n >= n0 && n < n1 ? STOPS[LAST].repos[n] : null; if (!sign && hash(i, 51 + row) > c * .95) return;
      const w = size * (.66 + .16 * hash(i, 52)), h = (row ? 92 + 100 * hash(i, 53) : 170 + 90 * hash(i, 53)) * k * (.5 + .5 * c), base = hz + (row ? 74 : 44) * k; tower(x, base, w, h, mix(hill, land, row ? .85 : .4), dark, i + row * 99, (row ? 9 : 7) * k); if (sign) neon(sign.name, x + w / 2, base - h, w, n, k, dark); });
  }
  // 房子和树
  cells(.42, 128 * k, (i, x, at) => { const uu = unit(at), y = hz + (62 + 26 * hash(i, 61)) * k; if (along(SEA, uu) > .3 && hash(i, 60) < .8) return; if (hash(i, 62) < along(HOME, uu)) house(x, y, (40 + 24 * hash(i, 63)) * k, hash(i, 64), P, dark, snow); });
  cells(.55, 74 * k, (i, x, at) => { const uu = unit(at); if (hash(i, 71) > along(TREE, uu) || along(SEA, uu) > .6) return; tree(x + 40 * hash(i, 72), hz + (96 + 34 * hash(i, 73)) * k, (38 + 36 * hash(i, 74)) * k, hash(i, 75), P, dark, winter(uu)); });

  // 路基、电线杆、电线
  rect(0, H * .885, W, H, css(mix(mix(land, [96, 88, 78], .45), WHITE, snow * .7))); rect(0, H * .885, W, 3 * k, css(mix(land, BLACK, .25), .5));
  const pole = 620 * k, blur = Math.min(60, Math.abs(V) * .012); let last = null;
  g.strokeStyle = css(mix(land, BLACK, .55), .85); g.lineWidth = 1.6 * k;
  const near = i => STOPS.some(s => Math.abs(i * pole - s.x) < 760 * k);
  cells(1, pole, (i, x) => { const y = H * .115; if (last !== null && !near(i) && !near(i - 1)) { g.beginPath(); for (const d of [0, 17 * k]) { g.moveTo(last, y + d); g.quadraticCurveTo((last + x) / 2, y + d + 74 * k, x, y + d); } g.stroke(); } last = x; });
  cells(1, pole, (i, x) => { if (near(i)) return; const c = css(mix(land, BLACK, .5), 1 - blur / 110); rect(x - 5 * k - blur / 2, H * .07, 10 * k + blur, H, c); rect(x - 34 * k, H * .115 - 5 * k, 68 * k + blur, 7 * k, c); });
  // 贴着窗的草，开快了就拉成线
  cells(1.5, 34 * k, (i, x) => { const h = (10 + 26 * hash(i, 81)) * k, w = (22 + Math.abs(V) * .06) * k; poly(css(mix(mix(land, BLACK, .3), WHITE, snow * .75), .95), x - w / 2, H, x - w * .1, H - h, x + w * .35, H - h * .7, x + w, H); });

  if (snow > .02) for (let i = 0; i < 130; i++) { const z = .4 + hash(i, 91), x = ((hash(i, 92) * W * 1.3 - S * z * .8 + Math.sin(now + i) * 14) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * .15, y = (hash(i, 93) * H + now * 60 * z) % H; rect(x, y, (3 + Math.abs(V) * .008) * z * k, 3 * z * k, `rgba(255,255,255,${snow * .85})`); }
  STOPS.forEach((s, i) => { const x = s.x - S + W / 2; if (Math.abs(x - W / 2) < W / 2 + 780 * k) platform(s, i, x, k, dark, P); });
  tunnel(k); glass(dark, k);
}

function tower(x, base, w, h, col, dark, id, cell) {
  rect(x, base - h, w, h + 80, css(col)); rect(x + w * .72, base - h, w * .28, h + 80, css(mix(col, BLACK, .22)));
  if (hash(id, 7) > .6) rect(x + w * .3, base - h - w * .22, w * .09, w * .22, css(col));
  const cols = Math.max(2, Math.floor(w / (cell * 1.75))), px = w / cols, lit = .16 + dark * .42;
  for (let r = 1; r * cell * 1.9 < h - 2; r++) for (let c = 0; c < cols; c++) { const on = hash(id * 31 + r * 7, c) < lit; if (!on && dark > .55) continue;
    rect(x + c * px + px * .22, base - h + r * cell * 1.9 - cell * .8, px * .56, cell, on && dark > .25 ? `rgba(255,${200 + 40 * hash(id, r) | 0},${120 + 60 * hash(c, r) | 0},${.35 + dark * .6})` : css(mix(col, WHITE, .3), .55)); }
}
const NEON = ['#ff5d6c', '#ffc94a', '#5fe0c0', '#6db8ff', '#ff8ad0', '#ff9547', '#b7f06a'];
function neon(name, x, y, w, n, k, dark) {
  let z = 17 * k; g.font = `700 ${z}px ${HEI}`; let tw = g.measureText(name).width; const max = w * 1.12; if (tw > max) { z *= max / tw; tw = max; } z = Math.max(z, 9); g.font = `700 ${z}px ${HEI}`; tw = g.measureText(name).width;
  const c = NEON[n % NEON.length], h = z * 1.75, bx = x - tw / 2 - z * .55, by = y - h - 7 * k; rect(x - w * .3, y - 8 * k, 3 * k, 9 * k, '#0a0f26'); rect(x + w * .3, y - 8 * k, 3 * k, 9 * k, '#0a0f26');
  rect(bx, by, tw + z * 1.1, h, '#0d1230'); g.strokeStyle = c; g.lineWidth = 1.6 * k; g.strokeRect(bx, by, tw + z * 1.1, h);
  g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = calm.matches || Math.sin(now * 1.1 + n * 9) > -.97 ? 1 : .35; g.fillText(name, x, by + h * .53); g.globalAlpha = .13 * dark; g.fillRect(bx - 8 * k, by - 8 * k, tw + z * 1.1 + 16 * k, h + 16 * k); g.globalAlpha = 1;
}
function house(x, y, s, t, P, dark, snow) {
  const wall = mix([[238, 226, 200], [222, 198, 170], [226, 232, 232]][t * 3 | 0], P[5], .12 + dark * .72), roof = mix(mix([[178, 74, 54], [82, 96, 112], [140, 88, 60]][t * 7 % 3 | 0], P[5], .1 + dark * .7), WHITE, snow * .9), w = s * 1.5;
  rect(x, y - s * .62, w, s * .62, css(wall)); rect(x + w * .7, y - s * .62, w * .3, s * .62, css(mix(wall, BLACK, .16)));
  poly(css(roof), x - s * .12, y - s * .6, x + s * .24, y - s * 1.02, x + w * .84, y - s * 1.02, x + w + s * .12, y - s * .6); rect(x + w * .64, y - s * 1.16, s * .13, s * .28, css(mix(roof, BLACK, .2)));
  const l = dark > .25 ? css([255, 214, 128]) : css(mix(P[1], BLACK, .4)); rect(x + w * .14, y - s * .42, s * .2, s * .2, l); rect(x + w * .4, y - s * .42, s * .2, s * .2, l); rect(x + w * .76, y - s * .4, s * .18, s * .4, css(mix(wall, BLACK, .45)));
}
function tree(x, y, s, t, P, dark, snow) {
  const c = mix(mix(P[4], [40, 104, 62], .5 * (1 - dark)), BLACK, .12), hi = mix(mix(c, P[6], .2 * (1 - dark * .7)), WHITE, snow * .85); rect(x - s * .045, y - s * .4, s * .09, s * .42, css(mix(c, [70, 48, 36], .6)));
  if (t > .55) for (const [d, w] of [[0, .33], [.24, .27], [.46, .2]]) { poly(css(c), x - s * w, y - s * (.22 + d), x, y - s * (.62 + d), x + s * w, y - s * (.22 + d)); poly(css(hi), x - s * w, y - s * (.22 + d), x, y - s * (.62 + d), x - s * w * .12, y - s * (.26 + d)); }
  else { g.fillStyle = css(c); g.beginPath(); g.arc(x, y - s * .66, s * .33, 0, 7); g.arc(x + s * .23, y - s * .5, s * .23, 0, 7); g.arc(x - s * .24, y - s * .48, s * .22, 0, 7); g.fill(); g.fillStyle = css(hi); g.beginPath(); g.arc(x - s * .1, y - s * .75, s * .19, 0, 7); g.arc(x - s * .27, y - s * .54, s * .13, 0, 7); g.fill(); }
}
function sea(hz, P, sx, sy, k, day) {
  const shore = lerp(STOPS[2].x, STOPS[3].x, .1), edge = (shore - S) * .3 + W * .7, [top, mid, low, far, , land, sun] = P; if (edge < -200) return;
  g.save(); g.beginPath(); g.moveTo(0, hz); g.lineTo(edge, hz); g.bezierCurveTo(edge - 60 * k, hz + 40 * k, edge - 260 * k, hz + 80 * k, edge - 420 * k, H * .885); g.lineTo(0, H * .885); g.closePath(); g.clip();
  const w = g.createLinearGradient(0, hz, 0, H * .9); w.addColorStop(0, css(mix(mid, low, .35))); w.addColorStop(1, css(mix(top, [22, 74, 104], .5))); g.fillStyle = w; g.fillRect(0, hz, W, H);
  // 岛和帆
  cells(.06, 420 * k, (i, x) => { const s = (60 + 100 * hash(i, 101)) * k; g.fillStyle = css(mix(far, low, .18)); g.beginPath(); g.moveTo(x, hz + 2); g.bezierCurveTo(x + s * .3, hz - s * .45, x + s * .6, hz - s * .5, x + s, hz - s * .2); g.quadraticCurveTo(x + s * 1.3, hz - s * .1, x + s * 1.6, hz + 2); g.fill(); });
  cells(.16, 520 * k, (i, x) => { const y = hz + (30 + 34 * hash(i, 103)) * k, s = (24 + 14 * hash(i, 104)) * k; poly('#fffaf0', x, y - s * .15, x, y - s * 1.5, x + s * .75, y - s * .15); poly(css(sun), x - s * .1, y - s * .15, x - s * .1, y - s * 1.2, x - s * .55, y - s * .15); poly(css(mix(top, BLACK, .4)), x - s * .7, y - s * .06, x + s * .9, y - s * .06, x + s * .6, y + s * .22, x - s * .45, y + s * .22); });
  for (let r = 0; r < 26; r++) { const v = r / 26, y = hz + 3 + v * v * (H * .3), th = (1 + 3.4 * v) * k; // 波光
    for (let i = 0; i < 9; i++) { const x = ((hash(r, i) * W * 1.4 - S * (.05 + v * .3)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2, l = (22 + 90 * hash(i, r)) * (.3 + v) * k; rect(x, y, l, th * .7, css(mix(mid, WHITE, .45), .38)); }
    const l = (30 + 120 * v + 26 * Math.sin(now * 2.1 + r * 1.9)) * k * (1 + Math.abs(day - .3)); g.fillStyle = css(sun, .8 - v * .4); g.fillRect(sx - l / 2 + Math.sin(r * 5.3 + now) * 7 * k, y, l, th); }
  g.restore();
  if (edge < W + 500 * k) { g.strokeStyle = css(mix([250, 232, 190], land, .15)); g.lineWidth = 9 * k; g.beginPath(); g.moveTo(edge, hz); g.bezierCurveTo(edge - 60 * k, hz + 40 * k, edge - 260 * k, hz + 80 * k, edge - 420 * k, H * .885); g.stroke(); }
}
function platform(s, i, x, k, dark, P) {
  const w = 720 * k, y = H * .86, wide = Math.min(W * .62, 400 * k), h = wide * .47, cy = H * .8 - h, lit = c => css(mix(c, P[5], dark * .28));
  const col = mix([64, 104, 92], BLACK, .1 + dark * .35);
  for (const q of [-680, -350, 350, 680]) { const px = x + q * k; rect(px - 7 * k, H * .09, 14 * k, H, css(col)); rect(px + 2 * k, H * .09, 5 * k, H, css(mix(col, BLACK, .3))); poly(css(col), px - 44 * k, H * .1, px + 44 * k, H * .1, px + 7 * k, H * .1 + 40 * k, px - 7 * k, H * .1 + 40 * k); }
  poly(css(mix(col, BLACK, .35)), x - w, 0, x + w, 0, x + w + 30 * k, H * .075, x - w - 30 * k, H * .075); rect(x - w - 30 * k, H * .075, 2 * w + 60 * k, 16 * k, css(mix([236, 226, 200], P[5], dark * .55)));
  if (dark > .2) for (let q = -3; q < 3; q++) { const lx = x + (q + .5) * 224 * k; rect(lx - 34 * k, H * .075 + 16 * k, 68 * k, 6 * k, '#fff3cf'); poly(`rgba(255,236,180,${dark * .045})`, lx - 34 * k, H * .1, lx + 34 * k, H * .1, lx + 120 * k, y, lx - 120 * k, y); }
  rect(x - w, y, 2 * w, H, lit([176, 172, 160])); rect(x - w, y + 12 * k, 2 * w, 9 * k, lit([242, 182, 50])); rect(x - w, y + 34 * k, 2 * w, H, lit([128, 126, 120]));
  // 站牌
  for (const d of [-.36, .36]) rect(x + wide * d - 5 * k, cy, 10 * k, y - cy, css(mix([88, 98, 96], BLACK, dark * .35)));
  poly('rgba(0,0,0,.18)', x - wide / 2 + 8 * k, cy + 9 * k, x + wide / 2 + 8 * k, cy + 9 * k, x + wide / 2 + 8 * k, cy + h + 9 * k, x - wide / 2 + 8 * k, cy + h + 9 * k);
  rect(x - wide / 2, cy, wide, h, '#fbfbf5'); rect(x - wide / 2, cy + h * .74, wide, h * .26, '#1d5f9f');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17201c'; g.font = `900 ${h * .37}px ${HEI}`; g.fillText([...s.name].join(s.name.length < 3 ? '\u2002' : ''), x, cy + h * .3); g.font = `500 ${h * .12}px ${HEI}`; g.fillText(s.py, x, cy + h * .605);
  g.fillStyle = '#fff'; g.font = `500 ${h * .125}px ${HEI}`; g.textAlign = 'left'; if (i) g.fillText('← ' + STOPS[i - 1].name, x - wide * .46, cy + h * .88); g.textAlign = 'right'; g.fillText(i < LAST ? STOPS[i + 1].name + ' →' : '终点', x + wide * .46, cy + h * .88);
}
function tunnel(k) {
  const a = TUNNEL[0] - S + W / 2, b = TUNNEL[1] - S + W / 2; if (a > W + 200 || b < -200) return;
  rect(a, 0, b - a, H, '#0a0c11'); for (const [x, d] of [[a, -1], [b, 1]]) { rect(Math.min(x, x + d * 90 * k), 0, 90 * k, H, '#8d9298'); for (let y = 0; y < H; y += 46 * k) rect(Math.min(x, x + d * 90 * k), y, 90 * k, 3 * k, '#646a72'); }
  cells(1, 540 * k, (i, x) => { if (x > a + 60 && x < b - 60) { const w = 26 * k + Math.abs(V) * .1; rect(x - w / 2, H * .3, w, 9 * k, '#ffcf73'); rect(x - w, H * .3 - 8 * k, w * 2, 25 * k, 'rgba(255,190,90,.12)'); } });
}
// 外面黑的时候，玻璃上能看见自己：头像那四个方块
function glass(dark, k) {
  const inT = smooth((S - TUNNEL[0]) / 260) * (1 - smooth((S - TUNNEL[1]) / 260)), a = inT * .5; g.fillStyle = 'rgba(255,255,255,.05)'; poly('rgba(255,255,255,.055)', W * .2, 0, W * .36, 0, W * .2, H, W * .04, H); poly('rgba(255,255,255,.045)', W * .4, 0, W * .44, 0, W * .28, H, W * .24, H);
  if (a < .01) return; const s = Math.min(W, H) * .115, cx = W * .5, cy = H * .5, blink = now % 4 > 3.85 ? .12 : 1; g.fillStyle = `rgba(150,226,226,${a})`;
  for (const [x, y, e] of [[2, 0], [0, 2, 1], [4, 2, 1], [2, 4]]) { const h = e ? s * blink : s; g.fillRect(cx + (x - 2.5) * s, cy + (y - 2.5) * s + (s - h) / 2, s, h); }
}

/* ---------- 行车 ---------- */
const rail = $('rail'), dots = STOPS.map((s, i) => { const b = document.createElement('button'), t = document.createElement('span'); t.textContent = s.name; b.append(t); b.setAttribute('aria-label', `${s.name}站，${cnDate(s.date)}`); b.style.left = i / LAST * 100 + '%'; b.onclick = () => to(i); rail.append(b); return b; });
const bar = document.createElement('i'), train = document.createElement('b'); rail.prepend(bar); rail.append(train);
// 起步、匀速、刹车
const RAMP = .3, trap = t => { const v = 1 / (1 - RAMP); return t < RAMP ? v * t * t / (2 * RAMP) : t > 1 - RAMP ? 1 - v * (1 - t) ** 2 / (2 * RAMP) : v * (t - RAMP / 2); };
function to(i) {
  i = clamp(i, 0, LAST); const d = STOPS[i].x - S;
  if (calm.matches || Math.abs(d) < 2) { S = STOPS[i].x; ride = null; V = 0; return; }
  ride = {from:S, d, i, at:performance.now(), len:clamp(Math.abs(d) / 1150, 1.6, 8.5) * 1000};
}
const target = () => ride ? ride.i : nearest(), nearest = () => STOPS.reduce((b, s, i) => Math.abs(s.x - S) < Math.abs(STOPS[b].x - S) ? i : b, 0);
const dateAt = x => { const u = clamp(unit(x), 0, LAST), i = Math.min(LAST - 1, Math.floor(u)); return Math.round(lerp(STOPS[i].day, STOPS[i + 1].day, u - i)); };
function ticket(i) {
  const s = STOPS[i], n = s.repos.length, say = s.say.replace('{n}', n);
  $('ticket').innerHTML = `<div class="stub"><p class="no">第 ${s.day} 天</p><h2>${s.name}站<small>${s.py}</small></h2><p>${cnDate(s.date)}<br>${i === 0 ? `${REPOS.length} 个仓库，${LAST} 站` : n > 1 ? `${n} 个仓库` : '1 个仓库'}</p></div><div class="list" tabindex="0" aria-label="这一站的内容">${say && `<p>${say}</p>`}${n ? `<ul class="${n > 6 ? 'many' : ''}">${s.repos.map(r => `<li><a href="${r.url}">${r.name}</a><span>${r.about}</span></li>`).join('')}</ul>` : ''}${i === 0 || i === LAST ? LINKS : ''}</div>`;
  const t = $('ticket'); t.classList.remove('new'); void t.offsetWidth; t.classList.add('new');
}
function status() {
  const i = nearest(), here = Math.abs(S - STOPS[i].x) < 90, moving = Math.abs(V) > 30, u = unit(S), gap = Math.floor(clamp(u, 0, LAST - 1)), days = STOPS[gap + 1].day - STOPS[gap].day;
  if (i !== cur) { cur = i; ticket(i); dots.forEach((b, k) => { b.toggleAttribute('aria-current', k === i); b.classList.toggle('past', k <= i); }); }
  const day = dateAt(S), text = here && !moving ? (i === LAST ? '终点站 收藏 到了' : `${STOPS[i].name}站 到了`) : days > 800 && u > gap + .16 && u < gap + .84 ? `第 ${day} 天　没有建新仓库` : `第 ${day} 天　前方 ${STOPS[ride ? ride.i : clamp(V < 0 ? gap : gap + 1, 0, LAST)].name}站`;
  if ($('led').textContent !== text) $('led').textContent = text;
  const p = clamp(u / LAST) * 100 + '%'; bar.style.width = p; train.style.left = p;
  const t = target(); $('prev').disabled = t === 0; $('next').textContent = t === LAST ? '回到起点' : '下一站';
}
$('next').onclick = () => to(target() === LAST ? 0 : target() + 1); $('prev').onclick = () => to(target() - 1);
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const n = {ArrowRight:target() + 1, ArrowLeft:target() - 1, Home:0, End:LAST}[e.key]; if (n !== undefined) { e.preventDefault(); to(n); } });
addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1)); if (n >= 0 && n <= LAST && n !== target()) to(n); });

const win = $('win');
win.addEventListener('pointerdown', e => { if (e.button) return; win.setPointerCapture(e.pointerId); drag = {x:e.clientX, sum:0}; ride = null; });
win.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.x - e.clientX) * 2.2; drag.x = e.clientX; drag.sum += d; S = clamp(S + d, -300, END + 300); });
const drop = () => { if (!drag) return; const d = drag.sum; drag = null; settle(d); };
function settle(d) { const n = nearest(); to(d > 60 && STOPS[n].x < S ? n + 1 : d < -60 && STOPS[n].x > S ? n - 1 : n); }
win.addEventListener('pointerup', drop); win.addEventListener('pointercancel', drop);
let wheel = 0, sum = 0; win.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 40 : 1) * 1.6; ride = null; sum += d; S = clamp(S + d, -300, END + 300); clearTimeout(wheel); wheel = setTimeout(() => { settle(sum); sum = 0; }, 260); }, {passive:false});

/* ---------- 声音：低频的车厢声，加上过轨缝的两下 ---------- */
let ac = null, hum, noise, joint = 0;
$('snd').onclick = () => {
  const on = $('snd').getAttribute('aria-pressed') !== 'true'; $('snd').setAttribute('aria-pressed', on); $('snd').firstChild.textContent = on ? '关掉声音' : '打开声音';
  if (!ac) { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(); n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 210; hum = ac.createGain(); hum.gain.value = 0; n.connect(f).connect(hum).connect(ac.destination); n.start(); }
  on ? ac.resume() : ac.suspend();
};
function clack(vol) { for (const d of [0, .085]) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + d; n.buffer = noise; f.type = 'bandpass'; f.frequency.value = d ? 520 : 700; f.Q.value = 2.5; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + .09); n.connect(f).connect(v).connect(ac.destination); n.start(t, Math.random()); n.stop(t + .1); } }

/* ---------- 每一帧 ---------- */
const curtains = document.querySelectorAll('.curtain'); let prev = 0, oldS = S;
function frame(ms) {
  requestAnimationFrame(frame);
  const still = !ride && !drag && Math.abs(V) < 5; if (still && ms - prev < (calm.matches ? 200 : 45)) return; // 停站时少画几帧
  const dt = clamp((ms - prev) / 1000, .001, .1); prev = ms; now = calm.matches ? 1 : ms / 1000;
  if (ride) { const t = clamp((performance.now() - ride.at) / ride.len); S = ride.from + ride.d * trap(t); if (t >= 1) { S = STOPS[ride.i].x; history.replaceState(null, '', '#' + ride.i); ride = null; } }
  const v = (S - oldS) / dt; oldS = S; A = lerp(A, clamp((v - V) / dt / 5200, -1, 1), .12); V = lerp(V, v, .5); if (Math.abs(V) < 1) V = 0;
  if (!calm.matches) { const sway = -A * 9 + Math.sin(now * 7) * Math.min(1, Math.abs(V) / 2500) * .7; for (const c of curtains) c.style.transform = `skewX(${sway.toFixed(2)}deg)`; $('mug').style.transform = `translateY(${(Math.sin(now * 38) * Math.min(1.1, Math.abs(V) / 1600)).toFixed(2)}px)`; }
  if (ac?.state === 'running') { hum.gain.setTargetAtTime(Math.min(.5, Math.abs(V) / 2600), ac.currentTime, .1); const j = Math.floor(S / 640); if (j !== joint) { joint = j; if (Math.abs(V) > 40) clack(clamp(Math.abs(V) / 2200, .12, .7)); } }
  const d = Math.min(devicePixelRatio || 1, 2); g.setTransform(d, 0, 0, d, 0, 0); if (W && H) scene(); status();
}
new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 2); W = win.clientWidth; H = win.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); prev = 0; }).observe(win);
const first = parseInt(location.hash.slice(1)); if (first > 0 && first <= LAST) { S = STOPS[first].x - (calm.matches ? 0 : 1300); oldS = S; to(first); } else to(0);
requestAnimationFrame(frame);
}
