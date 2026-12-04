import { COLOR as C } from '../../factory/palette.js';
import {
  tankV, gateValve, gauge, levelGauge, railLine, pipeRun, flange, V,
} from '../components.js';

/**
 * CPO Storage: 4 tangki vertikal (dia 8 m, tinggi 12 m) dengan tangga spiral, platform inspeksi
 * di atap, pipa inlet (atas) & outlet (bawah), indikator level, serta jembatan antar-tangki.
 * Tangki berada pada bund (lantai y dunia = 0.2); header CPO Tahap 2 berada di z = -17, y = 1.7.
 */
const R = 4;
const H = 12;
const BASE = 0.35;
const TOPY = BASE + H;       // puncak dinding tangki (lokal)
const TANKS = [
  { n: 1, x: 63, z: -24, face: Math.PI / 2, stair: Math.PI * 1.5 - 0.3, fill: 0.72 },
  { n: 2, x: 72, z: -24, face: Math.PI / 2, stair: Math.PI * 1.5 + 0.3, fill: 0.45 },
  { n: 3, x: 63, z: -10, face: -Math.PI / 2, stair: Math.PI / 2 + 0.3, fill: 0.88 },
  { n: 4, x: 72, z: -10, face: -Math.PI / 2, stair: Math.PI / 2 - 0.3, fill: 0.6 },
];

const pol = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

function cpoTank(b, t) {
  // pondasi + badan + atap kerucut + band identitas
  const top = tankV(b, 0, BASE, 0, R, H, { roof: 'cone', coneH: 1.5, rings: 5, color: C.tank });
  b.cyl(0, 0, 0, R + 0.5, R + 0.5, BASE, C.concreteDark, { seg: 28 });
  b.cyl(0, BASE + H - 1.4, 0, R + 0.05, R + 0.05, 0.9, C.steelGreen, { seg: 28, mat: 'metal' });
  b.cyl(0, BASE + 0.0, 0, R + 0.08, R + 0.08, 0.18, C.steelDark, { seg: 28, mat: 'metal' });

  // ---- tangga spiral ----
  const steps = 44;
  const a0 = t.stair - 2 * Math.PI * 1.15;     // turun satu putaran + sedikit
  const outer = R + 1.05;
  const prev = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const a = a0 + (t.stair - a0) * f;
    const y = BASE + 0.1 + (TOPY - BASE - 0.1) * f;
    const [cx, cz] = pol(a, R + 0.55);
    b.boxC(cx, y, cz, 0.95, 0.06, 0.55, C.steelLight, { ry: -a, mat: 'metal' });
    const [ox, oz] = pol(a, outer);
    const [ix, iz] = pol(a, R + 0.02);
    if (i % 3 === 0) b.strut([ix, y - 0.05, iz], [cx, y - 0.04, cz], 0.07, C.steel);          // braket ke dinding
    if (i % 2 === 0) b.box(ox, y, oz, 0.04, 1.0, 0.04, C.safety, { mat: 'metal' });           // tiang pagar
    prev.push([ox, y + 1.0, oz]);
  }
  for (let i = 0; i < prev.length - 1; i++) {
    b.pipe(prev[i], prev[i + 1], 0.025, C.safety);
    b.pipe(V.add(prev[i], [0, -0.5, 0]), V.add(prev[i + 1], [0, -0.5, 0]), 0.018, C.safety);
  }
  // landing di puncak tangga
  const [lx, lz] = pol(t.stair, R + 0.6);
  b.boxC(lx, TOPY + 0.04, lz, 1.4, 0.08, 1.4, C.steelLight, { ry: -t.stair, mat: 'metal' });

  // ---- platform inspeksi di atap + akses dari landing ----
  const roofY = (r) => TOPY + 1.5 * (1 - r / (R + 0.12));
  const py = roofY(1.8) + 0.12;
  b.cylAxis('y', 0, py, 0, 1.9, 1.9, 0.08, C.steelLight, { seg: 18 });
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const [px, pz] = pol(a, 1.85);
    b.box(px, py, pz, 0.04, 1.0, 0.04, C.safety, { mat: 'metal' });
    const [qx, qz] = pol(a + (Math.PI * 2) / 14, 1.85);
    b.pipe([px, py + 1.0, pz], [qx, py + 1.0, qz], 0.022, C.safety);
    b.pipe([px, py + 0.5, pz], [qx, py + 0.5, qz], 0.018, C.safety);
  }
  const eA = [Math.cos(t.stair) * (R - 0.2), TOPY + 0.12, Math.sin(t.stair) * (R - 0.2)];
  const eB = [Math.cos(t.stair) * 1.9, py + 0.04, Math.sin(t.stair) * 1.9];
  b.obox(eA, eB, 0.9, 0.06, C.steelLight, { mat: 'metal' });                               // lintasan atap
  for (const s of [-1, 1]) {
    const nrm = [-Math.sin(t.stair) * 0.45 * s, 0, Math.cos(t.stair) * 0.45 * s];
    b.pipe(V.add(V.add(eA, nrm), [0, 1, 0]), V.add(V.add(eB, nrm), [0, 1, 0]), 0.022, C.safety);
  }

  // ---- perangkat atap: radar level, vent, manhole ----
  b.cyl(0, py + 0.08, 0, 0.35, 0.35, 0.5, C.steelDark, { seg: 12, mat: 'metal' });
  b.cyl(0, py + 0.58, 0, 0.0, 0.3, 0.35, C.steelLight, { seg: 12, mat: 'metal' });          // radar horn
  b.cyl(0, py + 0.93, 0, 0.1, 0.1, 0.5, C.steelDark, { seg: 8, mat: 'metal' });
  const [vx, vz] = pol(t.stair + 1.6, 2.6);
  b.cyl(vx, roofY(2.6), vz, 0.2, 0.2, 0.6, C.steelLight, { seg: 8 });
  b.cyl(vx, roofY(2.6) + 0.6, vz, 0.0, 0.34, 0.25, C.steelDark, { seg: 10 });
  const [mx, mz] = pol(t.stair + 3.0, 2.9);
  b.cyl(mx, roofY(2.9), mz, 0.4, 0.45, 0.25, C.steelDark, { seg: 12, mat: 'metal' });

  // ---- outlet bawah (ke header Tahap 2) + valve + flens ----
  const [ox, oz] = pol(t.face, R);
  const dir = [Math.cos(t.face), 0, Math.sin(t.face)];
  const nz = V.add([ox, 1.5, oz], dir, 0.6);
  b.pipe([ox, 1.5, oz], nz, 0.28, C.pipeProcess);
  flange(b, nz, dir, 0.28);
  gateValve(b, ...V.add([ox, 1.5, oz], dir, 1.0), Math.abs(dir[0]) > 0.5 ? 'x' : 'z', 0.28, C.paintRed);

  // ---- inlet atas: riser sepanjang dinding dari tee dekat header ----
  const side = [-dir[2], 0, dir[0]];
  const tee = V.add(V.add([ox, 1.5, oz], dir, 1.7), side, 0.9);
  const riserBase = V.add([tee[0], 1.5, tee[2]], [0, 0, 0], 0);
  pipeRun(b, [V.add([ox, 1.5, oz], dir, 1.7), riserBase, [riserBase[0], TOPY + 0.7, riserBase[2]],
    [ox - dir[0] * 1.2 + side[0] * 0.9, TOPY + 0.7, oz - dir[2] * 1.2 + side[2] * 0.9]], 0.2, C.pipeProcess, { flangeEvery: 4, flow: 'oil' });
  gateValve(b, ...V.add(riserBase, [0, 0, 0], 0).map((v, i) => (i === 1 ? 3.0 : v)), 'x', 0.2, C.paintBlue);
  for (let y = 2.5; y < TOPY; y += 3.2) b.boxC(riserBase[0] - dir[0] * 0.5, y, riserBase[2] - dir[2] * 0.5, 0.3, 0.12, 0.3, C.steel, { mat: 'metal' });

  // ---- indikator level eksternal, manhole bawah, drain, koil steam, pelat nama ----
  const lg = t.face + 0.9;
  const [gx, gz] = pol(lg, R + 0.05);
  levelGauge(b, gx, 0.9, gz, H - 1.2, t.fill, lg);
  b.boxC(gx + Math.cos(lg) * 0.3, TOPY - 0.4, gz + Math.sin(lg) * 0.3, 0.45, 0.35, 0.45, C.paintDark);   // kepala indikator
  gauge(b, ...[gx + Math.cos(lg) * 0.5, TOPY - 0.4, gz + Math.sin(lg) * 0.5], Math.abs(Math.cos(lg)) > 0.5 ? 'x' : 'z', 0.15);
  const [dx, dz] = pol(t.face + 2.4, R);
  b.cylAxis('z', dx, 1.2, dz, 0.5, 0.5, 0.1, C.steelDark, { seg: 14, ry: 0 });
  b.pipe([dx, 0.5, dz], [dx + Math.cos(t.face + 2.4) * 0.5, 0.5, dz + Math.sin(t.face + 2.4) * 0.5], 0.09, C.pipeSludge);
  const [cx0, cz0] = pol(t.face - 2.3, R);
  for (const y of [0.9, 1.3]) b.pipe([cx0, y, cz0], [cx0 + Math.cos(t.face - 2.3) * 0.5, y, cz0 + Math.sin(t.face - 2.3) * 0.5], 0.05, C.pipeSteam);
  const [nx, nz2] = pol(t.stair + 0.35, R + 0.02);
  b.boxC(nx, 2.6, nz2, 0.04, 0.5, 0.8, C.steelGreen, { ry: -(t.stair + 0.35) });
}

export function registerCpoStorage(reg) {
  TANKS.forEach((t) => {
    reg.define({
      id: `CPO_TANK_0${t.n}`, type: 'cpo-tank', name: `Tangki CPO ${t.n}`, station: 'cpo-storage',
      position: [t.x, 0.2, t.z], label: [0, 16.4, 0],
    }, (b) => cpoTank(b, t));
  });

  // jembatan inspeksi antar tangki di ketinggian puncak dinding (y dunia = 12.55)
  reg.define({
    id: 'CPO_WALKWAY_01', type: 'walkway', name: 'Jembatan Inspeksi Tangki CPO', station: 'cpo-storage',
    position: [0, 0.2, 0], label: [67.5, 14.2, -17],
  }, (b) => {
    const y = TOPY + 0.05;
    const bridge = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      const ang = Math.atan2(-(z1 - z0), x1 - x0);
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      b.boxC(cx, y, cz, L, 0.08, 1.0, C.steelLight, { ry: ang, mat: 'metal' });
      b.boxC(cx, y - 0.14, cz, L, 0.14, 0.1, C.steel, { ry: ang, mat: 'metal' });
      for (const s of [-1, 1]) {
        const ox = -Math.sin(ang) * 0.5 * s;
        const oz = -Math.cos(ang) * 0.5 * s;
        railLine(b, [x0 + ox, z0 + oz], [x1 + ox, z1 + oz], y + 0.04);
      }
    };
    bridge(67.0, -24, 68.0, -24);
    bridge(67.0, -10, 68.0, -10);
    bridge(63, -19.9, 63, -14.1);
    bridge(72, -19.9, 72, -14.1);
  });
}
