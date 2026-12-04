import { COLOR as C } from '../../factory/palette.js';
import {
  motor, gearbox, beltConveyor, gateValve, gauge, ladder, levelGauge, pipeRun, flange, V,
} from '../components.js';

/**
 * Press Station: 3 lini digester + screw press (motor, gearbox, cage, cone hidrolik),
 * conveyor cake (fiber & nut), conveyor fiber ke boiler, dan jalur minyak kasar.
 * Lini sejajar sumbu z, x lini = 7.6 / 9.9 / 12.2 (dunia). Lantai hall: y dunia 0.3.
 */
const LINES = [7.6, 9.9, 12.2];
const PRESS_Y = 2.2;   // sumbu screw press (lokal, +0.3 = dunia)
const DIG_Z = -6.5;    // pusat digester (z dunia)

export function registerPressStation(reg) {
  LINES.forEach((x, i) => {
    const n = i + 1;

    /* ---------- DIGESTER ---------- */
    reg.define({
      id: `DIGESTER_0${n}`, type: 'digester', name: `Digester ${n}`, station: 'press',
      position: [x, 0.3, DIG_Z], label: [0, 8.4, 0],
    }, (b) => {
      // kaki penyangga + bracing
      for (const sx of [-0.85, 0.85]) for (const sz of [-0.85, 0.85]) b.box(sx, 0, sz, 0.22, 3.5, 0.22, C.paintGreen, { mat: 'metal' });
      for (const s of [-1, 1]) {
        b.boxC(0, 2.2, s * 0.85, 1.7, 0.14, 0.14, C.steel, { mat: 'metal' });
        b.boxC(s * 0.85, 2.2, 0, 0.14, 0.14, 1.7, C.steel, { mat: 'metal' });
        b.strut([-0.85, 0.3, s * 0.85], [0.85, 2.2, s * 0.85], 0.1, C.steel);
      }
      // cone bawah (ke inlet press), badan, flens, kubah
      b.cyl(0, 2.85, 0, 0.95, 0.38, 0.75, C.vessel, { seg: 20, mat: 'metal' });
      b.cyl(0, 3.6, 0, 0.95, 0.95, 1.9, C.vessel, { seg: 20, mat: 'metal' });
      for (const y of [3.9, 4.6, 5.3]) b.cyl(0, y, 0, 0.99, 0.99, 0.12, C.paintGreen, { seg: 20, mat: 'metal' });
      b.ellip(0, 5.5, 0, 0.95, 0.45, 0.95, C.vessel, { seg: 16 });
      b.cyl(0, 5.88, 0, 0.5, 0.5, 0.1, C.steelDark, { seg: 14, mat: 'metal' });
      // penggerak agitator (gearbox + motor vertikal)
      gearbox(b, 0, 6.25, 0, 0.7, 0.7, 0.7);
      motor(b, [0, 6.95, 0], [0, -1, 0], { len: 0.8, r: 0.3 });
      // inlet buah dari distributor conveyor
      b.pipe([0.6, 7.3, 0], [0.6, 5.7, 0], 0.2, C.paintGreen);
      flange(b, [0.6, 5.8, 0], [0, 1, 0], 0.2);
      // injeksi steam + valve, level gauge
      pipeRun(b, [[0, 4.2, -0.97], [0, 4.2, -1.7], [0, 5.9, -1.7]], 0.08, C.pipeSteam, { flow: 'steam' });
      gateValve(b, 0, 4.2, -1.3, 'z', 0.08);
      levelGauge(b, 0.0, 3.7, -1.0, 1.7, 0.6, -Math.PI / 2);
      gauge(b, 0.95, 4.5, 0.2, 'x', 0.11);
      if (n === 1) ladder(b, -1.1, 0, 0.0, 6.0, Math.PI);
    });

    /* ---------- SCREW PRESS ---------- */
    reg.define({
      id: `PRESS_0${n}`, type: 'screw-press', name: `Screw Press ${n}`, station: 'press',
      position: [x, 0.3, 0], label: [0, 4.6, -7],
    }, (b, api) => {
      // rangka + kaki
      for (const s of [-1, 1]) {
        b.boxC(s * 0.75, 1.5, -7.4, 0.2, 0.22, 12.6, C.steel, { mat: 'metal' });
        for (const z of [-13.0, -9.2, -4.6, -1.5]) b.box(s * 0.75, 0, z, 0.2, 1.4, 0.2, C.paintGreen, { mat: 'metal' });
      }
      for (const z of [-13.0, -8.0, -1.5]) b.boxC(0, 1.5, z, 1.7, 0.2, 0.2, C.steel, { mat: 'metal' });

      // motor listrik + kopling + gearbox
      motor(b, [0, PRESS_Y, -2.05], [0, 0, -1], { len: 2.3, r: 0.55 });
      b.cylAxis('z', 0, PRESS_Y, -3.45, 0.5, 0.5, 0.5, C.safety, { seg: 14, mat: 'mesh' });   // guard tembus pandang
      // kopling motor-gearbox berputar (terlihat lewat guard) + kipas pendingin di belakang motor
      api.spin([0, PRESS_Y, -3.45], 'z', 9, (sb) => {
        sb.cylAxis('z', 0, 0, 0, 0.3, 0.3, 0.42, C.paintOrange, { seg: 12 });
        for (let k = 0; k < 3; k++) sb.boxC(0, 0, 0, 0.8, 0.08, 0.45, C.steelLight, { rz: (k / 3) * Math.PI });
      });
      api.spin([0, PRESS_Y, -0.42], 'z', 9, (sb) => {
        sb.cylAxis('z', 0, 0, 0, 0.12, 0.12, 0.12, C.castIron, { seg: 8 });
        for (let k = 0; k < 4; k++) sb.boxC(0, 0, 0, 0.7, 0.1, 0.05, C.steelLight, { rz: (k / 4) * Math.PI });
      });
      gearbox(b, 0, PRESS_Y, -4.55, 1.2, 1.2, 1.7);
      // rumah inlet + flens
      b.boxC(0, PRESS_Y, -6.5, 1.3, 1.2, 2.2, C.paintGreen);
      b.boxC(0, PRESS_Y + 0.65, -6.5, 1.1, 0.1, 1.1, C.steelLight, { mat: 'metal' });
      // cage pengepres + ring penguat
      b.cylAxis('z', 0, PRESS_Y, -10.3, 0.62, 0.62, 5.4, C.castIron, { seg: 18 });
      for (let z = -12.7; z <= -7.9; z += 0.8) b.cylAxis('z', 0, PRESS_Y, z, 0.67, 0.67, 0.12, C.paintGreen, { seg: 18 });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        b.boxC(Math.sin(a) * 0.63, PRESS_Y + Math.cos(a) * 0.63, -10.3, 0.04, 0.04, 5.3, C.steelDark, { mat: 'metal' });
      }
      // talang minyak kasar di bawah cage + pipa keluar
      b.boxC(0, 1.15, -10.3, 1.5, 0.3, 5.5, C.steel, { mat: 'metal' });
      b.boxC(0, 1.32, -10.3, 1.25, 0.04, 5.2, C.oilGold, { mat: 'glow' });
      b.pipe([0, 1.0, -10.3], [0, 0.25, -10.3], 0.14, C.pipeProcess);
      // kerucut pengatur tekanan + silinder hidrolik
      b.cylAxis('z', 0, PRESS_Y, -13.6, 0.36, 0.62, 1.2, C.paintDark, { seg: 16 });
      for (const s of [-1, 1]) {
        b.pipe([s * 0.58, PRESS_Y + 0.3, -12.9], [s * 0.58, PRESS_Y + 0.3, -13.6], 0.1, C.paintBlue);
        b.pipe([s * 0.58, PRESS_Y + 0.3, -13.6], [s * 0.58, PRESS_Y + 0.3, -14.2], 0.05, C.steelLight);
      }
      gauge(b, 0.6, PRESS_Y + 0.55, -6.0, 'x', 0.11);
    });
  });

  /* ---------- CAKE CONVEYOR (fiber + nut) menuju Depericarper ---------- */
  reg.define({
    id: 'CAKE_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Cake (Fiber & Nut)', station: 'press',
    position: [0, 0, 0], label: [14, 3.2, -14.5],
  }, (b) => {
    beltConveyor(b, [7.4, 1.2, -14.5], [21.5, 1.2, -14.5], { width: 0.8, sideH: 0.3, legFloor: 0.1, legEvery: 3, drive: false, flow: 'cake' });
    beltConveyor(b, [21.5, 1.2, -14.5], [21.5, 5.0, -21.0], { width: 0.8, sideH: 0.3, legFloor: 0.28, legEvery: 3, cover: true, flow: 'cake' });
    b.obox([21.5, 4.8, -21.0], [23.3, 4.7, -21.0], 0.6, 0.06, C.paintGreen);
    for (const s of [-1, 1]) b.obox([21.5, 4.8, -21.0], [23.3, 4.7, -21.0], 0.05, 0.35, C.paintGreen, { side: s * 0.3, lift: 0.15 });
    for (const x of LINES) b.frustum(x, 1.45, -14.3, 0.8, 0.8, 1.4, 1.6, 0.8, C.paintGreen);   // corong penerima di bawah kerucut press
  });

  /* ---------- FIBER CONVEYOR: depericarper -> boiler (via gallery bahan bakar) ---------- */
  reg.define({
    id: 'FIBER_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Fiber ke Boiler', station: 'press',
    position: [0, 0, 0], label: [16, 6.8, -23.6],
  }, (b) => {
    beltConveyor(b, [25.8, 4.2, -21.0], [25.8, 4.2, -23.6], { width: 0.7, sideH: 0.3, legFloor: 0.28, legEvery: 2.6, cover: true, drive: false, flow: 'fibre' });
    beltConveyor(b, [25.8, 4.2, -23.6], [8.0, 5.4, -23.6], { width: 0.7, sideH: 0.3, legFloor: 0.3, legEvery: 3.2, cover: true, drive: false, flow: 'fibre' });
    beltConveyor(b, [8.0, 5.4, -23.6], [8.0, 5.45, -26.0], { width: 0.7, sideH: 0.3, cover: true, drive: true, flow: 'fibre' });
    for (const p of [[25.8, 4.2, -23.6], [8.0, 5.4, -23.6]]) b.boxC(p[0], p[1], p[2], 0.95, 0.6, 0.95, C.paintDark);   // rumah transfer
  });

  /* ---------- PIPA MINYAK KASAR (collector) ---------- */
  reg.define({
    id: 'CRUDE_OIL_PIPE_01', type: 'piping', name: 'Header Minyak Kasar', station: 'press',
    position: [0, 0, 0], label: [11.5, 2.0, -10.3],
  }, (b) => {
    for (const x of LINES) pipeRun(b, [[x, 1.3, -10.3], [x, 0.55, -10.3]], 0.14, C.pipeProcess, { flow: 'oil' });
    pipeRun(b, [[7.6, 0.55, -10.3], [13.5, 0.55, -10.3], [13.5, 0.55, -18.0], [13.5, 3.2, -18.0], [13.9, 3.2, -18.0]], 0.2, C.pipeProcess, { flow: 'oil' });
    gateValve(b, 13.5, 0.55, -14.0, 'z', 0.14);
    gateValve(b, 11.0, 0.55, -10.3, 'x', 0.14);
    // stub pipa proses (lumpur & air panas) dari hall menuju Area Produksi
    pipeRun(b, [[13.9, 3.2, -16.4], [13.1, 3.2, -16.4], [13.1, 1.7, -16.4]], 0.16, C.pipeSludge, { flow: 'sludge' });
    pipeRun(b, [[13.9, 3.2, -14.8], [13.1, 3.2, -14.8], [13.1, 1.7, -14.8]], 0.16, C.pipeWater, { flow: 'water' });
    gateValve(b, 13.5, 3.2, -16.4, 'x', 0.16, C.paintBlue);
  });
}
