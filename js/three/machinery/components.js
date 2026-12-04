import { COLOR as C } from '../factory/palette.js';

/**
 * Komponen industri yang dipakai ulang oleh semua mesin Tahap 3.
 * Semua fungsi menerima ModelBuilder `b` dan bekerja dalam koordinat lokal mesin.
 */

const V = {
  add: (a, d, k = 1) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k],
  sub: (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = V.len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t],
};
export { V };

const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

/* ---------- cincin & pelat ---------- */

/** Cincin dari box-box tangensial. axis 'x' | 'z' (vertikal) | 'y' (horizontal). */
export function ring(b, axis, cx, cy, cz, R, n, w, thick, color, mat = 'metal') {
  const seg = (2 * Math.PI * R) / n * 1.08;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (axis === 'y') {
      // cincin horizontal (platform): w = tebal vertikal, thick = lebar radial
      b.boxC(cx + Math.cos(a) * R, cy, cz + Math.sin(a) * R, thick, w, seg, color, { ry: -a, mat });
    } else if (axis === 'x') {
      b.boxC(cx, cy + Math.cos(a) * R, cz + Math.sin(a) * R, w, seg, thick, color, { rx: a + Math.PI / 2, mat });
    } else {
      b.boxC(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cz, thick, seg, w, color, { rz: a, mat });
    }
  }
}

/* ---------- motor, gearbox, pompa ---------- */

/** Motor listrik. c = pusat, dir = arah poros (unit). */
export function motor(b, c, dir, { len = 1.6, r = 0.42, color = C.motorBody } = {}) {
  const d = V.norm(dir);
  const p0 = V.add(c, d, -len / 2);
  const p1 = V.add(c, d, len / 2);
  b.pipe(p0, p1, r, color, { seg: 14 });
  for (let i = 0; i < 5; i++) {
    const t = -0.36 + i * 0.18;
    const q = V.add(c, d, len * t);
    b.pipe(V.add(q, d, -0.03), V.add(q, d, 0.03), r * 1.08, C.motorBody, { seg: 14 });
  }
  b.pipe(V.add(p0, d, -0.38), p0, r * 0.88, C.castIron, { seg: 12 });                 // tutup kipas
  b.pipe(V.add(p0, d, -0.5), V.add(p0, d, -0.38), r * 0.6, C.steelDark, { seg: 10 });
  b.pipe(p1, V.add(p1, d, 0.1), r * 0.92, C.castIron, { seg: 12 });                   // end bell
  b.pipe(V.add(p1, d, 0.1), V.add(p1, d, 0.45), r * 0.16, C.steelLight, { seg: 8 });  // poros
  b.boxC(c[0], c[1] + r + 0.1, c[2], 0.32, 0.22, 0.32, C.steelDark);                  // kotak terminal
  const horiz = Math.abs(d[1]) < 0.5;
  if (horiz) {
    const fx = Math.abs(d[0]) > 0.5;
    b.boxC(c[0], c[1] - r - 0.05, c[2], fx ? len * 0.8 : r * 2.3, 0.1, fx ? r * 2.3 : len * 0.8, C.castIron);
  }
}

export function gearbox(b, cx, cy, cz, w, h, d, color = C.castIron) {
  b.boxC(cx, cy, cz, w, h, d, color);
  b.boxC(cx, cy + h / 2 + 0.05, cz, w * 0.5, 0.1, d * 0.5, C.steelDark);          // tutup inspeksi
  b.cyl(cx, cy + h / 2 + 0.1, cz, 0.05, 0.05, 0.2, C.steelLight, { seg: 6 });      // breather
  b.boxC(cx, cy - h / 2 - 0.04, cz, w * 1.1, 0.08, d * 1.1, C.steelDark);          // dudukan
}

/** Pompa sentrifugal: volute + motor + baseplate. axis = arah poros. */
export function pump(b, x, y, z, axis = 'x', { r = 0.4 } = {}) {
  const d = AX[axis];
  b.boxC(x, y - r - 0.1, z, axis === 'x' ? r * 6 : r * 2.4, 0.12, axis === 'x' ? r * 2.4 : r * 6, C.steelDark);
  b.cylAxis(axis, x, y, z, r * 1.3, r * 1.3, r * 1.2, C.paintBlue, { seg: 14 });
  b.cylAxis('y', x, y + r * 1.2, z, r * 0.45, r * 0.45, r * 1.6, C.paintBlue, { seg: 10 });          // outlet
  b.cylAxis('y', x, y + r * 2.05, z, r * 0.7, r * 0.7, 0.07, C.steelLight, { seg: 10 });
  b.cylAxis(axis, ...V.add([x, y, z], d, -r * 1.6), r * 0.6, r * 0.6, r * 1.2, C.paintBlue, { seg: 10 }); // inlet
  motor(b, V.add([x, y, z], d, r * 2.6), [-d[0], -d[1], -d[2]], { len: r * 2.8, r: r * 0.8 });
}

/* ---------- valve & flens ---------- */

export function flange(b, p, dir, r) {
  const d = V.norm(dir);
  b.pipe(V.add(p, d, -0.03), V.add(p, d, 0.03), r * 1.65, C.steelLight, { seg: 12 });
}

/** Gate valve pada pipa searah `axis` (batang menghadap atas). */
export function gateValve(b, x, y, z, axis = 'x', r = 0.2, wheel = C.paintRed) {
  const d = AX[axis];
  const L = r * 3;
  b.cylAxis(axis, x, y, z, r * 1.25, r * 1.25, L, C.castIron, { seg: 10 });
  flange(b, V.add([x, y, z], d, -L / 2), d, r);
  flange(b, V.add([x, y, z], d, L / 2), d, r);
  b.cyl(x, y, z, r * 0.7, r * 0.95, r * 2.2, C.castIron, { seg: 10 });
  b.cyl(x, y + r * 2.2, z, 0.035, 0.035, r * 1.5, C.steelLight, { seg: 6 });
  b.cyl(x, y + r * 3.4, z, r * 1.3, r * 1.3, 0.05, wheel, { seg: 12 });
  b.boxC(x, y + r * 3.45, z, r * 2.6, 0.04, 0.05, wheel);
  b.boxC(x, y + r * 3.45, z, 0.05, 0.04, r * 2.6, wheel);
}

/** Butterfly valve dengan actuator. */
export function butterflyValve(b, x, y, z, axis = 'x', r = 0.25) {
  const d = AX[axis];
  b.cylAxis(axis, x, y, z, r * 1.2, r * 1.2, r * 0.9, C.paintBlue, { seg: 12 });
  flange(b, V.add([x, y, z], d, -r * 0.5), d, r);
  flange(b, V.add([x, y, z], d, r * 0.5), d, r);
  b.cyl(x, y + r, z, r * 0.3, r * 0.3, r * 0.9, C.castIron, { seg: 8 });
  b.boxC(x, y + r * 2.2, z, r * 1.2, r * 0.7, r * 0.9, C.paintBlue);
  b.boxC(x + (axis === 'x' ? 0 : r * 0.9), y + r * 2.3, z + (axis === 'x' ? r * 0.9 : 0), r * 0.35, r * 0.35, r * 0.35, C.paintDark);
}

/** Pressure gauge (piringan menghadap `axis`+). */
export function gauge(b, x, y, z, axis = 'x', r = 0.14) {
  b.cylAxis(axis, x, y, z, r, r, 0.07, C.steelDark, { seg: 12 });
  const d = AX[axis];
  const f = V.add([x, y, z], d, 0.04);
  b.cylAxis(axis, f[0], f[1], f[2], r * 0.82, r * 0.82, 0.03, C.gaugeFace, { seg: 12 });
}

/* ---------- pipa dengan flens ---------- */

/** Pipa bersiku + flens pada tiap sambungan dan tiap `flangeEvery` meter. */
export function pipeRun(b, pts, r, color, { flangeEvery = 3.5, flow = null } = {}) {
  b.path(pts, r, color);
  if (flow) b.flowPipe(pts, r, flow);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const c = pts[i + 1];
    const dir = V.sub(c, a);
    const L = V.len(dir);
    for (let t = flangeEvery; t < L - 0.5; t += flangeEvery) flange(b, V.lerp(a, c, t / L), dir, r);
  }
}

/* ---------- tangga, pagar, platform ---------- */

/** Tangga vertikal dengan sangkar pengaman; menghadap sudut `ang` (rad, bidang xz). */
export function ladder(b, x, y0, z, h, ang = 0, { width = 0.5, cage = true } = {}) {
  b.push({ x, y: y0, z, ry: -ang });
  for (const s of [-1, 1]) b.box(0, 0, s * width / 2, 0.05, h, 0.05, C.paintOrange, { mat: 'metal' });
  for (let y = 0.3; y < h; y += 0.3) b.boxC(0, y, 0, 0.04, 0.04, width, C.steelLight, { mat: 'metal' });
  if (cage && h > 2.8) {
    for (let y = 2.2; y < h; y += 0.9) {
      for (const s of [-1, 1]) b.boxC(0.34, y, s * 0.3, 0.7, 0.03, 0.03, C.paintOrange, { mat: 'metal' });
      b.boxC(0.7, y, 0, 0.03, 0.03, 0.62, C.paintOrange, { mat: 'metal' });
    }
    for (const s of [-1, 0, 1]) b.box(0.7, 2.2, s * 0.3, 0.03, h - 2.2, 0.03, C.paintOrange, { mat: 'metal' });
  }
  b.pop();
}

/** Pagar pengaman lurus dari p0 ke p1 pada ketinggian `y`. */
export function railLine(b, p0, p1, y, { h = 1.0, post = 1.6, color = C.safety } = {}) {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const n = Math.max(1, Math.ceil(L / post));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.box(p0[0] + (p1[0] - p0[0]) * t, y, p0[1] + (p1[1] - p0[1]) * t, 0.05, h, 0.05, color, { mat: 'metal' });
  }
  b.pipe([p0[0], y + h, p0[1]], [p1[0], y + h, p1[1]], 0.025, color);
  b.pipe([p0[0], y + h * 0.5, p0[1]], [p1[0], y + h * 0.5, p1[1]], 0.02, color);
}

/** Platform grating persegi panjang dengan pagar (sisi bisa dibuka lewat `open`: 'N','S','E','W'). */
export function platform(b, cx, y, cz, w, d, { open = [], rail = true, thick = 0.08 } = {}) {
  b.boxC(cx, y, cz, w, thick, d, C.steelLight, { mat: 'metal' });
  b.boxC(cx, y - 0.12, cz, w, 0.12, 0.1, C.steel, { mat: 'metal' });
  b.boxC(cx, y - 0.12, cz, 0.1, 0.12, d, C.steel, { mat: 'metal' });
  if (!rail) return;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const top = y + thick / 2;
  if (!open.includes('N')) railLine(b, [x0, z0], [x1, z0], top);
  if (!open.includes('S')) railLine(b, [x0, z1], [x1, z1], top);
  if (!open.includes('W')) railLine(b, [x0, z0], [x0, z1], top);
  if (!open.includes('E')) railLine(b, [x1, z0], [x1, z1], top);
}

/** Tangga miring dengan anak tangga dari (x0,y0,z0) ke (x1,y1,z1). */
export function stairRun(b, a, c, width = 0.9, steps = 10) {
  const dir = V.sub(c, a);
  const horiz = Math.hypot(dir[0], dir[2]) || 1;
  const hx = dir[0] / horiz;
  const hz = dir[2] / horiz;
  const ry = Math.atan2(-hz, hx);
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const p = V.lerp(a, c, t);
    b.boxC(p[0], p[1], p[2], horiz / steps * 1.05, 0.05, width, C.steelLight, { ry, mat: 'metal' });
  }
  const side = [-hz, 0, hx];
  for (const s of [-1, 1]) {
    const off = [side[0] * s * width / 2, 0, side[2] * s * width / 2];
    b.obox(V.add(a, off), V.add(c, off), 0.06, 0.22, C.steel, { mat: 'metal' });
    b.pipe(V.add(V.add(a, off), [0, 1.0, 0]), V.add(V.add(c, off), [0, 1.0, 0]), 0.025, C.safety);
  }
}

/* ---------- conveyor ---------- */

function basis(a, c) {
  const d = V.norm(V.sub(c, a));
  let s = [d[1] * 0 - d[2] * 1, d[2] * 0 - d[0] * 0, d[0] * 1 - d[1] * 0]; // d x up
  if (Math.hypot(...s) < 1e-6) s = [1, 0, 0];
  s = V.norm(s);
  const n = V.norm([s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]);
  return { d, s, n };
}

/**
 * Belt conveyor lurus (boleh miring): rangka, belt, idler, pulley, kaki, penutup, penggerak.
 * legFloor: ketinggian lantai untuk kaki (null = tanpa kaki).
 */
export function beltConveyor(b, a, c, { width = 0.9, sideH = 0.28, legFloor = null, legEvery = 3, cover = false, drive = true, frame = C.paintGreen, flow = null } = {}) {
  const { d, s, n } = basis(a, c);
  if (flow) b.flowBelt(a, c, width, sideH / 2 - 0.005, n, flow);
  const L = V.len(V.sub(c, a));
  const half = width / 2 + 0.04;
  for (const k of [-1, 1]) b.obox(a, c, 0.07, sideH, frame, { side: k * half });
  b.obox(a, c, width, 0.05, C.beltBlack, { lift: sideH / 2 - 0.03, mat: 'matte' });
  b.obox(a, c, width + 0.1, 0.04, C.steelDark, { lift: -sideH / 2 });
  for (let t = 0.8; t < L - 0.4; t += 1.4) {
    const p = V.add(a, d, t);
    const up = V.add(p, n, sideH / 2 - 0.1);
    b.pipe(V.add(up, s, -width / 2), V.add(up, s, width / 2), 0.045, C.idler, { seg: 6 });
  }
  for (const e of [a, c]) {
    const p = V.add(e, n, sideH / 2 - 0.1);
    b.pipe(V.add(p, s, -half), V.add(p, s, half), 0.17, C.idler, { seg: 10 });
  }
  if (legFloor !== null) {
    for (let t = 0.3; t <= L; t += legEvery) {
      const p = V.add(V.add(a, d, Math.min(t, L - 0.2)), n, -sideH / 2);
      const h = p[1] - legFloor;
      if (h > 0.15) {
        for (const k of [-1, 1]) b.box(p[0] + s[0] * k * half, legFloor, p[2] + s[2] * k * half, 0.1, h, 0.1, C.steel);
        b.pipe(V.add(p, s, -half), V.add(p, s, half), 0.035, C.steel);
      }
    }
  }
  if (cover) {
    b.obox(a, c, width + 0.22, 0.04, C.lagging, { lift: sideH / 2 + 0.3, mat: 'mesh' });
    for (const k of [-1, 1]) b.obox(a, c, 0.04, 0.34, C.lagging, { side: k * (width / 2 + 0.1), lift: sideH / 2 + 0.14, mat: 'mesh' });
  }
  if (drive) {
    const m = V.add(V.add(c, d, 0.5), n, -0.05);
    const mc = V.add(m, s, half + 0.55);
    motor(b, mc, d, { len: 0.7, r: 0.2 });
    b.boxC(...V.add(m, s, half + 0.1), 0.3, 0.3, 0.3, C.castIron);
  }
}

/** Screw conveyor: talang silinder + tutup + flens + penggerak. */
export function screwConveyor(b, a, c, { r = 0.3, color = C.vessel } = {}) {
  const d = V.norm(V.sub(c, a));
  b.pipe(a, c, r, color, { seg: 12 });
  const L = V.len(V.sub(c, a));
  for (let t = 0.4; t < L; t += 1.4) flange(b, V.add(a, d, t), d, r);
  b.boxC(...V.add(c, d, 0.35), 0.5, 0.5, 0.5, C.castIron);
  motor(b, V.add(c, d, 1.15), [-d[0], -d[1], -d[2]], { len: 0.8, r: 0.22 });
}

/** Bucket elevator vertikal. */
export function bucketElevator(b, x, z, y0, y1, { w = 0.9, d = 0.7, color = C.paintGreen } = {}) {
  const h = y1 - y0;
  b.box(x, y0, z, w, h, d, color);
  b.boxC(x, y0 + 0.4, z, w + 0.3, 0.8, d + 0.3, C.steelDark);                        // boot
  b.boxC(x, y1 - 0.4, z, w + 0.2, 0.9, d + 0.3, C.steelDark);                        // head
  for (let y = y0 + 1.6; y < y1 - 1.2; y += 2.2) b.boxC(x, y, z + d / 2 + 0.03, 0.5, 0.5, 0.05, C.steelLight); // pintu inspeksi
  motor(b, [x + w / 2 + 0.7, y1 - 0.5, z], [-1, 0, 0], { len: 0.8, r: 0.25 });
  b.boxC(x + w / 2 + 0.1, y1 - 0.5, z, 0.3, 0.4, 0.4, C.castIron);
}

/* ---------- hopper, bejana, tangki ---------- */

/** Hopper kotak: frustum + bibir atas + piringan gelap (bukaan). */
export function hopper(b, cx, by, cz, wT, dT, wB, dB, h, color = C.paintGreen) {
  b.frustum(cx, by, cz, wB, dB, wT, dT, h, color);
  b.boxC(cx, by + h + 0.03, cz, wT + 0.12, 0.08, dT + 0.12, C.steel, { mat: 'metal' });
  b.boxC(cx, by + h + 0.075, cz, wT - 0.1, 0.02, dT - 0.1, C.voidDark);
}

/** Bejana horizontal dengan kepala elips di kedua ujung. */
export function vesselH(b, axis, cx, cy, cz, r, len, { color = C.vessel, k = 0.42 } = {}) {
  b.cylAxis(axis, cx, cy, cz, r, r, len, color, { seg: 20 });
  const d = AX[axis];
  for (const s of [-1, 1]) {
    const p = V.add([cx, cy, cz], d, s * len / 2);
    b.ellip(p[0], p[1], p[2], axis === 'x' ? r * k : r, r, axis === 'z' ? r * k : r, color, { seg: 14 });
  }
}

/** Tangki vertikal bersama detail dasar. Mengembalikan ketinggian puncak. */
export function tankV(b, x, by, z, r, h, {
  color = C.tank, roof = 'cone', rings = 3, bottom = 'flat', legs = 0, coneH = 1.2, lagging = false, seg = 24,
} = {}) {
  let y = by;
  if (bottom === 'legs-cone') {
    const lh = legs || 1.0;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      b.box(x + Math.cos(a) * r * 0.85, by, z + Math.sin(a) * r * 0.85, 0.2, lh, 0.2, C.steel, { mat: 'metal' });
    }
    y = by + lh;
    b.cyl(x, y, z, 0.3, r, r * 0.9, color, { seg, mat: 'metal' });
    y += r * 0.9;
  } else if (bottom === 'cone') {
    b.cyl(x, y, z, 0.5, r, 1.0, color, { seg, mat: 'metal' });
    y += 1.0;
  }
  b.cyl(x, y, z, r, r, h, lagging ? C.lagging : color, { seg, mat: 'metal' });
  for (let k = 1; k <= rings; k++) b.cyl(x, y + (h * k) / (rings + 1) - 0.08, z, r + 0.04, r + 0.04, 0.16, C.tankBand, { seg, mat: 'metal' });
  const top = y + h;
  if (roof === 'cone') {
    b.cyl(x, top, z, 0.35, r + 0.12, coneH, C.tankRoof, { seg, mat: 'metal' });
    b.cyl(x, top + coneH, z, 0.22, 0.22, 0.45, C.steelDark, { seg: 8, mat: 'metal' });
  } else if (roof === 'dome') {
    b.ellip(x, top, z, r, coneH, r, C.tankRoof, { seg: 18 });
  } else {
    b.cyl(x, top, z, r + 0.1, r + 0.1, 0.18, C.tankRoof, { seg, mat: 'metal' });
  }
  return top;
}

/** Indikator level eksternal: tabung kaca vertikal + isi cairan + skala. */
export function levelGauge(b, x, y0, z, h, fill = 0.7, ang = 0) {
  b.push({ x, y: y0, z, ry: -ang });
  b.box(0.12, 0, 0, 0.1, h, 0.16, C.steelDark, { mat: 'metal' });
  b.box(0.2, 0.1, 0, 0.06, h - 0.2, 0.1, C.glass, { mat: 'glass' });
  if (!b.api?.level) b.box(0.215, 0.1, 0, 0.05, (h - 0.2) * fill, 0.08, C.oilGold, { mat: 'glow' });
  for (let i = 0; i <= 8; i++) b.boxC(0.27, 0.1 + ((h - 0.2) * i) / 8, 0.14, 0.03, 0.03, i % 2 ? 0.07 : 0.14, C.gaugeFace);
  b.pop();
  // isi cairan: bagian animasi (tinggi diskalakan oleh sistem level)
  if (b.api?.level) {
    b.api.level({
      pivot: [x + Math.cos(ang) * 0.215, y0 + 0.1, z + Math.sin(ang) * 0.215], ry: -ang, usable: h - 0.2, fill,
    }, (sb) => sb.box(0, 0, 0, 0.05, 1, 0.08, C.oilGold, { mat: 'glow' }));
  }
}
