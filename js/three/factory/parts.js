import { COLOR } from './palette.js';

/** Prefab prosedural yang dipakai berulang oleh banyak zona. */

const WALL_T = 0.3;

/* ---------- dinding: pintu & jendela ---------- */

function wallFrame(r, side) {
  switch (side) {
    case 'N': return { axis: 'x', line: r.z0, n: -1 };
    case 'S': return { axis: 'x', line: r.z1, n: 1 };
    case 'W': return { axis: 'z', line: r.x0, n: -1 };
    default:  return { axis: 'z', line: r.x1, n: 1 };
  }
}

/** Panel tipis menempel pada dinding. `along` = koordinat sepanjang dinding. */
function panel(b, f, along, by, w, h, off, thick, color, mat) {
  if (f.axis === 'x') b.box(along, by, f.line + f.n * off, w, h, thick, color, { mat });
  else b.box(f.line + f.n * off, by, along, thick, h, w, color, { mat });
}

export function windowOn(b, r, side, along, by, w, h) {
  const f = wallFrame(r, side);
  panel(b, f, along, by - 0.15, w + 0.3, h + 0.3, 0.05, 0.1, COLOR.steelDark, 'metal');
  panel(b, f, along, by, w, h, 0.09, 0.1, COLOR.glass, 'glass');
}

export function windowRow(b, r, side, from, to, step, by, w, h, skips = []) {
  for (let a = from; a <= to + 1e-6; a += step) {
    if (skips.some((s) => Math.abs(a - s.at) < s.half)) continue;
    windowOn(b, r, side, a, by, w, h);
  }
}

/** kind: 'door' (pintu orang), 'roller' (pintu gulung), 'opening' (bukaan gelap). */
export function doorOn(b, r, side, along, w, h, kind = 'door', by = 0.3) {
  const f = wallFrame(r, side);
  panel(b, f, along, by, w + 0.5, h + 0.25, 0.05, 0.1, COLOR.steelDark, 'metal');
  const leaf = kind === 'roller' ? COLOR.doorRoller : kind === 'opening' ? COLOR.voidDark : COLOR.door;
  panel(b, f, along, by, w, h, 0.1, 0.1, leaf, kind === 'door' ? 'matte' : 'metal');
  if (kind === 'roller') {
    const n = Math.max(3, Math.floor(h / 0.55));
    for (let i = 1; i < n; i++) panel(b, f, along, by + (i * h) / n, w - 0.1, 0.06, 0.16, 0.06, COLOR.steel, 'metal');
  }
}

/* ---------- gedung baja ---------- */

/**
 * Gedung rangka baja: lantai, dinding, kolom, balok, bracing, atap.
 * openBand=true  -> dinding rendah + pita terbuka (bracing terlihat) sampai tinggi eave
 *                   (khas PKS, memudahkan penempatan mesin pada Tahap 3).
 * openBand=false -> dinding penuh sampai eave.
 */
export function steelHall(b, r, o = {}) {
  const {
    wallH = 4.2, eaveH = 9, rise = 3, bay = 5, openBand = true, floorH = 0.3,
    wallColor = COLOR.wall, plinthColor = COLOR.concreteDark, columnColor = COLOR.steelGreen,
    roofColor = COLOR.roof, roof = 'gable', colW = 0.5, parapet = false,
  } = o;
  const topWall = openBand ? wallH : eaveH;
  const t = WALL_T;
  const bt = 0.5;

  // lantai
  b.box(r.cx, 0, r.cz, r.w + 0.6, floorH, r.d + 0.6, COLOR.concreteLight);

  // dinding + plinth beton
  const walls = [
    [r.cx, r.z0 + t / 2, r.w, t],
    [r.cx, r.z1 - t / 2, r.w, t],
    [r.x0 + t / 2, r.cz, t, r.d],
    [r.x1 - t / 2, r.cz, t, r.d],
  ];
  for (const [cx, cz, ww, dd] of walls) {
    b.box(cx, floorH, cz, ww, topWall - floorH, dd, wallColor);
    const alongX = ww > dd;
    b.box(cx, floorH, cz, alongX ? ww : ww + 0.1, 1.0, alongX ? dd + 0.1 : dd, plinthColor);
  }

  // kolom
  const nx = Math.max(1, Math.round(r.w / bay));
  const nz = Math.max(1, Math.round(r.d / bay));
  const xs = Array.from({ length: nx + 1 }, (_, i) => r.x0 + (r.w * i) / nx);
  const zs = Array.from({ length: nz + 1 }, (_, i) => r.z0 + (r.d * i) / nz);
  for (const x of xs) for (const z of [r.z0, r.z1]) b.box(x, 0, z, colW, eaveH, colW, columnColor, { mat: 'metal' });
  for (let i = 1; i < nz; i++) for (const x of [r.x0, r.x1]) b.box(x, 0, zs[i], colW, eaveH, colW, columnColor, { mat: 'metal' });

  // balok eave keliling
  b.box(r.cx, eaveH - bt, r.z0, r.w + colW, bt, 0.4, COLOR.steel, { mat: 'metal' });
  b.box(r.cx, eaveH - bt, r.z1, r.w + colW, bt, 0.4, COLOR.steel, { mat: 'metal' });
  b.box(r.x0, eaveH - bt, r.cz, 0.4, bt, r.d + colW, COLOR.steel, { mat: 'metal' });
  b.box(r.x1, eaveH - bt, r.cz, 0.4, bt, r.d + colW, COLOR.steel, { mat: 'metal' });

  if (openBand) {
    const gy = (wallH + eaveH - bt) / 2;
    for (const z of [r.z0, r.z1]) {
      b.box(r.cx, wallH, z, r.w, 0.25, 0.4, COLOR.steel, { mat: 'metal' });
      b.box(r.cx, gy, z, r.w, 0.18, 0.22, COLOR.steel, { mat: 'metal' });
    }
    for (const x of [r.x0, r.x1]) {
      b.box(x, wallH, r.cz, 0.4, 0.25, r.d, COLOR.steel, { mat: 'metal' });
      b.box(x, gy, r.cz, 0.22, 0.18, r.d, COLOR.steel, { mat: 'metal' });
    }
    // X-bracing pada bay ujung
    const y0 = wallH + 0.25;
    const y1 = eaveH - bt;
    const brace = (p, q) => b.strut(p, q, 0.16, COLOR.steel, { mat: 'metal' });
    for (const z of [r.z0, r.z1]) {
      for (const i of new Set([0, nx - 1])) {
        brace([xs[i], y0, z], [xs[i + 1], y1, z]);
        brace([xs[i + 1], y0, z], [xs[i], y1, z]);
      }
    }
    for (const x of [r.x0, r.x1]) {
      for (const i of new Set([0, nz - 1])) {
        brace([x, y0, zs[i]], [x, y1, zs[i + 1]]);
        brace([x, y0, zs[i + 1]], [x, y1, zs[i]]);
      }
    }
  }

  // atap
  const ov = 0.8;
  if (roof === 'gable') {
    const alongX = r.w >= r.d;
    if (alongX) b.prism(r.cx, eaveH, r.cz, r.d + 2 * ov, r.w + 2 * ov, rise, roofColor, { ry: Math.PI / 2, mat: 'roof' });
    else b.prism(r.cx, eaveH, r.cz, r.w + 2 * ov, r.d + 2 * ov, rise, roofColor, { mat: 'roof' });
    const len = (alongX ? r.w : r.d) * 0.7;
    if (alongX) b.box(r.cx, eaveH + rise - 0.15, r.cz, len, 1.0, 1.5, COLOR.roofLight, { mat: 'roof' });
    else b.box(r.cx, eaveH + rise - 0.15, r.cz, 1.5, 1.0, len, COLOR.roofLight, { mat: 'roof' });
  } else {
    b.box(r.cx, eaveH, r.cz, r.w + 2 * ov, 0.35, r.d + 2 * ov, roofColor, { mat: 'roof' });
    if (parapet) {
      const py = eaveH + 0.35;
      b.box(r.cx, py, r.z0 - ov, r.w + 2 * ov, 0.55, 0.25, COLOR.wallDark, { mat: 'roof' });
      b.box(r.cx, py, r.z1 + ov, r.w + 2 * ov, 0.55, 0.25, COLOR.wallDark, { mat: 'roof' });
      b.box(r.x0 - ov, py, r.cz, 0.25, 0.55, r.d + 2 * ov, COLOR.wallDark, { mat: 'roof' });
      b.box(r.x1 + ov, py, r.cz, 0.25, 0.55, r.d + 2 * ov, COLOR.wallDark, { mat: 'roof' });
    }
  }
  return { xs, zs };
}

/* ---------- pylon & rak pipa ---------- */

/** Portal penyangga pipa. axis = arah rak; `span` = lebar melintang. */
export function pylon(b, x, z, h, span, axis = 'x', color = COLOR.steel) {
  const c = 0.3;
  if (axis === 'x') {
    b.box(x, 0, z - span / 2, c, h, c, color, { mat: 'metal' });
    b.box(x, 0, z + span / 2, c, h, c, color, { mat: 'metal' });
    b.box(x, h - 0.15, z, c, 0.3, span + c, color, { mat: 'metal' });
  } else {
    b.box(x - span / 2, 0, z, c, h, c, color, { mat: 'metal' });
    b.box(x + span / 2, 0, z, c, h, c, color, { mat: 'metal' });
    b.box(x, h - 0.15, z, span + c, 0.3, c, color, { mat: 'metal' });
  }
}

/* ---------- tangki ---------- */

export function addTank(b, x, z, r, h, o = {}) {
  const base = o.baseH ?? 0.35;
  const seg = 24;
  b.cyl(x, 0, z, r + 0.4, r + 0.4, base, COLOR.concreteDark, { seg });
  b.cyl(x, base, z, r, r, h, o.color ?? COLOR.tank, { seg, mat: 'metal' });
  for (let k = 1; k <= 3; k++) {
    b.cyl(x, base + (h * k) / 4 - 0.1, z, r + 0.04, r + 0.04, 0.2, COLOR.tankBand, { seg, mat: 'metal' });
  }
  b.cyl(x, base + h, z, 0.5, r + 0.15, o.coneH ?? 1.4, COLOR.tankRoof, { seg, mat: 'metal' });
  b.cyl(x, base + h + (o.coneH ?? 1.4), z, 0.25, 0.25, 0.5, COLOR.steelDark, { seg: 8, mat: 'metal' });
  const a = o.ladderAngle ?? 0.8;
  b.box(x + Math.cos(a) * (r + 0.1), base, z + Math.sin(a) * (r + 0.1), 0.12, h + 0.2, 0.5, COLOR.steelDark, { ry: -a, mat: 'metal' });
}

/* ---------- truk ---------- */

/** Truk prosedural (arah depan = +x lokal). type: ffb | tanker | box. */
export function addTruck(b, { x = 0, y = 0, z = 0, ry = 0, type = 'ffb', cab = COLOR.truckGreen } = {}) {
  b.push({ x, y, z, ry });
  b.box(-0.2, 0.7, 0, 9.0, 0.3, 1.5, COLOR.steelDark, { mat: 'metal' });

  // kabin
  b.box(3.6, 0.95, 0, 2.0, 2.4, 2.4, cab);
  b.box(3.5, 3.35, 0, 1.8, 0.45, 2.2, cab);
  b.box(4.62, 1.95, 0, 0.06, 1.0, 2.0, COLOR.glass, { mat: 'glass' });
  b.box(3.7, 2.05, 1.21, 1.2, 0.8, 0.06, COLOR.glass, { mat: 'glass' });
  b.box(3.7, 2.05, -1.21, 1.2, 0.8, 0.06, COLOR.glass, { mat: 'glass' });
  b.box(4.62, 1.0, 0, 0.06, 0.7, 1.8, COLOR.steelDark, { mat: 'metal' });
  b.box(4.65, 0.45, 0, 0.3, 0.35, 2.4, COLOR.steelDark, { mat: 'metal' });
  b.box(4.64, 1.15, 0.8, 0.05, 0.2, 0.35, COLOR.lampGlow, { mat: 'glow' });
  b.box(4.64, 1.15, -0.8, 0.05, 0.2, 0.35, COLOR.lampGlow, { mat: 'glow' });

  // roda
  for (const ax of [3.4, -1.2, -2.7]) {
    for (const s of [1, -1]) b.cylC(ax, 0.55, s * 1.15, 0.55, 0.55, 0.42, COLOR.tyre, { rx: Math.PI / 2, seg: 10 });
  }

  if (type === 'ffb') {
    b.box(-1.2, 1.0, 0, 6.2, 0.2, 2.5, COLOR.steel, { mat: 'metal' });
    for (const s of [1, -1]) b.box(-1.2, 1.2, s * 1.2, 6.2, 1.0, 0.1, COLOR.wallDark);
    b.box(1.85, 1.2, 0, 0.1, 1.3, 2.5, COLOR.wallDark);
    b.box(-4.25, 1.2, 0, 0.1, 0.9, 2.5, COLOR.wallDark);
    b.box(-1.2, 1.2, 0, 5.9, 1.0, 2.3, COLOR.fruitB);
    b.box(-2.5, 2.1, 0.2, 2.4, 0.5, 1.8, COLOR.fruitA);
    b.box(0.1, 2.1, -0.3, 2.2, 0.45, 1.7, COLOR.fruitB);
    b.box(-1.1, 2.4, 0, 1.6, 0.35, 1.4, COLOR.fruitA);
  } else if (type === 'tanker') {
    b.box(-1.2, 1.0, 0, 6.2, 0.2, 2.3, COLOR.steelDark, { mat: 'metal' });
    b.cylC(-1.2, 2.15, 0, 1.0, 1.0, 6.3, COLOR.tank, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
    b.cylC(-1.2, 2.15, 0, 1.03, 1.03, 0.6, COLOR.steelGreen, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
    b.cylC(-3.0, 2.15, 0, 1.03, 1.03, 0.25, COLOR.tankBand, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
    b.cylC(0.6, 2.15, 0, 1.03, 1.03, 0.25, COLOR.tankBand, { rz: Math.PI / 2, seg: 14, mat: 'metal' });
    b.cylC(-1.2, 3.2, 0, 0.3, 0.3, 0.25, COLOR.steelDark, { seg: 8, mat: 'metal' });
  } else {
    b.box(-1.2, 1.0, 0, 6.3, 2.6, 2.5, COLOR.truckWhite);
    b.box(-1.2, 2.0, 0, 6.34, 0.35, 2.54, cab);
  }
  b.pop();
}

/* ---------- lampu penerangan ---------- */

/** Tiang lampu di (x,z) dengan lengan mengarah ke (tx,tz). */
export function addLamp(b, x, z, tx, tz, h = 8) {
  const ry = Math.atan2(-(tz - z), tx - x);
  b.push({ x, z, ry });
  b.cyl(0, 0, 0, 0.1, 0.16, h, COLOR.lampPole, { seg: 8, mat: 'metal' });
  b.box(0.8, h - 0.15, 0, 1.7, 0.1, 0.12, COLOR.lampPole, { mat: 'metal' });
  b.box(1.7, h - 0.3, 0, 0.9, 0.12, 0.4, COLOR.steelDark, { mat: 'metal' });
  b.box(1.7, h - 0.38, 0, 0.8, 0.08, 0.32, COLOR.lampGlow, { mat: 'glow' });
  b.pop();
}
