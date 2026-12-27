/* 墨水屏版的插图：一个只认识方块的小光线追踪器，算出灰度，再抖动成四级灰。 */
const INK = (() => {
  let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // 方块：[x0,y0,z0, x1,y1,z1, 深浅]，y 朝上
  const box = (x, y, z, w, h, d, s) => [x, y, z, x + w, y + h, z + d, s];

  function hit(B, ox, oy, oz, dx, dy, dz, far, any) {
    let best = far, id = -1, ax = 0; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    for (let i = 0; i < B.length; i++) { const b = B[i];
      let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix; if (a > c) { const t = a; a = c; c = t; }
      let e = (b[1] - oy) * iy, f = (b[4] - oy) * iy; if (e > f) { const t = e; e = f; f = t; }
      let g = (b[2] - oz) * iz, h = (b[5] - oz) * iz; if (g > h) { const t = g; g = h; h = t; }
      const n = Math.max(a, e, g), m = Math.min(c, f, h);
      if (n < m && n > 1e-4 && n < best) { if (any) return true; best = n; id = i; ax = n === a ? 0 : n === e ? 1 : 2; }
    }
    return any ? false : id < 0 ? null : {t:best, id, ax};
  }

  function render(S, w, h) {
    seed = 7; const out = new Float32Array(w * h), {B, eye, at, fov, sun} = S, L = norm(sun);
    const F = norm(at.map((v, i) => v - eye[i])), R = norm(cross([0, 1, 0], F)), U = cross(F, R), N = S.spp || 3;
    const k = Math.tan(fov * Math.PI / 360) * (S.fit ? Math.max(1, S.fit / (w / h)) : 1);
    const shade = (o, d, deep) => {
      const q = hit(B, ...o, ...d, 1e9), tf = S.floor && d[1] < 0 ? -o[1] / d[1] : 1e9;
      if (!q && tf > 9e8) return S.sky(d);
      const t = q ? Math.min(q.t, tf) : tf, onFloor = tf <= t, p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
      let n = [0, 1, 0], s;
      if (onFloor) {
        if (S.water) { // 水面：把视线弹回去，看到什么就是什么
          const a = .035 * Math.min(1, 14 / t) + .012, wx = a * (Math.sin(p[0] * 1.3 + p[2] * 3.1) + Math.sin(p[2] * 7.3 - p[0] * .7) + rnd() - .5), wz = a * 2 * (Math.sin(p[2] * 5.1 + p[0] * .5) + rnd() - .5);
          n = norm([wx, 1, wz]); const c = 2 * (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), r = [d[0] - c * n[0], Math.abs(d[1] - c * n[1]), d[2] - c * n[2]];
          return deep ? .4 : shade([p[0], 1e-3, p[2]], r, 1) * S.water;
        }
        s = S.floor(p[0], p[2]);
      } else { const b = B[q.id]; n = [0, 0, 0]; n[q.ax] = d[q.ax] > 0 ? -1 : 1; s = b[6]; }
      const e = p.map((v, i) => v + n[i] * 1e-3), l = norm(L.map(v => v + (rnd() - .5) * .16)), c = n[0] * l[0] + n[1] * l[1] + n[2] * l[2];
      const direct = c > 0 && !hit(B, ...e, ...l, 1e9, true) ? c : 0;
      const z = rnd() * 2 - 1, f = rnd() * 6.2832, m = Math.sqrt(1 - z * z), g = norm([n[0] + m * Math.cos(f), n[1] + z, n[2] + m * Math.sin(f)]);
      const open = (S.floor && g[1] < 0) ? .35 : hit(B, ...e, ...g, S.near || 6, true) ? .1 : 1;
      return s * (direct * S.key + open * S.fill);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0;
      for (let i = 0; i < N; i++) { const u = ((x + rnd()) / w * 2 - 1) * k * w / h, r = (1 - (y + rnd()) / h * 2) * k; v += Math.min(1.1, shade(eye, norm(F.map((f, j) => f + R[j] * u + U[j] * r)), 0)); }
      out[y * w + x] = v / N; }
    return out;
  }

  // 抖动成 0 1 2 3 四级；颜色用透明度表示，深浅跟着纸走
  function print(g, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q, i4 = i * 4, v = Math.max(0, Math.min(1, g[i])), l = Math.round(v * 3) / 3, e = v - l;
      if (q + 1 < w) g[i + 1] += e * 7 / 16; if (y + 1 < h) { if (q) g[i + w - 1] += e * 3 / 16; g[i + w] += e * 5 / 16; if (q + 1 < w) g[i + w + 1] += e / 16; }
      im.data[i4] = 32; im.data[i4 + 1] = 33; im.data[i4 + 2] = 31; im.data[i4 + 3] = (1 - l) * 255; }
    x.putImageData(im, 0, 0); return c.toDataURL();
  }

  const sea = asleep => { // 头像那四个方块，5×5 的格子里各占一格
    const B = [[2, 4], [0, 2], [4, 2], [2, 0]].map(([x, y], i) => { const lid = asleep && (i === 1 || i === 2); return box(x - 2.5, y + .9 + (lid ? .4 : 0), lid ? .1 : 0, 1, lid ? .16 : 1, 1, asleep ? .16 : .42); });
    const eye = [asleep ? -1.6 : -3.4, 2.1, -11], c = norm([-eye[0], 1.25, 11]), r = asleep ? .966 : .969;
    return {B, eye, at:[0, asleep ? 2.75 : 2.6, 0], fov:asleep ? 44 : 40, fit:.95, sun:[-.7, .75, -.55], key:.95, fill:.32, floor:() => .5, water:asleep ? .8 : .88,
      sky:d => { const a = d[0] * c[0] + d[1] * c[1] + d[2] * c[2]; if (a > r) return 1.05; return asleep ? .1 + .3 * Math.exp(-Math.max(0, d[1]) * 5) + .25 * Math.max(0, (a - .9) * 10) ** 2 : .5 + .42 * Math.exp(-Math.max(0, d[1]) * 3.2) - .3 * Math.max(0, d[1]) + .1 * Math.max(0, (a - .8) * 5); }};
  };
  const SCENES = {
    cover:() => sea(false), sleep:() => sea(true),
    days() { // 一格一天，64 列
      const W = 64, D = Math.ceil((DAYS + 1) / W), n = {}, B = [];
      for (const r of REPOS) n[dayOf(r.date)] = (n[dayOf(r.date)] || 0) + 1;
      for (const [d, k] of Object.entries(n)) B.push(box(d % W - W / 2 - .1, 0, D / 2 - Math.floor(d / W) - 1.1, 1.2, k * 1.15 + .8, 1.2, .55));
      return {B, eye:[-17, 44, -70], at:[2.5, 5, 0], fov:37, fit:1.5, sun:[.75, .62, -.35], key:.75, fill:.38, near:9, sky:() => 1,
        floor:(x, z) => { const c = Math.floor(x + W / 2), r = Math.floor(D / 2 - z); if (c < 0 || c >= W || r < 0 || r * W + c > DAYS) return 1.5; const fx = x - Math.floor(x), fz = z - Math.floor(z); return fx < .2 || fz < .2 ? 1.5 : .72; }};
    },
    blocks() {
      const B = [], at = [[-3.4,0,.2],[-2.1,0,-.3],[-.8,0,.3],[.5,0,-.1],[1.9,0,.25],[-2.7,1,0],[-1.3,1,.1],[.1,1,.15],[-2,2,.1],[-.7,2,.05],[-1.5,3,.1]];
      OWN.forEach((r, i) => { const [x, y, z] = at[i] || [3.4 + (i - at.length) * 1.4, 0, -.8]; B.push(box(x, y, z, 1.15, .985, 1.15, [.9, .42, .68, .25][i * 3 % 4])); });
      return {B, eye:[4.2, 4.3, -9.5], at:[-.45, 1.35, .3], fov:34, fit:1.7, sun:[-.65, .8, -.6], key:.72, fill:.45, near:4, floor:() => 1.3, sky:() => 1};
    },
    shelf() {
      const B = [], T = Object.values(TOPICS); let x = 0; seed = 21;
      T.forEach((list, t) => { for (const n of list) { const w = .3 + rnd() * .24, h = 1.75 + rnd() * .75; const s = [.86, .3, .62, .2, .95, .45, .74][t]; B.push(box(x, 0, 0, w - .03, h, 1.3, s)); B.push(box(x, h * .78, -.012, w - .03, .07, .02, s > .5 ? .1 : 1)); B.push(box(x, h * .2, -.012, w - .03, .07, .02, s > .5 ? .1 : 1)); x += w; } x += .34; });
      x -= .34; for (const b of B) { b[0] -= x / 2; b[3] -= x / 2; }
      B.push(box(-x / 2 - .8, -.28, -.35, x + 1.6, .28, 2.1, .6));
      return {B, eye:[-1.9, 2.3, -11], at:[0, 1.05, .4], fov:31, fit:1.9, sun:[.55, .8, -.65], key:.72, fill:.45, near:3, sky:() => 1};
    },
    drawers() {
      const cols = 9, rows = Math.ceil(TOOL_COUNT / cols), B = [], w = 1.5, h = 1;
      for (let i = 0; i < TOOL_COUNT; i++) { const c = i % cols, r = Math.floor(i / cols), x = c * w - cols * w / 2, y = (rows - 1 - r) * h + .25, out = i === 21 ? 1.5 : i === 32 ? .45 : 0;
        if (out) { B.push(box(x + .06, y + .06, -out, w - .12, h - .12, .1, .82), box(x + .06, y + .06, -out, .07, h - .3, out, .7), box(x + w - .13, y + .06, -out, .07, h - .3, out, .7), box(x + .06, y + .06, -out, w - .12, .06, out, .5)); }
        else B.push(box(x + .06, y + .06, 0, w - .12, h - .12, .3, .8));
        B.push(box(x + w / 2 - .16, y + .24, -out - .1, .32, .1, .1, .12), box(x + w / 2 - .36, y + .52, -out - .015, .72, .2, .02, 1.1)); }
      const W = cols * w; B.push(box(-W / 2 - .2, 0, .12, W + .4, rows * h + .45, 1.8, .3), box(-W / 2 - .35, rows * h + .45, -.15, W + .7, .18, 2.2, .7));
      return {B, eye:[-6.5, 5.4, -13.5], at:[-.75, 2.6, 0], fov:35, fit:1.75, sun:[.6, .75, -.75], key:.75, fill:.42, near:2.5, floor:() => 1.2, sky:() => 1};
    },
  };
  return {picture(id, w, h) { const S = SCENES[id](); return print(render(S, w, h), w, h); }};
})();
