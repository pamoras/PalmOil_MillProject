import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { BUILD } from '../layout.js';
import { steelHall, doorOn, windowRow, windowOn, addTruck } from '../parts.js';

/* ================= KANTOR ================= */
export function buildOffice({ materials }) {
  const b = new ModelBuilder('office');
  const r = BUILD.office;

  steelHall(b, r, {
    eaveH: 7.4, openBand: false, roof: 'flat', parapet: true, bay: 6,
    wallColor: COLOR.officeWall, columnColor: COLOR.steelGreen, colW: 0.4,
  });

  // pita aksen emerald antar lantai
  b.box(r.cx, 3.5, r.z0, r.w + 0.3, 0.35, 0.4, COLOR.steelGreen, { mat: 'metal' });
  b.box(r.cx, 3.5, r.z1, r.w + 0.3, 0.35, 0.4, COLOR.steelGreen, { mat: 'metal' });
  b.box(r.x0, 3.5, r.cz, 0.4, 0.35, r.d + 0.3, COLOR.steelGreen, { mat: 'metal' });
  b.box(r.x1, 3.5, r.cz, 0.4, 0.35, r.d + 0.3, COLOR.steelGreen, { mat: 'metal' });

  // pintu masuk utama (utara) + kanopi
  doorOn(b, r, 'N', -44, 2.4, 2.6, 'door');
  b.box(-44, 3.1, r.z0 - 1.3, 5, 0.25, 2.6, COLOR.steelGreen, { mat: 'metal' });
  for (const x of [-46.2, -41.8]) b.box(x, 0.3, r.z0 - 2.3, 0.2, 2.8, 0.2, COLOR.steel, { mat: 'metal' });

  // jendela 2 lantai
  for (const by of [1.7, 4.7]) {
    windowRow(b, r, 'N', r.x0 + 3, r.x1 - 3, 3, by, 1.8, 1.4, by < 3 ? [{ at: -44, half: 2.2 }] : []);
    windowRow(b, r, 'S', r.x0 + 3, r.x1 - 3, 3, by, 1.8, 1.4);
    windowRow(b, r, 'W', r.z0 + 2.5, r.z1 - 2.5, 3.5, by, 1.8, 1.4);
    windowRow(b, r, 'E', r.z0 + 2.5, r.z1 - 2.5, 3.5, by, 1.8, 1.4);
  }
  doorOn(b, r, 'S', -40, 1.2, 2.4, 'door');

  // perangkat atap
  b.box(-48, 7.75, 44, 2.2, 1.0, 1.6, COLOR.steelLight, { mat: 'metal' });
  b.box(-41, 7.75, 44, 2.2, 1.0, 1.6, COLOR.steelLight, { mat: 'metal' });
  b.box(-38, 7.75, 46, 2.4, 1.6, 2.4, COLOR.wallDark);

  return b.build(materials);
}

/* ================= POS KEAMANAN + PALANG ================= */
export function buildSecurity({ materials }) {
  const b = new ModelBuilder('security');
  const r = BUILD.security;

  b.box(r.cx, 0, r.cz, r.w + 0.4, 0.3, r.d + 0.4, COLOR.concreteLight);
  b.box(r.cx, 0.3, r.cz, r.w, 2.9, r.d, COLOR.wall);
  b.box(r.cx, 0.3, r.cz, r.w + 0.1, 0.8, r.d + 0.1, COLOR.concreteDark);
  b.box(r.cx, 3.2, r.cz, r.w + 1.4, 0.25, r.d + 1.4, COLOR.roof, { mat: 'roof' });

  windowOn(b, r, 'E', r.cz - 0.9, 1.6, 2.2, 1.2);
  windowOn(b, r, 'N', r.cx, 1.6, 3.4, 1.2);
  windowOn(b, r, 'S', r.cx, 1.6, 3.4, 1.2);
  windowOn(b, r, 'W', r.cz, 1.6, 2.6, 1.2);
  doorOn(b, r, 'E', r.cz + 1.1, 0.9, 2.1, 'door');

  // palang gerbang: lihat machinery/stations/weighbridge.js (BARRIER_GATE_01)
  return b.build(materials);
}

/* Jembatan timbang: lihat machinery/stations/weighbridge.js (WEIGHBRIDGE_01, WEIGHBRIDGE_BOOTH_01) */

/* ================= AREA PARKIR TRUK ================= */
export function buildParking({ materials, rng }) {
  const b = new ModelBuilder('truck-parking');
  const r = BUILD.parking;
  const bays = 12;
  const bw = r.w / bays;

  for (let i = 0; i <= bays; i++) b.box(r.x0 + i * bw, 0.12, r.cz, 0.15, 0.06, r.d - 2.6, COLOR.markWhite);
  b.box(r.cx, 0.12, r.z1 - 0.5, r.w, 0.06, 0.15, COLOR.markYellow);

  const cabs = [COLOR.truckGreen, COLOR.truckBlue, COLOR.truckRed, COLOR.truckWhite];
  const types = ['ffb', 'ffb', 'tanker', 'box'];
  const taken = [1, 2, 4, 5, 7, 9, 10];
  for (const i of taken) {
    const x = r.x0 + (i + 0.5) * bw;
    const north = rng() > 0.4;
    addTruck(b, {
      x, y: 0.12, z: r.cz + (north ? 0.4 : -0.4) + (rng() - 0.5) * 0.6,
      ry: north ? Math.PI / 2 : -Math.PI / 2,
      type: types[Math.floor(rng() * types.length)],
      cab: cabs[Math.floor(rng() * cabs.length)],
    });
  }
  return b.build(materials);
}
