import { COLOR as C } from '../../factory/palette.js';
import {
  tankV, ladder, levelGauge, pump, gateValve, butterflyValve, gauge, motor, gearbox, platform,
  railLine, pipeRun, flange, V,
} from '../components.js';
import { pylon } from '../../factory/parts.js';

/**
 * Clarification Station: sand trap, crude oil tank, continuous settling tank (CST),
 * oil tank, sludge tank + jaringan pipa penghubung.
 * Pondasi cincin dari Tahap 2: (42,-24), (48,-24), (45,-8); puncak plinth y = 0.8.
 */

function nozzle(b, x, y, z, dir, r, len = 0.5) {
  const e = V.add([x, y, z], dir, len);
  b.pipe([x, y, z], e, r, C.pipeProcess);
  flange(b, e, dir, r);
}

export function registerClarification(reg) {
  /* ---------- SAND TRAP TANK ---------- */
  reg.define({
    id: 'SAND_TRAP_TANK_01', type: 'tank', name: 'Sand Trap Tank', station: 'clarification',
    position: [37.4, 0.28, -24.5], label: [0, 6.8, 0],
  }, (b) => {
    const top = tankV(b, 0, 0, 0, 1.4, 2.2, { bottom: 'legs-cone', legs: 1.0, roof: 'cone', coneH: 0.5, rings: 1, color: C.vessel });
    nozzle(b, 0, 2.92, 1.4, [0, 0, 1], 0.28, 0.4);                        // inlet minyak kasar (y dunia 3.2)
    b.pipe([0, 1.0, 0], [0, 0.55, 0], 0.14, C.pipeSludge);                 // buang pasir
    gateValve(b, 0, 0.45, 0, 'x', 0.14);
    b.boxC(1.3, top - 0.4, 0, 0.5, 0.25, 0.9, C.steel, { mat: 'metal' });  // launder overflow
    levelGauge(b, 1.45, 2.4, -0.4, 1.8, 0.55, 0);
    ladder(b, -1.45, 0, 0.3, top + 0.2, Math.PI);
    platform(b, 0, top + 0.05, 0, 1.2, 1.2, { open: ['S'] });
    gauge(b, 0, top - 0.5, -1.45, 'z', 0.12);
  });

  /* ---------- CRUDE OIL TANK ---------- */
  reg.define({
    id: 'CRUDE_OIL_TANK_01', type: 'tank', name: 'Crude Oil Tank (COT)', station: 'clarification',
    position: [42, 0.8, -24], label: [0, 7.2, 0],
  }, (b) => {
    const R = 2.2;
    const top = tankV(b, 0, 0, 0, R, 4.5, { roof: 'flat', lagging: true, rings: 3, color: C.tank });
    b.cyl(0, 2.0, 0, R + 0.06, R + 0.06, 0.28, C.paintGreen, { seg: 24, mat: 'metal' });
    // manhole, vent, agitator drive, level transmitter di atap
    b.cyl(0.9, top + 0.18, 0.6, 0.35, 0.35, 0.22, C.steelDark, { seg: 12, mat: 'metal' });
    b.cyl(-0.9, top + 0.18, -0.7, 0.12, 0.12, 0.7, C.steelLight, { seg: 8 });
    b.cyl(-0.9, top + 0.88, -0.7, 0.0, 0.25, 0.25, C.steelDark, { seg: 10 });
    gearbox(b, 0, top + 0.55, 0, 0.6, 0.6, 0.6);
    motor(b, [0, top + 1.3, 0], [0, -1, 0], { len: 0.85, r: 0.3 });
    // nozzle inlet (barat, dari sand trap) & outlet ke CST (timur) + pompa transfer
    nozzle(b, -2.14, 0.6, -0.5, [-1, 0, 0], 0.28, 0.45);
    nozzle(b, 2.2, 0.6, 0.0, [1, 0, 0], 0.28, 0.45);
    pump(b, 0, 0.45, 3.5, 'x', { r: 0.38 });
    pipeRun(b, [[1.0, 0.5, 3.5], [3.3, 0.5, 3.5], [3.3, 0.6, 0.0], [2.2, 0.6, 0.0]], 0.2, C.pipeProcess);
    pipeRun(b, [[-1.0, 0.5, 3.5], [-2.7, 0.5, 3.5], [-2.7, 0.6, -0.5], [-2.14, 0.6, -0.5]], 0.2, C.pipeProcess);
    // koil steam (nozzle masuk/keluar) + level gauge + tangga
    for (const dy of [0.3, 0.7]) b.pipe([R - 0.05, dy, 1.1], [R + 0.45, dy, 1.1], 0.06, C.pipeSteam);
    levelGauge(b, 0, 0.4, -R, 3.8, 0.62, -Math.PI / 2);
    ladder(b, Math.cos(2.4) * (R + 0.12), 0, Math.sin(2.4) * (R + 0.12), top + 0.3, 2.4);
    platform(b, 0, top + 0.05, 0, 1.6, 1.6, { open: ['S'] });
  });

  /* ---------- CONTINUOUS SETTLING TANK ---------- */
  reg.define({
    id: 'CST_01', type: 'tank', name: 'Continuous Settling Tank (CST)', station: 'clarification',
    position: [48, 0.8, -24], label: [0, 8.2, 0],
  }, (b) => {
    const R = 3.0;
    // pedestal penahan kerucut
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      b.box(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4, 0.3, 0.5, 0.3, C.steel, { mat: 'metal' });
    }
    const top = tankV(b, 0, 0, 0, R, 3.4, { bottom: 'cone', roof: 'dome', coneH: 0.7, rings: 3, lagging: true, color: C.tank });
    b.cyl(0, 2.2, 0, R + 0.06, R + 0.06, 0.25, C.paintBlue, { seg: 24, mat: 'metal' });
    // jembatan kerja melintasi diameter + penggerak rake (gearbox + motor)
    b.boxC(0, top + 0.55, 0, R * 2 + 0.8, 0.1, 0.9, C.steelLight, { mat: 'metal' });
    for (const s of [-1, 1]) {
      b.boxC(0, top + 0.45, s * 0.45, R * 2 + 0.8, 0.2, 0.08, C.steel, { mat: 'metal' });
      railLine(b, [-R - 0.4, s * 0.45], [R + 0.4, s * 0.45], top + 0.6, { h: 0.9 });
    }
    b.cyl(0, top + 0.6, 0, 0.55, 0.55, 0.5, C.castIron, { seg: 14, mat: 'metal' });
    gearbox(b, 0, top + 1.35, 0, 0.8, 0.8, 0.8);
    motor(b, [0, top + 2.3, 0], [0, -1, 0], { len: 1.1, r: 0.36 });
    // outlet skimmer (oil) di sisi selatan & lubang sludge di dasar
    pipeRun(b, [[0, 4.2, R], [0, 4.2, R + 0.5]], 0.25, C.pipeProcess);
    b.pipe([0, 0.15, 0], [0, 0.05, 0], 0.22, C.pipeSludge);
    pipeRun(b, [[0.0, 3.0, R], [0.0, 3.0, R + 0.35]], 0.12, C.pipeWater);
    // sight glass + level gauge + tangga
    levelGauge(b, 0, 1.2, R + 0.05, 3.0, 0.7, Math.PI / 2);
    gauge(b, 1.5, 2.6, R - 0.35, 'z', 0.13);
    ladder(b, Math.cos(0.4) * (R + 0.12), 0, Math.sin(0.4) * (R + 0.12), top + 0.7, 0.4);
  });

  /* ---------- OIL TANK ---------- */
  reg.define({
    id: 'OIL_TANK_01', type: 'tank', name: 'Oil Tank', station: 'clarification',
    position: [45, 0.8, -8], label: [0, 7.0, 0],
  }, (b) => {
    const R = 2.4;
    const top = tankV(b, 0, 0, 0, R, 4.0, { roof: 'flat', lagging: true, rings: 3, color: C.tank });
    b.cyl(0, 1.9, 0, R + 0.06, R + 0.06, 0.3, C.oilGold, { seg: 24, mat: 'metal' });  // pita identitas (minyak)
    b.cyl(0.8, top + 0.18, -0.5, 0.3, 0.3, 0.2, C.steelDark, { seg: 12, mat: 'metal' });
    b.cyl(-0.9, top + 0.18, 0.7, 0.12, 0.12, 0.7, C.steelLight, { seg: 8 });
    b.cyl(-0.9, top + 0.88, 0.7, 0.0, 0.25, 0.25, C.steelDark, { seg: 10 });
    nozzle(b, 0, top - 0.1, -R + 0.1, [0, 1, 0], 0.22, 0.3);                       // inlet dari CST (atas)
    nozzle(b, 0, 0.2, -R, [0, 0, -1], 0.3, 0.4);                                   // outlet ke header CPO
    gateValve(b, 0, 0.2, -R - 0.9, 'z', 0.3);
    levelGauge(b, Math.cos(1.2) * R, 0.4, Math.sin(1.2) * R, 3.6, 0.58, 1.2);
    ladder(b, Math.cos(2.6) * (R + 0.12), 0, Math.sin(2.6) * (R + 0.12), top + 0.3, 2.6);
    platform(b, 0, top + 0.05, 0, 1.6, 1.6, { open: ['N'] });
    pump(b, 0, 0.4, 3.6, 'x', { r: 0.4 });
  });

  /* ---------- SLUDGE TANK ---------- */
  reg.define({
    id: 'SLUDGE_TANK_01', type: 'tank', name: 'Sludge Tank', station: 'clarification',
    position: [50.6, 0.28, -8], label: [0, 6.6, 0],
  }, (b) => {
    const R = 1.8;
    const top = tankV(b, 0, 0, 0, R, 3.4, { roof: 'dome', coneH: 0.6, rings: 2, color: 0xb2b9b4 });
    b.cyl(0, 0.0, 0, R + 0.15, R + 0.15, 0.3, C.concreteDark, { seg: 24 });
    b.cyl(0, 1.5, 0, R + 0.05, R + 0.05, 0.35, C.pipeSludge, { seg: 24, mat: 'metal' });   // pita identitas (lumpur)
    nozzle(b, 0, 0.85, -R, [0, 0, -1], 0.22, 0.35);                                        // inlet dari CST
    nozzle(b, R, 0.5, 0, [1, 0, 0], 0.22, 0.45);                                            // outlet ke kolam limbah
    gateValve(b, R + 0.9, 0.5, 0, 'x', 0.22);
    b.cyl(0.4, top + 0.45, 0, 0.14, 0.14, 0.7, C.steelLight, { seg: 8 });
    levelGauge(b, Math.cos(0.9) * R, 0.5, Math.sin(0.9) * R, 2.9, 0.4, 0.9);
    ladder(b, Math.cos(2.4) * (R + 0.12), 0.0, Math.sin(2.4) * (R + 0.12), top + 0.2, 2.4);
  });

  /* ---------- PIPA PENGHUBUNG ---------- */
  reg.define({
    id: 'CLARIF_PIPING_01', type: 'piping', name: 'Jaringan Pipa Klarifikasi', station: 'clarification',
    position: [0, 0, 0], label: [40, 4.0, -18],
  }, (b) => {
    // 1. minyak kasar dari Press Station (lanjutan pipa Tahap 2) -> Sand Trap
    pipeRun(b, [[24, 3.2, -18], [37.4, 3.2, -18], [37.4, 3.2, -23.1]], 0.28, C.pipeProcess, { flow: 'oil' });
    gateValve(b, 31, 3.2, -18, 'x', 0.28);
    for (const x of [29, 34]) {
      b.box(x, 0.28, -18, 0.22, 2.7, 0.22, C.steel, { mat: 'metal' });
      b.boxC(x, 3.0, -18, 0.7, 0.1, 0.5, C.steel, { mat: 'metal' });
    }
    // 2. Sand Trap -> COT
    pipeRun(b, [[37.4, 1.28, -24.5], [37.4, 1.4, -24.5], [39.86, 1.4, -24.5]], 0.24, C.pipeProcess, { flow: 'oil' });
    gateValve(b, 38.6, 1.4, -24.5, 'x', 0.24);
    // 3. COT -> CST
    pipeRun(b, [[44.2, 1.4, -24], [45.0, 1.4, -24]], 0.24, C.pipeProcess, { flow: 'oil' });
    butterflyValve(b, 44.6, 1.4, -24, 'x', 0.24);
    // 4. CST (skimmer) -> Oil Tank (jalur atas)
    pipeRun(b, [[48, 5.0, -20.5], [48, 5.0, -12.5], [45, 5.0, -12.5], [45, 5.0, -9.5], [45, 4.9, -9.5]], 0.25, C.pipeProcess, { flow: 'oil' });
    for (const z of [-19.5, -14.5]) pylon(b, 48, z, 5.4, 2.4, 'z');
    butterflyValve(b, 48, 5.0, -16.0, 'z', 0.25);
    // 5. CST (sludge) -> Sludge Tank
    pipeRun(b, [[48, 0.95, -24], [50.6, 0.95, -24], [50.6, 0.95, -9.9]], 0.22, C.pipeSludge, { flow: 'sludge' });
    gateValve(b, 50.6, 0.95, -20.5, 'z', 0.22);
    // 6. Oil Tank -> header CPO (pipa Tahap 2)
    pipeRun(b, [[45, 1.0, -10.5], [45, 1.0, -17], [45, 1.7, -17]], 0.3, C.pipeProcess, { flow: 'oil' });
    gateValve(b, 45, 1.0, -13.5, 'z', 0.3);
    // 7. Sludge tank -> kolam limbah (stub)
    pipeRun(b, [[53.4, 0.78, -8], [55.5, 0.78, -8]], 0.22, C.pipeSludge, { flow: 'sludge' });
  });
}
