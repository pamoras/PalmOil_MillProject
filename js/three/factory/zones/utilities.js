import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { BUILD } from '../layout.js';
import { steelHall, doorOn, windowRow, addTank, addTruck } from '../parts.js';

/* ================= AREA BOILER ================= */
export function buildBoiler({ materials }) {
  const b = new ModelBuilder('boiler');
  const r = BUILD.boiler;

  steelHall(b, r, { wallH: 4.5, eaveH: 10, rise: 2.6, bay: 5.2, openBand: true });

  doorOn(b, r, 'S', -20, 5, 4.2, 'roller');
  doorOn(b, r, 'S', -11, 1.4, 2.4, 'door');
  windowRow(b, r, 'S', r.x0 + 3, r.x1 - 3, 5.2, 2.2, 2.6, 1.3, [{ at: -20, half: 3.6 }, { at: -11, half: 2 }]);
  windowRow(b, r, 'N', r.x0 + 3, r.x1 - 3, 5.2, 2.2, 2.6, 1.3);
  doorOn(b, r, 'W', -43, 1.4, 2.4, 'door');
  doorOn(b, r, 'E', -47, 1.4, 1.4, 'opening', 2.4); // jalur conveyor bahan bakar

  // cerobong: dimodelkan sebagai mesin CHIMNEY_01 (js/three/machinery/stations/boiler.js)

  // tangki air umpan
  addTank(b, -40, -40, 2.2, 5, { ladderAngle: 2.2 });

  return b.build(materials);
}

/* ================= SHED BAHAN BAKAR (FIBRE / SHELL) ================= */
export function buildFuelShed({ materials }) {
  const b = new ModelBuilder('fuel-shed');
  const r = BUILD.fuelShed;

  b.box(r.cx, 0, r.cz, r.w, 0.3, r.d, COLOR.concreteLight);
  b.box(r.cx, 0.3, r.z0 + 0.2, r.w, 1.4, 0.4, COLOR.concreteDark);
  b.box(r.x0 + 0.2, 0.3, r.cz, 0.4, 1.4, r.d, COLOR.concreteDark);
  b.box(r.x1 - 0.2, 0.3, r.cz, 0.4, 1.4, r.d, COLOR.concreteDark);

  for (const x of [0.5, 8, 15.5]) {
    for (const z of [-49.5, -38.5]) b.box(x, 0.3, z, 0.5, 6.2, 0.5, COLOR.steelGreen, { mat: 'metal' });
  }
  b.box(r.cx, 6.0, r.z0 + 0.25, r.w, 0.5, 0.35, COLOR.steel, { mat: 'metal' });
  b.box(r.cx, 6.0, r.z1 - 0.25, r.w, 0.5, 0.35, COLOR.steel, { mat: 'metal' });
  b.box(r.cx, 6.5, r.cz, r.w + 1.6, 0.35, r.d + 1.6, COLOR.roof, { mat: 'roof' });

  // tumpukan fibre & shell
  b.cyl(4, 0.3, -45, 0.4, 3.2, 2.6, COLOR.fibre, { seg: 10 });
  b.cyl(11, 0.3, -44, 0.4, 3.6, 3.0, COLOR.fibre, { seg: 10 });
  b.cyl(8, 0.3, -48.5, 0.3, 2.2, 1.8, COLOR.fibre, { seg: 10 });
  b.cyl(13, 0.3, -41, 0.3, 2.0, 1.6, COLOR.shell, { seg: 10 });

  return b.build(materials);
}

/* ================= CPO STORAGE ================= */
export function buildCpoStorage({ materials }) {
  const b = new ModelBuilder('cpo-storage');
  const r = BUILD.cpo;

  // bund (tanggul pengaman) + lantai
  b.box(r.cx, 0, r.cz, r.w, 0.2, r.d, COLOR.concrete);
  const t = 0.4;
  b.box(r.cx, 0.2, r.z0 + t / 2, r.w, 0.9, t, COLOR.concreteLight);
  b.box(r.cx, 0.2, r.z1 - t / 2, r.w, 0.9, t, COLOR.concreteLight);
  b.box(r.x0 + t / 2, 0.2, r.cz, t, 0.9, r.d, COLOR.concreteLight);
  b.box(r.x1 - t / 2, 0.2, r.cz, t, 0.9, r.d, COLOR.concreteLight);

  // tangki CPO + jembatan inspeksi: dimodelkan sebagai CPO_TANK_01..04 dan CPO_WALKWAY_01 (Tahap 3)

  // rumah pompa
  const p = BUILD.pumpHouse;
  b.box(p.cx, 0, p.cz, p.w, 3.4, p.d, COLOR.wall);
  b.box(p.cx, 0, p.cz, p.w + 0.1, 0.9, p.d + 0.1, COLOR.concreteDark);
  b.box(p.cx, 3.4, p.cz, p.w + 1.0, 0.3, p.d + 1.0, COLOR.roof, { mat: 'roof' });
  b.box(p.x0 - 0.05, 0.4, p.cz, 0.12, 2.4, 1.6, COLOR.door);

  // area bongkar tanker: gantry + truk tanker
  const tb = BUILD.tankerBay;
  for (const z of [-2.5, 1.5]) b.box(62.5, 0, z, 0.4, 5.2, 0.4, COLOR.steelGreen, { mat: 'metal' });
  b.box(62.5, 5.0, -0.5, 0.4, 0.4, 4.4, COLOR.steel, { mat: 'metal' });
  b.pipe([62.5, 5.0, -0.5], [62.5, 3.6, -0.5], 0.12, COLOR.pipeProcess);
  b.box(tb.cx, 0.12, tb.z1 - 0.3, tb.w - 1, 0.02, 0.15, COLOR.markYellow);
  addTruck(b, { x: 62.5, y: 0.12, z: -0.5, ry: Math.PI, type: 'tanker', cab: COLOR.truckRed });

  return b.build(materials);
}

/* ================= KERNEL STORAGE ================= */
export function buildKernelStorage({ materials }) {
  const b = new ModelBuilder('kernel-storage');
  const r = BUILD.kernel;

  steelHall(b, r, { eaveH: 6.5, rise: 2.4, bay: 6, openBand: false, wallColor: COLOR.wall });

  doorOn(b, r, 'N', 30, 4.5, 4.8, 'roller');
  doorOn(b, r, 'N', 42, 4.5, 4.8, 'roller');
  doorOn(b, r, 'E', 19, 1.4, 2.4, 'door');
  windowRow(b, r, 'N', r.x0 + 3, r.x1 - 3, 6, 4.6, 2.2, 1.0, [{ at: 30, half: 3.2 }, { at: 42, half: 3.2 }]);
  windowRow(b, r, 'S', r.x0 + 3, r.x1 - 3, 6, 4.6, 2.2, 1.0);

  // silo kernel: dimodelkan sebagai KERNEL_STORAGE_01..02 (Tahap 3)

  return b.build(materials);
}

/* ================= KOLAM LIMBAH ================= */
export function buildPonds({ materials }) {
  const b = new ModelBuilder('effluent-ponds');
  for (const p of BUILD.ponds) {
    const t = 1.2;
    b.box(p.cx, 0, p.cz, p.w, 0.3, p.d, COLOR.earth);
    b.box(p.cx, 0.3, p.z0 + t / 2, p.w, 0.5, t, COLOR.earth);
    b.box(p.cx, 0.3, p.z1 - t / 2, p.w, 0.5, t, COLOR.earth);
    b.box(p.x0 + t / 2, 0.3, p.cz, t, 0.5, p.d - 2 * t, COLOR.earth);
    b.box(p.x1 - t / 2, 0.3, p.cz, t, 0.5, p.d - 2 * t, COLOR.earth);
    b.box(p.cx, 0.3, p.cz, p.w - 2 * t, 0.12, p.d - 2 * t, COLOR.water, { mat: 'water' });
    // aerator terapung
    for (const k of [-0.25, 0.25]) b.cyl(p.cx + p.w * k, 0.42, p.cz, 0.5, 0.7, 0.35, COLOR.steelLight, { seg: 10, mat: 'metal' });
  }
  return b.build(materials);
}
