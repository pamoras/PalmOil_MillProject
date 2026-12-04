import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { BUILD } from '../layout.js';
import { steelHall, doorOn, windowRow, addTruck } from '../parts.js';

const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

/* ================= LOADING RAMP ================= */
export function buildLoadingRamp({ materials }) {
  const b = new ModelBuilder('loading-ramp');
  const r = BUILD.ramp;
  const H = r.deckH;
  const [iz0, iz1] = r.inclineZ;
  const incLen = iz1 - iz0;
  const incCz = (iz0 + iz1) / 2;

  // badan dek + permukaan
  b.box(r.cx, 0, r.cz, r.w, H, r.d, COLOR.concrete);
  b.box(r.cx, H, r.cz, r.w - 0.8, 0.06, r.d - 0.4, COLOR.concreteLight);

  // parapet tepi + pagar baja sisi barat
  b.box(r.x0 + 0.2, H, r.cz, 0.4, 0.5, r.d, COLOR.concreteDark);
  b.box(r.x1 - 0.2, H, r.cz, 0.4, 0.5, r.d, COLOR.concreteDark);
  b.box(r.x0 + 0.2, H + 0.5, r.cz, 0.12, 0.12, r.d, COLOR.safety, { mat: 'metal' });

  // hopper, conveyor penerima, dan lori: dimodelkan sebagai mesin (machinery/stations/loadingRamp.js)

  // tanjakan masuk (naik ke utara) + parapet
  b.wedge(r.cx, 0, incCz, r.w, incLen, H, COLOR.road, { ry: Math.PI });
  b.wedge(r.x0 + 0.2, 0, incCz, 0.4, incLen, H + 0.5, COLOR.concreteDark, { ry: Math.PI });
  b.wedge(r.x1 - 0.2, 0, incCz, 0.4, incLen, H + 0.5, COLOR.concreteDark, { ry: Math.PI });

  // kanopi baja di atas dek
  const cols = linspace(r.z0 + 1.5, r.z1 - 1.5, 7);
  const topY = H + 7;
  for (const z of cols) {
    b.box(r.x0 + 0.5, H, z, 0.5, 7, 0.5, COLOR.steelGreen, { mat: 'metal' });
    b.box(r.x1 - 0.5, H, z, 0.5, 7, 0.5, COLOR.steelGreen, { mat: 'metal' });
    b.box(r.cx, topY - 0.5, z, r.w + 1.0, 0.5, 0.35, COLOR.steel, { mat: 'metal' });
  }
  b.box(r.cx, topY, r.cz, r.w + 2.4, 0.35, r.d + 1.5, COLOR.roof, { mat: 'roof' });

  // truk TBS di dek
  addTruck(b, { x: -45.5, y: H + 0.06, z: -18, ry: Math.PI / 2, type: 'ffb', cab: COLOR.truckGreen });
  addTruck(b, { x: -45.5, y: H + 0.06, z: -3, ry: -Math.PI / 2, type: 'ffb', cab: COLOR.truckBlue });

  return b.build(materials);
}

/* ================= GEDUNG UTAMA PKS ================= */
export function buildMainHall({ materials }) {
  const b = new ModelBuilder('main-hall');
  const r = BUILD.hall;

  steelHall(b, r, { wallH: 4.2, eaveH: 9, rise: 3.2, bay: 5, openBand: true });

  // bukaan sterilizer (barat) + rel lori & bantalan
  const tracks = [-20, -13, -6];
  for (const z of tracks) {
    doorOn(b, r, 'W', z, 3.6, 3.6, 'opening');
    for (const dz of [-0.55, 0.55]) b.box(-35, 0.28, z + dz, 10, 0.1, 0.12, COLOR.steelLight, { mat: 'metal' });
    for (let x = -39.6; x < -36.3; x += 1.2) b.box(x, 0.12, z, 0.35, 0.16, 2.0, COLOR.concreteDark);
  }

  // selatan
  doorOn(b, r, 'S', -10, 5, 4.0, 'roller');
  doorOn(b, r, 'S', -24, 1.4, 2.4, 'door');
  doorOn(b, r, 'S', 8, 1.4, 2.4, 'door');
  windowRow(b, r, 'S', r.x0 + 2.5, r.x1 - 2.5, 5, 2.0, 2.6, 1.3, [
    { at: -10, half: 3.8 }, { at: -24, half: 2 }, { at: 8, half: 2 },
  ]);

  // utara
  doorOn(b, r, 'N', -20, 1.4, 2.4, 'door');
  doorOn(b, r, 'N', -5, 1.4, 2.4, 'door');
  windowRow(b, r, 'N', r.x0 + 2.5, r.x1 - 2.5, 5, 2.0, 2.6, 1.3, [
    { at: -20, half: 2 }, { at: -5, half: 2 },
  ]);

  // timur (menuju Area Produksi)
  doorOn(b, r, 'E', -13, 4, 4.0, 'opening'); // bukaan jalur conveyor cake (CAKE_CONVEYOR_01)
  windowRow(b, r, 'E', r.z0 + 3, r.z1 - 3, 5, 2.0, 2.6, 1.3, [{ at: -13, half: 3.2 }]);

  return b.build(materials);
}

/* ================= AREA PRODUKSI ================= */
export function buildProductionArea({ materials }) {
  const b = new ModelBuilder('production-area');
  const r = BUILD.production;

  // pelat beton + kerb + garis keselamatan
  b.box(r.cx, 0, r.cz, r.w, 0.28, r.d, COLOR.concreteLight);
  const ct = 0.3;
  b.box(r.cx, 0.28, r.z0 + ct / 2, r.w, 0.25, ct, COLOR.concreteDark);
  b.box(r.cx, 0.28, r.z1 - ct / 2, r.w, 0.25, ct, COLOR.concreteDark);
  b.box(r.x0 + ct / 2, 0.28, r.cz, ct, 0.25, r.d, COLOR.concreteDark);
  b.box(r.x1 - ct / 2, 0.28, r.cz, ct, 0.25, r.d, COLOR.concreteDark);
  const m = 0.9;
  b.box(r.cx, 0.28, r.z0 + m, r.w - 2 * m, 0.02, 0.15, COLOR.safety);
  b.box(r.cx, 0.28, r.z1 - m, r.w - 2 * m, 0.02, 0.15, COLOR.safety);
  b.box(r.x0 + m, 0.28, r.cz, 0.15, 0.02, r.d - 2 * m, COLOR.safety);
  b.box(r.x1 - m, 0.28, r.cz, 0.15, 0.02, r.d - 2 * m, COLOR.safety);

  // tapak mesin (Tahap 3): pondasi persegi di bawah kanopi
  for (const [x, z] of [[23.5, -22], [23.5, -9], [31, -22], [31, -9]]) {
    b.box(x, 0.28, z, 5, 0.22, 7, COLOR.concreteDark);
  }

  // cincin pondasi tangki klarifikasi (area terbuka timur)
  for (const [x, z] of [[42, -24], [48, -24], [45, -8]]) {
    b.cyl(x, 0.28, z, 3.2, 3.2, 0.5, COLOR.concreteDark, { seg: 28 });
    b.cyl(x, 0.28, z, 2.8, 2.8, 0.52, 0x4a534f, { seg: 28 });
  }

  // kanopi baja separuh barat (x 19..36)
  const cx = [20, 27.5, 35];
  const cz = linspace(-27, -3, 6);
  const eave = 9;
  for (const x of cx) for (const z of cz) b.box(x, 0.28, z, 0.5, eave, 0.5, COLOR.steelGreen, { mat: 'metal' });
  for (const z of cz) b.box(27.5, eave - 0.5, z, 16, 0.5, 0.35, COLOR.steel, { mat: 'metal' });
  for (const x of cx) b.box(x, eave - 0.5, -15, 0.35, 0.5, 25, COLOR.steel, { mat: 'metal' });
  b.box(27.5, eave, -15, 17.8, 0.35, 26.6, COLOR.roof, { mat: 'roof' });

  return b.build(materials);
}
