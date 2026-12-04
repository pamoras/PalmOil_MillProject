import { COLOR as C } from '../../factory/palette.js';
import {
  ring, motor, gearbox, pump, beltConveyor, screwConveyor, bucketElevator, hopper, tankV, gateValve,
  gauge, ladder, platform, levelGauge, railLine, pipeRun, flange, V,
} from '../components.js';

/**
 * Kernel Station: depericarper, nut silo, ripple mill, kernel separator (clay bath),
 * conveyor antar-mesin, dan Kernel Storage (2 silo + elevator). Mesin proses berada di
 * bawah kanopi Area Produksi pada 4 tapak mesin (puncak pondasi y dunia = 0.5).
 */
const PAD = 0.5;

export function registerKernelStation(reg) {
  /* ---------- DEPERICARPER ---------- */
  reg.define({
    id: 'DEPERICARPER_01', type: 'depericarper', name: 'Depericarper (Pemisah Fiber-Nut)', station: 'kernel',
    position: [24, PAD, -21], label: [0.8, 8.2, 0],
  }, (b, api) => {
    b.box(0, 0, 0, 5.0, 0.3, 4.6, C.steelDark, { mat: 'metal' });
    b.cyl(0, 0.3, 0, 0.7, 0.55, 1.2, C.paintGreen, { seg: 16, mat: 'metal' });               // corong bawah
    b.cyl(0, 1.5, 0, 0.55, 0.55, 5.0, C.paintGreen, { seg: 16, mat: 'metal' });             // kolom udara
    for (const y of [2.4, 3.6, 4.8, 6.0]) b.cyl(0, y, 0, 0.6, 0.6, 0.12, C.steelDark, { seg: 16, mat: 'metal' });
    b.ellip(0, 6.5, 0, 0.55, 0.3, 0.55, C.paintGreen, { seg: 12 });
    // inlet cake (barat) dari CAKE_CONVEYOR_01
    b.boxC(-0.75, 4.2, 0, 0.5, 0.5, 0.7, C.steelDark);
    // siklon fiber + katup rotary
    b.cyl(1.5, 5.1, 0, 0.75, 0.75, 1.2, C.vessel, { seg: 18, mat: 'metal' });
    b.cyl(1.5, 3.5, 0, 0.15, 0.75, 1.6, C.vessel, { seg: 18, mat: 'metal' });
    b.cyl(1.5, 3.15, 0, 0.25, 0.25, 0.4, C.castIron, { seg: 10, mat: 'metal' });
    b.obox([0.3, 6.1, 0], [1.2, 5.7, 0.3], 0.5, 0.5, C.paintGreen);                          // duct kolom -> siklon
    b.cyl(1.5, 6.3, 0, 0.12, 0.12, 0.7, C.steelLight, { seg: 8 });
    // fan induksi + motor + duct udara
    b.cylAxis('z', 0.9, 1.0, 1.6, 0.7, 0.7, 0.5, C.paintBlue, { seg: 16 });
    b.boxC(0.9, 1.7, 1.6, 0.4, 0.8, 0.4, C.paintBlue);
    pipeRun(b, [[0.9, 2.0, 1.6], [0.9, 2.0, 0.55], [0.3, 2.0, 0.0]], 0.28, C.paintBlue);
    motor(b, [0.9, 1.0, 2.7], [0, 0, -1], { len: 1.1, r: 0.32 });
    // drum polishing (berputar) di bagian bawah + motor
    api.spin([-1.5, 1.0, 0], 'x', 1.6, (sb) => {
      for (const x of [-1.0, 0, 1.0]) ring(sb, 'x', x, 0, 0, 0.6, 12, 0.1, 0.08, C.steelLight);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        sb.boxC(0, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 2.1, 0.05, 0.05, C.paintOrange);
      }
      sb.pipe([-1.2, 0, 0], [1.2, 0, 0], 0.07, C.steelLight);
    });
    for (const x of [-2.4, -0.6]) b.box(x, 0.3, -0.75, 0.2, 0.7, 0.2, C.steel);
    for (const x of [-2.4, -0.6]) b.box(x, 0.3, 0.75, 0.2, 0.7, 0.2, C.steel);
    motor(b, [-1.5, 0.75, -1.8], [1, 0, 0], { len: 1.0, r: 0.28 });
    ladder(b, 0.0, 0.3, -0.62, 6.3, -Math.PI / 2);
    gauge(b, 0.56, 3.0, 0.0, 'x', 0.12);
  });

  /* ---------- NUT SILO ---------- */
  reg.define({
    id: 'NUT_SILO_01', type: 'silo', name: 'Nut Silo (Pengering)', station: 'kernel',
    position: [31, PAD, -22], label: [0, 8.2, 0],
  }, (b) => {
    const R = 1.9;
    b.box(0, 0, 0, 5.0, 0.3, 7.0, C.steelDark, { mat: 'metal' });
    const top = tankV(b, 0, 0.3, 0, R, 3.2, { bottom: 'legs-cone', legs: 1.0, roof: 'cone', coneH: 0.8, rings: 2, color: C.tank });
    // pemanas udara + blower + duct ke kerucut
    b.box(0, 0.3, 2.6, 1.6, 1.8, 1.0, C.paintOrange);
    for (let k = 0; k < 4; k++) b.boxC(-0.6 + k * 0.4, 1.4, 3.13, 0.18, 1.2, 0.04, C.steelDark);
    motor(b, [1.2, 0.8, 2.6], [-1, 0, 0], { len: 0.9, r: 0.26 });
    pipeRun(b, [[0, 1.6, 2.1], [0, 1.6, 1.0], [0, 2.4, R * 0.5]], 0.3, C.paintOrange);
    // outlet bawah + katup + probe level + ladder + platform atas
    b.pipe([0, 1.3, 0], [0, 0.9, 0], 0.3, C.castIron);
    gateValve(b, 0, 0.75, 0, 'x', 0.22);
    b.pipe([R * 0.55, top - 0.8, 0], [R * 0.55, top - 0.3, 0], 0.05, C.steelLight);
    b.cyl(0.0, top + 0.8 + 0.3, 0, 0.5, 0.5, 0.3, C.steelDark, { seg: 12, mat: 'metal' });  // hatch inlet atas
    gauge(b, -R - 0.02, 3.2, 0, 'x', 0.12);
    ladder(b, Math.cos(2.4) * (R + 0.12), 0.3, Math.sin(2.4) * (R + 0.12), top - 0.1, 2.4);
    platform(b, -0.3, top - 0.1, 0, 1.0, 1.0, { open: ['N', 'W'] });
  });

  /* ---------- RIPPLE MILL ---------- */
  reg.define({
    id: 'RIPPLE_MILL_01', type: 'ripple-mill', name: 'Ripple Mill (Pemecah Nut)', station: 'kernel',
    position: [23.5, PAD, -9], label: [0, 5.2, 0],
  }, (b, api) => {
    b.box(0, 0, 0, 5.0, 0.25, 3.4, C.steelDark, { mat: 'metal' });
    for (const x of [-1.0, 1.0]) for (const z of [-0.8, 0.8]) b.box(x, 0.25, z, 0.25, 0.4, 0.25, C.steel, { mat: 'metal' });
    // housing rotor + ribbed plate + flens
    b.cylAxis('z', 0, 1.3, 0, 0.78, 0.78, 1.5, C.paintBlue, { seg: 18 });
    for (const z of [-0.8, 0.8]) b.cylAxis('z', 0, 1.3, z, 0.86, 0.86, 0.1, C.steelDark, { seg: 18 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      b.boxC(Math.sin(a) * 0.8, 1.3 + Math.cos(a) * 0.8, 0, 0.06, 0.06, 1.4, C.steelLight, { mat: 'metal' });
    }
    // hopper masuk, chute keluar
    hopper(b, 1.3, 2.0, 0, 1.6, 1.0, 0.6, 0.6, 1.0, C.paintBlue);
    b.frustum(0, 0.3, 0, 0.5, 0.5, 1.0, 1.0, 0.6, C.paintBlue);
    // poros, flywheel berputar, penggerak V-belt
    b.pipe([0, 1.3, -1.6], [0, 1.3, 1.6], 0.1, C.steelLight);
    api.spin([0, 1.3, 1.15], 'z', 2.2, (sb) => {
      sb.cylAxis('z', 0, 0, 0, 0.55, 0.55, 0.12, C.castIron, { seg: 16 });
      for (let k = 0; k < 4; k++) sb.boxC(0, 0, 0.0, 0.08, 1.0, 0.14, C.steelDark, { rz: (k / 4) * Math.PI });
    });
    motor(b, [-1.7, 0.7, 0.9], [0, 0, 1], { len: 1.0, r: 0.3 });
    b.boxC(-0.9, 1.0, 1.15, 1.9, 0.22, 0.16, C.fenceMesh, { mat: 'mesh' });
    gauge(b, 0.9, 1.6, 0.85, 'z', 0.1);
  });

  /* ---------- KERNEL SEPARATOR (clay bath) ---------- */
  reg.define({
    id: 'KERNEL_SEPARATOR_01', type: 'separator', name: 'Kernel Separator (Clay Bath)', station: 'kernel',
    position: [31, PAD, -9], label: [0, 8.0, 0],
  }, (b, api) => {
    const R = 1.3;
    b.box(0, 0, 0, 5.0, 0.25, 5.0, C.steelDark, { mat: 'metal' });
    const top = tankV(b, 0, 0.25, 0, R, 2.2, { bottom: 'legs-cone', legs: 0.8, roof: 'flat', rings: 1, color: C.paintGreen });
    // agitator berputar + gearbox/motor penggerak
    api.spin([0, top + 0.1, 0], 'y', 2.4, (sb) => {
      sb.pipe([0, 0.6, 0], [0, -2.0, 0], 0.07, C.steelLight);
      for (const k of [0, 1]) sb.boxC(0, -1.7, 0, 1.9, 0.1, 0.22, C.paintOrange, { ry: k * Math.PI / 2 });
    });
    gearbox(b, 0, top + 0.55, 0, 0.55, 0.5, 0.55);
    motor(b, [0, top + 1.3, 0], [0, -1, 0], { len: 0.85, r: 0.28 });
    // chute masuk dari belt cracked-mix, launder kernel, outlet shell
    b.obox([-2.0, top + 0.5, 0], [-0.6, top + 0.1, 0], 0.7, 0.06, C.paintGreen);
    b.boxC(0, top - 0.3, R + 0.35, 1.0, 0.25, 0.7, C.steel, { mat: 'metal' });
    b.obox([0, top - 0.4, R + 0.6], [-1.0, top - 0.6, R + 2.0], 0.6, 0.06, C.steel);
    b.pipe([0, 0.7, 0], [0, 0.3, 0], 0.18, C.pipeSludge);
    gateValve(b, 0.9, 0.55, 0, 'x', 0.15);
    // layar dewatering bergetar di atas pegas + pompa slurry
    b.boxC(1.9, 1.3, 1.5, 1.4, 0.18, 0.9, C.paintBlue, { rx: 0.15 });
    for (const sx of [1.4, 2.4]) for (const sz of [1.1, 1.9]) b.cyl(sx, 0.25, sz, 0.1, 0.1, 0.95, C.steelLight, { seg: 8, mat: 'metal' });
    pump(b, -1.7, 0.6, 1.8, 'x', { r: 0.3 });
    levelGauge(b, R + 0.05, 1.2, -0.5, 1.8, 0.7, 0);
    ladder(b, -R - 0.12, 0.25, -0.4, top + 0.1, Math.PI);
  });

  /* ---------- CONVEYOR ANTAR-MESIN KERNEL ---------- */
  reg.define({
    id: 'NUT_CONVEYOR_01', type: 'conveyor', name: 'Conveyor & Elevator Nut ke Silo', station: 'kernel',
    position: [0, 0, 0], label: [28.2, 9.6, -19.6],
  }, (b) => {
    beltConveyor(b, [24.0, 1.2, -19.6], [28.0, 1.2, -19.6], { width: 0.6, sideH: 0.26, legFloor: 0.5, legEvery: 2.5, drive: false, flow: 'nut' });
    bucketElevator(b, 28.2, -19.6, 0.9, 7.6, { w: 0.8, d: 0.6 });
    beltConveyor(b, [28.4, 7.4, -19.6], [30.6, 7.4, -21.6], { width: 0.6, sideH: 0.26, cover: true, drive: false, flow: 'nut' });
  });

  reg.define({
    id: 'NUT_FEED_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Umpan Nut ke Ripple Mill', station: 'kernel',
    position: [0, 0, 0], label: [27.2, 3.0, -16],
  }, (b) => {
    screwConveyor(b, [31.0, 1.3, -22.0], [27.4, 1.3, -22.0], { r: 0.22 });
    beltConveyor(b, [27.2, 1.0, -22.0], [27.2, 1.0, -12.5], { width: 0.6, sideH: 0.26, legFloor: 0.28, legEvery: 3, drive: false, flow: 'nut' });
    beltConveyor(b, [27.2, 1.0, -12.5], [27.2, 3.7, -10.0], { width: 0.6, sideH: 0.26, legFloor: 0.28, legEvery: 2, cover: true, flow: 'nut' });
    b.obox([27.2, 3.6, -10.0], [25.2, 3.5, -9.0], 0.5, 0.06, C.paintBlue);
  });

  reg.define({
    id: 'CRACKED_MIX_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Cracked Mixture', station: 'kernel',
    position: [0, 0, 0], label: [26.6, 5.6, -9],
  }, (b) => {
    beltConveyor(b, [24.0, 1.1, -9.0], [29.2, 4.6, -9.0], { width: 0.6, sideH: 0.26, legFloor: 0.5, legEvery: 2.6, cover: true, flow: 'mix' });
    b.boxC(23.7, 0.9, -9.0, 0.6, 0.5, 0.6, C.paintBlue);
  });

  reg.define({
    id: 'KERNEL_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Kernel ke Storage', station: 'kernel',
    position: [0, 0, 0], label: [30, 7.8, -5],
  }, (b) => {
    b.obox([31.0, 4.0, -7.7], [30.0, 3.9, -7.3], 0.6, 0.06, C.paintGreen);
    beltConveyor(b, [30.0, 3.9, -7.2], [30.0, 6.7, -3.0], { width: 0.6, sideH: 0.26, legFloor: 0.28, legEvery: 2.2, cover: true, flow: 'kernel' });
  });

  /* ---------- KERNEL STORAGE (2 silo + elevator) ---------- */
  [0, 1].forEach((i) => {
    reg.define({
      id: `KERNEL_STORAGE_0${i + 1}`, type: 'silo', name: `Kernel Storage Silo ${i + 1}`, station: 'kernel',
      position: [53, 0.04, i ? 22.5 : 15], label: [0, 17.0, 0],
    }, (b) => {
      const R = 2.6;
      const LEG = 3.0;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        b.box(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35, 0.3, LEG, 0.3, C.steel, { mat: 'metal' });
      }
      b.cyl(0, LEG - 0.15, 0, 2.7, 2.7, 0.3, C.steelDark, { seg: 20, mat: 'metal' });          // ring beam
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        b.strut([Math.cos(a) * 2.35, 0.2, Math.sin(a) * 2.35], [Math.cos(a + Math.PI / 3) * 2.35, LEG - 0.2, Math.sin(a + Math.PI / 3) * 2.35], 0.1, C.steel);
      }
      b.cyl(0, LEG, 0, 0.45, R, 2.0, C.tank, { seg: 20, mat: 'metal' });                        // kerucut pengeluaran
      b.cyl(0, LEG + 2.0, 0, R, R, 8.0, C.tank, { seg: 20, mat: 'metal' });                      // badan
      for (let y = LEG + 2.8; y < LEG + 10; y += 1.0) b.cyl(0, y, 0, R + 0.03, R + 0.03, 0.08, C.tankBand, { seg: 20, mat: 'metal' });
      b.cyl(0, LEG + 6, 0, R + 0.06, R + 0.06, 0.4, C.paintGreen, { seg: 20, mat: 'metal' });
      b.cyl(0, LEG + 10, 0, 0.5, R + 0.1, 1.8, C.tankRoof, { seg: 20, mat: 'metal' });          // atap
      b.cyl(0, LEG + 11.8, 0, 0.3, 0.3, 0.5, C.steelDark, { seg: 8, mat: 'metal' });
      // gate + spout pengisian truk
      b.pipe([0, LEG, 0], [0, LEG - 0.5, 0], 0.4, C.castIron);
      gateValve(b, 0, LEG - 0.75, 0, 'x', 0.3);
      b.pipe([0, LEG - 0.95, 0], [0, LEG - 1.8, 0], 0.3, C.paintOrange);
      // tangga + platform cincin di puncak badan + probe level
      ladder(b, Math.cos(0.5) * (R + 0.15), 0, Math.sin(0.5) * (R + 0.15), LEG + 10.1, 0.5);
      ring(b, 'y', 0, LEG + 10.05, 0, R + 0.5, 20, 0.1, 0.9, C.steelLight);
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        b.box(Math.cos(a) * (R + 0.9), LEG + 10.05, Math.sin(a) * (R + 0.9), 0.05, 1.0, 0.05, C.safety, { mat: 'metal' });
      }
      gauge(b, R + 0.02, LEG + 4, 0, 'x', 0.14);
      b.pipe([1.2, LEG + 10.6, 0.8], [1.2, LEG + 8.5, 0.8], 0.04, C.steelLight);
      if (i === 0) {
        // elevator + belt pengisi atas untuk kedua silo
        bucketElevator(b, -3.2, 3.75, 0, 17.3, { w: 1.0, d: 0.8 });
        beltConveyor(b, [-3.2, 16.4, 3.75], [0, 16.4, 3.75], { width: 0.6, sideH: 0.26, cover: true, drive: false, flow: 'kernel' });
        beltConveyor(b, [0, 16.4, -1.2], [0, 16.4, 8.7], { width: 0.6, sideH: 0.26, cover: true, legFloor: null, drive: false, flow: 'kernel' });
        b.box(-2.7, 0, 2.4, 0.2, 16.5, 0.2, C.steel, { mat: 'metal' });
        b.pipe([0, 16.1, 0], [0, LEG + 11.8, 0], 0.2, C.paintGreen);
        b.pipe([0, 16.1, 7.5], [0, LEG + 11.8, 7.5], 0.2, C.paintGreen);
      }
    });
  });
}
