import { COLOR as C } from '../../factory/palette.js';
import { beltConveyor, railLine, gauge } from '../components.js';

/** Loading Ramp: conveyor penerima TBS, hopper pengisi lori, lori sterilizer. */
const TRACKS = [-20, -13, -6]; // z jalur rel (sama dengan rel sterilizer)

export function registerLoadingRamp(reg) {
  // ---- conveyor penerima di dek ramp (dek: y = 3.66) ----
  reg.define({
    id: 'FFB_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Penerima TBS', station: 'loading-ramp',
    position: [-42, 3.66, 0], label: [0, 3.2, -8],
  }, (b) => {
    beltConveyor(b, [0, 0.55, -26], [0, 0.55, 8], { width: 1.4, sideH: 0.4, legFloor: 0.0, legEvery: 3, drive: true, flow: 'fruit' });
    // diverter gate di tiap jalur (mengarahkan TBS ke hopper)
    for (const z of TRACKS) {
      b.boxC(1.0, 0.7, z, 0.55, 0.7, 2.3, C.paintOrange);
      b.pipe([1.15, 0.45, z - 1.35], [0.55, 1.05, z - 1.35], 0.06, C.steelLight);
    }
    // tali pengaman (pull-cord) + tombol e-stop sisi barat
    railLine(b, [-1.3, -26], [-1.3, 8], 0.0, { h: 1.1, post: 4, color: C.alarm });
    for (const z of [-24, -10, 4]) b.boxC(-1.3, 1.2, z, 0.14, 0.2, 0.14, C.alarm);
  });

  // ---- 3 hopper pengisi lori (chute dari conveyor melewati tepi ramp) ----
  TRACKS.forEach((tz, i) => {
    reg.define({
      id: `HOPPER_0${i + 1}`, type: 'hopper', name: `Hopper Pengisi Lori ${i + 1}`, station: 'loading-ramp',
      position: [-40, 0, tz], label: [0.8, 6.0, 0],
    }, (b) => {
      const a = [-1.2, 4.5, 0];
      const e = [1.5, 3.0, 0];
      b.obox(a, e, 2.2, 0.08, C.paintGreen, { mat: 'metal' });                                      // lantai talang
      for (const s of [-1, 1]) b.obox(a, e, 0.08, 0.6, C.paintGreen, { side: s * 1.1, lift: 0.28 }); // dinding samping
      b.boxC(-1.2, 4.7, 0, 0.5, 0.9, 2.4, C.steelDark);                                              // mulut penerima
      b.boxC(-0.4, 3.45, 0, 0.5, 0.25, 2.4, C.steel);                                                // braket ke dinding ramp
      for (const s of [-1, 1]) b.box(1.5, 0, s * 1.5, 0.2, 3.0, 0.2, C.steel);                       // kaki
      b.pipe([1.5, 1.5, -1.5], [1.5, 1.5, 1.5], 0.05, C.steel);
      b.boxC(1.45, 2.8, 0, 0.1, 0.45, 2.3, C.beltBlack, { mat: 'matte' });                           // skirt karet
      // pintu pengatur + silinder hidrolik
      b.boxC(1.5, 3.25, 0, 0.12, 0.55, 2.2, C.paintOrange);
      for (const s of [-1, 1]) {
        b.pipe([1.0, 3.9, s * 1.3], [1.5, 3.4, s * 1.3], 0.07, C.steelLight);
        b.pipe([0.6, 4.3, s * 1.3], [1.0, 3.9, s * 1.3], 0.1, C.paintBlue);
      }
      gauge(b, -1.0, 5.15, 1.1, 'y', 0.12);
    });
  });

  // ---- 3 lori (cage) sterilizer pada rel ----
  TRACKS.forEach((tz, i) => {
    const fill = i === 2 ? 0.45 : 1; // lori ke-3 setengah terisi
    reg.define({
      id: `LORI_0${i + 1}`, type: 'lori', name: `Lori Sterilizer ${i + 1}`, station: 'loading-ramp',
      position: [-38.0, 0, tz], label: [0, 3.9, 0], dynamic: true,
    }, (b) => {
      // roda + as pada rel (puncak rel y = 0.38)
      for (const sx of [-0.85, 0.85]) {
        for (const sz of [-0.55, 0.55]) b.cylAxis('z', sx, 0.6, sz, 0.22, 0.22, 0.1, C.steelDark, { seg: 10 });
        b.pipe([sx, 0.6, -0.72], [sx, 0.6, 0.72], 0.05, C.steel);
      }
      b.boxC(0, 0.78, 0, 2.5, 0.14, 1.9, C.paintDark);
      for (const s of [-1, 1]) b.boxC(0, 0.78, s * 0.95, 2.5, 0.2, 0.08, C.paintGreen);
      // rangka sangkar
      for (const sx of [-1.2, 1.2]) for (const sz of [-0.9, 0.9]) b.box(sx, 0.85, sz, 0.1, 1.85, 0.1, C.paintGreen);
      for (const y of [1.45, 2.3]) {
        for (const s of [-1, 1]) b.boxC(0, y, s * 0.9, 2.5, 0.05, 0.05, C.steel);
        for (const s of [-1, 1]) b.boxC(s * 1.2, y, 0, 0.05, 0.05, 1.9, C.steel);
      }
      for (const s of [-1, 1]) {
        b.boxC(0, 2.68, s * 0.9, 2.5, 0.07, 0.07, C.paintGreen);
        b.boxC(s * 1.2, 2.68, 0, 0.07, 0.07, 1.9, C.paintGreen);
        for (let x = -0.9; x <= 0.91; x += 0.3) b.box(x, 0.9, s * 0.9, 0.035, 1.75, 0.035, C.steel);
        for (let z = -0.6; z <= 0.61; z += 0.3) b.box(s * 1.2, 0.9, z, 0.035, 1.75, 0.035, C.steel);
      }
      // muatan TBS
      const top = 0.9 + 0.8 * fill;
      b.box(0, 0.88, 0, 2.2, top - 0.88 + 0.0, 1.7, C.fruitB);
      if (fill > 0.9) {
        b.box(-0.5, top, 0.2, 1.0, 0.5, 1.0, C.fruitA);
        b.box(0.5, top, -0.2, 1.0, 0.45, 1.0, C.fruitB);
        b.box(0, top + 0.4, 0, 0.8, 0.3, 0.7, C.fruitA);
      }
      // kopling
      for (const s of [-1, 1]) {
        b.boxC(s * 1.35, 0.78, 0, 0.2, 0.12, 0.2, C.castIron);
        b.pipe([s * 1.25, 0.78, 0], [s * 1.5, 0.78, 0], 0.04, C.steelLight);
      }
    });
  });
}
