import { COLOR as C } from '../../factory/palette.js';
import { addTruck } from '../../factory/parts.js';
import { railLine } from '../components.js';

/** Weighbridge: platform timbang, pos operator, truk pengangkut TBS. */
export function registerWeighbridge(reg) {
  const L = 15.2; // panjang platform
  const W = 3.4;

  reg.define({
    id: 'WEIGHBRIDGE_01', type: 'weighbridge', name: 'Jembatan Timbang (Platform)', station: 'weighbridge',
    position: [-62, 0, 44], label: [0, 5.2, 0],
  }, (b) => {
    // pit beton + deck baja
    for (const s of [-1, 1]) b.box(s * (W / 2 + 0.3), 0, 0, 0.35, 0.22, L + 0.8, C.concreteLight);
    b.box(0, 0.15, 0, W, 0.14, L, C.steelLight, { mat: 'metal' });
    for (let z = -L / 2 + 0.4; z < L / 2; z += 0.6) b.box(0, 0.29, z, W - 0.2, 0.02, 0.08, C.steel, { mat: 'metal' });  // plat anti-slip
    for (const s of [-1, 1]) {
      b.box(s * (W / 2 - 0.05), 0.0, 0, 0.2, 0.3, L, C.steelDark, { mat: 'metal' });                                   // balok samping
      b.box(s * (W / 2 - 0.2), 0.29, 0, 0.14, 0.18, L - 0.4, C.safety, { mat: 'metal' });                              // kerb pemandu roda
    }
    // load cell (6 titik) di bawah deck
    for (const s of [-1, 1]) for (const z of [-L / 2 + 1.0, 0, L / 2 - 1.0]) b.cyl(s * (W / 2 - 0.25), 0, z, 0.13, 0.15, 0.15, C.paintOrange, { seg: 8 });
    // pelat tanjakan kedua ujung
    b.wedge(0, 0, -L / 2 - 0.8, W, 1.6, 0.29, C.steel, { mat: 'metal' });
    b.wedge(0, 0, L / 2 + 0.8, W, 1.6, 0.29, C.steel, { ry: Math.PI, mat: 'metal' });
    // pagar pemandu luar
    for (const s of [-1, 1]) railLine(b, [s * (W / 2 + 0.7), -L / 2 - 1], [s * (W / 2 + 0.7), L / 2 + 1], 0.2, { h: 0.8, color: C.paintOrange });
    // kabinet junction box + konduit
    b.box(W / 2 + 1.1, 0, -L / 2 + 0.6, 0.7, 1.2, 0.4, C.paintDark);
    b.pipe([W / 2 + 0.4, 0.5, -L / 2 + 0.6], [W / 2 - 0.1, 0.2, -L / 2 + 0.6], 0.04, C.steelDark);
    // papan indikator berat (display LED)
    b.cyl(W / 2 + 1.4, 0, 4, 0.07, 0.09, 3.3, C.steelDark, { seg: 8 });
    b.boxC(W / 2 + 1.4, 3.4, 4, 0.18, 0.8, 1.9, C.paintDark);
    b.boxC(W / 2 + 1.3, 3.4, 4, 0.04, 0.35, 1.5, 0x7dffb2, { mat: 'glow' });
    // lampu lalu lintas masuk (selatan) dan keluar (utara)
    for (const z of [L / 2 + 1.6, -L / 2 - 1.6]) {
      b.cyl(-W / 2 - 1.0, 0, z, 0.05, 0.06, 2.6, C.steelDark, { seg: 8 });
      b.boxC(-W / 2 - 1.0, 2.9, z, 0.3, 0.8, 0.3, C.paintDark);
      b.boxC(-W / 2 - 1.0, 3.1, z + (z > 0 ? -0.16 : 0.16), 0.16, 0.16, 0.04, 0x3a1a18, { mat: 'glow' });
      b.boxC(-W / 2 - 1.0, 2.75, z + (z > 0 ? -0.16 : 0.16), 0.16, 0.16, 0.04, 0x58ff9a, { mat: 'glow' });
    }
  });

  reg.define({
    id: 'WEIGHBRIDGE_BOOTH_01', type: 'weighbridge-booth', name: 'Pos Operator Timbang', station: 'weighbridge',
    position: [-55.9, 0, 44], label: [0, 4.4, 0],
  }, (b) => {
    b.box(0, 0, 0, 2.4, 0.4, 3.4, C.concreteDark);
    b.box(0, 0.4, 0, 2.0, 2.4, 3.0, C.wall);
    // jendela panorama menghadap platform (barat) + jendela samping
    b.box(-1.04, 0.4 + 0.75, 0, 0.1, 1.1, 2.7, C.steelDark, { mat: 'metal' });
    b.box(-1.09, 0.4 + 0.8, 0, 0.06, 1.0, 2.5, C.glass, { mat: 'glass' });
    b.box(0, 0.4 + 0.9, -1.54, 1.0, 0.9, 0.06, C.glass, { mat: 'glass' });
    // pintu + tangga
    b.box(0.2, 0.4, 1.53, 0.9, 2.0, 0.08, C.door);
    b.box(0.2, 0.0, 2.0, 1.2, 0.2, 0.5, C.concreteLight);
    b.box(0.2, 0.2, 1.7, 1.2, 0.2, 0.3, C.concreteLight);
    // atap dengan overhang + lampu
    b.box(0, 2.8, 0, 3.0, 0.18, 4.0, C.roof, { mat: 'roof' });
    b.boxC(0.2, 2.65, 1.75, 0.5, 0.06, 0.2, C.lampGlow, { mat: 'glow' });
    // AC, antena, meja & monitor di dalam
    b.boxC(1.25, 1.9, 0.5, 0.5, 0.45, 0.85, C.lagging);
    b.cyl(1.52, 1.7, 0.5, 0.17, 0.17, 0.03, C.steelDark, { seg: 10 });
    b.pipe([0.6, 2.95, -1.0], [0.6, 4.1, -1.0], 0.03, C.steelLight);
    b.box(-0.55, 0.4, 0, 0.55, 0.9, 1.9, C.paintDark);
    b.boxC(-0.55, 1.45, 0.4, 0.05, 0.4, 0.55, 0x7dffb2, { mat: 'glow' });
  });

  // Truk TBS: posisi diatur oleh VehicleSystem (js/three/animation/VehicleSystem.js)
  [['TRUCK_FFB_01', C.truckGreen], ['TRUCK_FFB_02', C.truckBlue]].forEach(([id, cab], i) => {
    reg.define({
      id, type: 'truck', name: `Truk Pengangkut TBS ${i + 1}`, station: 'weighbridge',
      position: [-62, 0.29, 44], label: [0, 5.2, 0], dynamic: true,
    }, (b) => {
      addTruck(b, { ry: 0, type: 'ffb', cab });
    });
  });

  // Palang gerbang merah-putih: terbuka saat truk mendekat
  reg.define({
    id: 'BARRIER_GATE_01', type: 'barrier', name: 'Palang Gerbang Masuk', station: 'weighbridge',
    position: [0, 0, 0], label: [-62, 4.2, 50.2], dynamic: true,
  }, (b, api) => {
    b.box(-67.6, 0, 50.2, 0.5, 1.3, 0.5, C.steelDark, { mat: 'metal' });
    api.swing([-67.3, 1.15, 50.2], 'z', 0, 1.45, (sb) => {
      for (let i = 0; i < 10; i++) sb.boxC(0.5 + i, 0, 0, 1, 0.14, 0.14, i % 2 ? C.truckWhite : C.alarm, { mat: 'metal' });
      sb.boxC(-0.4, 0, 0, 0.6, 0.18, 0.18, C.steelDark, { mat: 'metal' });
    }, 'arm');
  });
}
