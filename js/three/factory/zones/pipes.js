import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { BUILD } from '../layout.js';
import { pylon } from '../parts.js';

/** Pipa & conveyor penghubung antar-gedung (uap, proses, CPO, limbah, bahan bakar, kernel). */
export function buildPipes({ materials }) {
  const b = new ModelBuilder('interconnect-pipes');

  /* 1. Uap & kondensat: Boiler -> Gedung Utama (melintasi jalan R4 di y=7) */
  for (const [x, r, col] of [[-22, 0.38, COLOR.pipeSteam], [-20, 0.38, COLOR.pipeSteam], [-18, 0.2, COLOR.pipeWater]]) {
    b.pipe([x, 7, -36.2], [x, 7, -25.8], r, col);
    if (col === COLOR.pipeSteam) b.flowPipe([[x, 7, -36.2], [x, 7, -25.8]], r, 'steam');
  }
  pylon(b, -21, -35, 7.4, 6, 'x');
  pylon(b, -21, -27.6, 7.4, 6, 'x');
  for (const x of [-22, -20, -18]) {
    b.pipe([x, 7, -36.2], [x, 5.3, -36.2], 0.2, COLOR.pipeSteam);
  }

  /* 2. Pipa proses: Gedung Utama -> Area Produksi */
  for (const [z, col] of [[-18, COLOR.pipeProcess], [-16.4, COLOR.pipeSludge], [-14.8, COLOR.pipeWater]]) {
    b.pipe([13.8, 3.2, z], [24, 3.2, z], 0.28, col);
    b.flowPipe([[13.8, 3.2, z], [24, 3.2, z]], 0.28, z === -18 ? 'oil' : z === -16.4 ? 'sludge' : 'water');
  }
  pylon(b, 16.5, -16.4, 3.6, 4.2, 'x');

  /* 3. Rak pipa utara Area Produksi (y=7) + jalur limbah ke kolam */
  const rz = -27.2;
  b.pipe([19.5, 7, rz], [50, 7, rz], 0.3, COLOR.pipeProcess);
  b.pipe([19.5, 7, rz - 0.9], [50, 7, rz - 0.9], 0.22, COLOR.pipeWater);
  for (let x = 20; x <= 50; x += 7.5) pylon(b, x, rz - 0.45, 7.4, 3, 'x');
  b.path([[50, 7, rz], [50, 7, -40], [50, 1.2, -40]], 0.3, COLOR.pipeSludge);
  b.flowPipe([[19.5, 7, rz], [50, 7, rz], [50, 7, -40], [50, 1.2, -40]], 0.3, 'sludge');
  pylon(b, 50, -35, 7.4, 2.4, 'x');

  /* 4. Jalur CPO: Area Produksi -> header di CPO Storage -> 4 tangki */
  b.path([[36, 1.7, -17], [57, 1.7, -17], [75, 1.7, -17]], 0.36, COLOR.pipeProcess);
  b.flowPipe([[36, 1.7, -17], [57, 1.7, -17], [75, 1.7, -17]], 0.36, 'oil');
  for (let x = 38; x <= 74; x += 4) b.box(x, 0.12, -17, 0.4, 1.2, 0.8, COLOR.concreteDark);
  for (const x of [63, 72]) {
    b.pipe([x, 1.7, -17], [x, 1.7, -20], 0.26, COLOR.pipeProcess);
    b.pipe([x, 1.7, -17], [x, 1.7, -14], 0.26, COLOR.pipeProcess);
    b.flowPipe([[x, 1.7, -17], [x, 1.7, -20]], 0.26, 'oil');
    b.flowPipe([[x, 1.7, -17], [x, 1.7, -14]], 0.26, 'oil');
  }
  b.path([[69, 1.7, -17], [69, 1.7, -2], [64, 1.7, -2]], 0.26, COLOR.pipeProcess);
  b.flowPipe([[69, 1.7, -17], [69, 1.7, -2], [64, 1.7, -2]], 0.26, 'oil');

  /* 5. Conveyor kernel: Area Produksi -> Kernel Storage (melintasi jalan R3) */
  b.box(30, 6.2, 5, 1.8, 1.6, 15.2, COLOR.wallDark);
  b.box(30, 6.9, 5, 1.85, 0.25, 15.2, COLOR.glass, { mat: 'glass' });
  for (const z of [0.6, 10]) pylon(b, 30, z, 6.2, 3.2, 'z');
  b.box(30, 0, -2.8, 1.6, 6.2, 1.6, COLOR.steelGreen, { mat: 'metal' });

  /* 6. Conveyor bahan bakar: Gedung Utama -> Fuel Shed (melintasi jalan R4) */
  b.box(8, 4.4, -32, 1.6, 1.6, 12.4, COLOR.wallDark);
  for (const z of [-35, -27.8]) pylon(b, 8, z, 4.4, 3.2, 'z');

  /* 7. Fuel Shed -> Boiler (belt) dan saluran gas buang ke cerobong */
  b.box(-3.5, 2.6, -47, 7, 0.7, 0.9, COLOR.pipeFuel, { mat: 'metal' });
  for (const x of [-6, -1]) b.box(x, 0.3, -47, 0.3, 2.3, 0.3, COLOR.steel, { mat: 'metal' });
  b.box(-8, 6.6, BUILD.chimney.z, 8, 1.4, 1.4, COLOR.steelLight, { mat: 'metal' });

  return b.build(materials);
}
