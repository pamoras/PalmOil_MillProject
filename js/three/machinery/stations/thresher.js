import { COLOR as C } from '../../factory/palette.js';
import {
  ring, motor, gearbox, beltConveyor, screwConveyor, bucketElevator, hopper, gauge, V,
} from '../components.js';

/**
 * Thresher Station: tippler lori, bunch feeder + feeder conveyor, thresher drum berputar,
 * conveyor buah (screw + elevator + distributor) dan conveyor tandan kosong (EFB).
 * Lantai gedung: y dunia 0.3 -> koordinat lokal y = y dunia - 0.3.
 */

/* ---------- TIPPLER ---------- */
function registerTippler(reg) {
  reg.define({
    id: 'TIPPLER_01', type: 'tippler', name: 'Cage Tippler', station: 'thresher',
    position: [-6, 0.3, -13], label: [0, 5.2, 0],
  }, (b) => {
    const piv = [1.6, 2.0];
    const t = -0.7; // dimiringkan ke timur (menuang ke feeder)
    const P = (px, py, z = 0) => [piv[0] + px * Math.cos(t) - py * Math.sin(t), piv[1] + px * Math.sin(t) + py * Math.cos(t), z];

    // rel + balok dasar
    for (const s of [-1, 1]) {
      b.box(0, 0, s * 1.45, 4.6, 0.3, 0.3, C.steel, { mat: 'metal' });
      b.box(0, 0.3, s * 0.55, 4.6, 0.1, 0.12, C.steelLight, { mat: 'metal' });
    }
    for (const x of [-2.1, 0, 2.1]) b.boxC(x, 0.15, 0, 0.3, 0.3, 3.2, C.steel, { mat: 'metal' });
    // menara A-frame penahan pivot
    for (const s of [-1, 1]) {
      b.box(piv[0], 0, s * 1.6, 0.3, piv[1] + 0.5, 0.3, C.paintGreen, { mat: 'metal' });
      b.strut([piv[0] - 1.8, 0.3, s * 1.6], [piv[0], piv[1] + 0.4, s * 1.6], 0.2, C.paintGreen);
      b.cylAxis('z', piv[0], piv[1], s * 1.6, 0.32, 0.32, 0.3, C.castIron, { seg: 12 });
    }
    b.cylAxis('z', piv[0], piv[1], 0, 0.12, 0.12, 3.4, C.steelLight, { seg: 8 });
    // cradle yang miring
    b.obox(P(-3.0, -0.5), P(0.2, -0.5), 2.3, 0.14, C.paintGreen);
    for (const s of [-1, 1]) b.obox(P(-3.0, 0.2), P(0.2, 0.2), 0.08, 1.4, C.paintGreen, { side: s * 1.15 });
    b.obox(P(-3.0, -0.5), P(-3.0, 1.2), 2.3, 0.12, C.steel);
    b.obox(P(-2.7, 0.0), P(-0.6, 0.0), 1.9, 0.5, C.fruitB, { mat: 'matte', lift: 0.3 });
    // silinder hidrolik
    for (const s of [-1, 1]) {
      const base = [-1.4, 0.45, s * 1.0];
      const tip = P(-1.1, -0.5, s * 1.0);
      const mid = V.lerp(base, tip, 0.55);
      b.pipe(base, mid, 0.13, C.paintBlue);
      b.pipe(mid, tip, 0.07, C.steelLight);
    }
    gauge(b, 2.3, 1.7, 1.75, 'z', 0.12);
  });
}

/* ---------- BUNCH FEEDER ---------- */
function registerFeeder(reg) {
  reg.define({
    id: 'BUNCH_FEEDER_01', type: 'feeder', name: 'Bunch Feeder & Feeder Conveyor', station: 'thresher',
    position: [-2.6, 0.3, -13], label: [1.5, 6.4, 0],
  }, (b) => {
    for (const sx of [-1.3, 1.3]) for (const sz of [-1.5, 1.5]) b.box(sx, 0, sz, 0.28, 1.7, 0.28, C.paintGreen, { mat: 'metal' });
    for (const s of [-1, 1]) b.boxC(0, 0.9, s * 1.5, 2.8, 0.18, 0.18, C.steel, { mat: 'metal' });
    hopper(b, 0, 1.6, 0, 3.0, 3.4, 1.0, 1.0, 1.6, C.paintGreen);
    b.boxC(0, 1.15, 0, 1.2, 0.3, 1.2, C.castIron);                                   // gate pengatur umpan
    b.pipe([0.6, 1.15, 0.9], [1.3, 1.5, 0.9], 0.06, C.steelLight);
    beltConveyor(b, [-1.0, 1.1, 0], [3.9, 5.2, 0], { width: 0.8, sideH: 0.34, legFloor: 0, legEvery: 2.4, cover: true, flow: 'fruit' });
    for (let t = 0.9; t < 4.6; t += 0.9) {        // cleat pengangkat
      b.boxC(-1.0 + t * 0.77, 1.1 + t * 0.64 + 0.2, 0, 0.05, 0.09, 0.72, C.beltBlack, { mat: 'matte' });
    }
  });
}

/* ---------- THRESHER ---------- */
function registerThresher(reg) {
  const Y = 2.9; // sumbu drum (lokal)
  const R = 1.1;
  reg.define({
    id: 'THRESHER_01', type: 'thresher', name: 'Thresher (Drum Pemipil)', station: 'thresher',
    position: [3.25, 0.3, -13], label: [0, 6.6, 0],
  }, (b, api) => {
    // rangka baja
    for (const sx of [-2.8, 0, 2.8]) for (const sz of [-1.6, 1.6]) b.box(sx, 0, sz, 0.3, 1.5, 0.3, C.paintGreen, { mat: 'metal' });
    for (const s of [-1, 1]) {
      b.boxC(0, 1.55, s * 1.6, 5.9, 0.28, 0.28, C.steel, { mat: 'metal' });
      b.strut([-2.8, 0.3, s * 1.6], [0, 1.5, s * 1.6], 0.12, C.steel);
      b.strut([2.8, 0.3, s * 1.6], [0, 1.5, s * 1.6], 0.12, C.steel);
    }
    for (const x of [-2.8, 0, 2.8]) b.boxC(x, 1.55, 0, 0.28, 0.28, 3.3, C.steel, { mat: 'metal' });
    // bearing pedestal
    for (const x of [-2.85, 2.85]) {
      b.box(x, 1.55, 0, 0.5, Y - 1.55 - 0.3, 0.7, C.castIron);
      b.cylAxis('x', x, Y, 0, 0.36, 0.36, 0.5, C.castIron, { seg: 12 });
    }
    // casing: end plate + batang stator + selubung tembus pandang
    for (const x of [-2.7, 2.7]) b.cylAxis('x', x, Y, 0, R + 0.28, R + 0.28, 0.12, C.paintDark, { seg: 20 });
    b.cylAxis('x', 0, Y, 0, R + 0.2, R + 0.2, 5.3, C.fenceMesh, { seg: 20, mat: 'mesh' });
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      b.boxC(0, Y + Math.cos(a) * (R + 0.2), Math.sin(a) * (R + 0.2), 5.3, 0.07, 0.07, C.steel, { mat: 'metal' });
    }
    // hopper bawah (penampung buah lepas) di bagian barat + chute EFB di ujung timur
    b.frustum(-0.8, 0.9, 0, 3.8, 0.9, 5.0, 2.7, 1.05, C.paintGreen);
    b.frustum(2.35, 1.0, 0, 0.7, 0.9, 1.5, 2.2, 1.7, C.paintDark);
    // hood masuk (barat) & pintu inspeksi
    hopper(b, -1.9, Y + R - 0.1, 0, 1.6, 1.6, 1.0, 1.0, 0.9, C.paintGreen);
    b.boxC(0, Y + R + 0.25, 0, 1.0, 0.1, 0.8, C.steelLight);
    gauge(b, -2.75, Y + 0.7, 1.4, 'z', 0.12);

    // penggerak: motor di bracket samping, V-belt + pelindung ke pulley poros
    b.box(1.5, 0, 2.7, 0.2, 2.0, 0.2, C.steel);
    b.box(3.0, 0, 2.7, 0.2, 2.0, 0.2, C.steel);
    b.boxC(2.25, 2.1, 2.5, 2.2, 0.12, 1.3, C.steel, { mat: 'metal' });
    motor(b, [2.0, Y, 2.4], [1, 0, 0], { len: 2.2, r: 0.5 });
    b.cylAxis('x', 3.35, Y, 2.4, 0.22, 0.22, 0.15, C.castIron, { seg: 12 });
    b.obox([3.35, Y + 0.72, 0], [3.35, Y + 0.22, 2.4], 0.12, 0.03, C.beltBlack, { mat: 'matte' });
    b.obox([3.35, Y - 0.72, 0], [3.35, Y - 0.22, 2.4], 0.12, 0.03, C.beltBlack, { mat: 'matte' });
    b.boxC(3.35, Y, 1.2, 0.35, 1.7, 3.1, C.fenceMesh, { mat: 'mesh' });

    // drum berputar (bagian animasi)
    api.spin([0, Y, 0], 'x', 2.2, (sb) => {
      for (let x = -2.4; x <= 2.41; x += 1.2) {
        ring(sb, 'x', x, 0, 0, R, 18, 0.12, 0.1, C.steelLight);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          sb.strut([x, 0, 0], [x, Math.cos(a) * R, Math.sin(a) * R], 0.07, C.steel);
        }
      }
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        sb.boxC(0, Math.cos(a) * R, Math.sin(a) * R, 5.1, 0.06, 0.06, C.paintOrange);
      }
      sb.pipe([-3.0, 0, 0], [3.5, 0, 0], 0.13, C.steelLight);
      for (let i = 0; i < 14; i++) {           // sirip pengaduk ulir
        const a = i * 0.9;
        sb.boxC(-2.3 + i * 0.35, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.3, 0.07, 0.26, C.steel, { rx: a });
      }
      sb.cylAxis('x', 3.35, 0, 0, 0.7, 0.7, 0.15, C.castIron, { seg: 18 });       // pulley besar
    });
  });
}

/* ---------- KONVEYOR BUAH ---------- */
function registerFruitHandling(reg) {
  reg.define({
    id: 'FRUIT_CONVEYOR_01', type: 'conveyor', name: 'Screw Conveyor Buah Lepas', station: 'thresher',
    position: [3.25, 0.3, 0], label: [0, 2.8, -10],
  }, (b) => {
    screwConveyor(b, [0, 0.7, -13], [0, 0.7, -7.9], { r: 0.32 });
    for (const z of [-12.2, -10, -8.2]) {
      for (const s of [-1, 1]) b.box(s * 0.35, 0, z, 0.1, 0.4, 0.1, C.steel);
      b.boxC(0, 0.35, z, 0.8, 0.06, 0.1, C.steel);
    }
  });

  reg.define({
    id: 'FRUIT_ELEVATOR_01', type: 'elevator', name: 'Fruit Elevator & Distributor Conveyor', station: 'thresher',
    position: [3.25, 0.3, -6.5], label: [4, 9.0, 0],
  }, (b) => {
    bucketElevator(b, 0, 0, 0, 8.6, { w: 0.9, d: 0.7 });
    b.boxC(0, 0.7, -0.7, 0.5, 0.5, 0.9, C.castIron);                              // sambungan dari screw
    beltConveyor(b, [0, 8.2, 0], [9.9, 8.2, 0], { width: 0.7, sideH: 0.3, cover: true, drive: true, flow: 'fruit' });
    for (const x of [4.95, 7.25, 9.55]) hopper(b, x, 7.3, 0, 0.7, 0.6, 0.45, 0.45, 0.5, C.paintGreen); // chute ke digester
    for (const x of [2.0, 5.5, 7.8]) {
      b.box(x, 0, 0.4, 0.15, 7.7, 0.15, C.steel, { mat: 'metal' });
      b.boxC(x, 7.8, 0.2, 0.15, 0.12, 0.7, C.steel, { mat: 'metal' });
    }
  });
}

/* ---------- KONVEYOR TANDAN KOSONG ---------- */
function registerEfb(reg) {
  reg.define({
    id: 'EFB_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Tandan Kosong (EFB)', station: 'thresher',
    position: [5.6, 0.3, 0], label: [0, 6.6, -20],
  }, (b) => {
    beltConveyor(b, [0, 0.9, -12.0], [0, 4.7, -24.6], { width: 0.7, sideH: 0.32, legFloor: 0, legEvery: 2.5, flow: 'efb' });
    beltConveyor(b, [0, 4.7, -24.6], [0, 4.95, -27.4], { width: 0.7, sideH: 0.32, drive: false, legFloor: 0, legEvery: 3, flow: 'efb' });
    // hopper EFB di luar dinding utara + talang ke truk
    hopper(b, -0.05, 2.5, -28.2, 1.2, 1.8, 0.5, 0.5, 2.1, C.paintGreen);
    for (const sx of [-0.55, 0.45]) for (const sz of [-28.9, -27.5]) b.box(sx, 0, sz, 0.14, 2.5, 0.14, C.steel);
    b.obox([-0.05, 2.3, -28.2], [-0.05, 1.7, -29.6], 0.5, 0.06, C.paintDark);
  });
}

export function registerThresherStation(reg) {
  registerTippler(reg);
  registerFeeder(reg);
  registerThresher(reg);
  registerFruitHandling(reg);
  registerEfb(reg);
}
