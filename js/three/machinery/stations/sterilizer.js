import { COLOR as C } from '../../factory/palette.js';
import { ring, pipeRun, gateValve, gauge, V, flange } from '../components.js';

/**
 * Sterilizer Station: 3 bejana horizontal (22 m, dia 2.8 m) di atas jalur rel lori,
 * dengan pintu quick-opening, saddle, bracing, pipa steam, valve, dan header steam.
 * Koordinat lokal: x = x dunia, y = y dunia - 0.3 (lantai gedung), z = z dunia - z jalur.
 */
const TRACKS = [-20, -13, -6];
const X0 = -32;
const X1 = -10;
const R = 1.4;
const YC = 1.6; // pusat bejana (lokal)
const STEAM_X = [-29, -26.5, -24];
const HEADER_Z = -23.8;

export function registerSterilizer(reg) {
  TRACKS.forEach((tz, i) => {
    reg.define({
      id: `STERILIZER_0${i + 1}`, type: 'sterilizer', name: `Sterilizer ${i + 1}`, station: 'sterilizer',
      position: [0, 0.3, tz], label: [-21, 7.6, 0],
    }, (b, api) => {
      const len = X1 - X0;
      const cx = (X0 + X1) / 2;

      // ---- bejana ----
      b.cylAxis('x', cx, YC, 0, R, R, len, C.lagging, { seg: 24 });
      b.ellip(X1, YC, 0, 0.6, R, R, C.vessel, { seg: 16 });
      for (let x = X0 + 3; x < X1 - 1; x += 4) b.cylAxis('x', x, YC, 0, R + 0.04, R + 0.04, 0.2, C.paintGreen, { seg: 24 });
      for (const x of [X0 + 0.9, X1 - 0.9]) b.cylAxis('x', x, YC, 0, R + 0.07, R + 0.07, 0.35, C.lagDark, { seg: 24 });

      // ---- pintu quick-opening (ujung barat): flens tetap + daun pintu yang berayun ----
      b.cylAxis('x', X0 - 0.05, YC, 0, 1.6, 1.6, 0.3, C.paintDark, { seg: 24 });                  // flens badan
      b.cylAxis('x', X0 - 0.21, YC, 0, 1.3, 1.3, 0.02, C.voidDark, { seg: 20, mat: 'matte' });    // bukaan gelap (tampak saat pintu terbuka)
      const H = [X0 - 0.2, YC, 1.55];                                                             // engsel vertikal sisi +z
      api.swing(H, 'y', 0, 1.75, (sb) => {
        const rx = (x) => x - H[0];
        const rz = (z) => z - H[2];
        sb.cylAxis('x', rx(X0 - 0.35), 0, rz(0), 1.52, 1.52, 0.3, C.paintGreen, { seg: 24 });     // daun pintu
        sb.ellip(rx(X0 - 0.5), 0, rz(0), 0.32, 1.35, 1.35, C.vessel, { seg: 14 });                 // kubah
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          sb.boxC(rx(X0 - 0.2), Math.cos(a) * 1.55, rz(Math.sin(a) * 1.55), 0.36, 0.46, 0.3, C.steelDark, { rx: a });
        }
        sb.cylAxis('x', rx(X0 - 0.95), 0, rz(0), 0.13, 0.13, 0.25, C.castIron, { seg: 10 });       // hub handwheel
        ring(sb, 'x', rx(X0 - 1.0), 0, rz(0), 0.52, 12, 0.06, 0.06, C.paintRed);
        sb.boxC(rx(X0 - 1.0), 0, rz(0), 0.05, 1.04, 0.06, C.paintRed);
        sb.boxC(rx(X0 - 1.0), 0, rz(0), 0.05, 0.06, 1.04, C.paintRed);
        sb.boxC(rx(X0 - 0.3), 1.72, rz(0), 0.5, 0.28, 0.7, C.castIron);                            // engsel
      }, 'door');

      // ---- saddle & pondasi ----
      for (const x of [-29, -22, -16, -11.5]) {
        b.box(x, 0, 0, 1.0, 0.2, 3.0, C.concreteDark);
        for (const s of [-1, 1]) b.box(x, 0.2, s * 0.95, 0.5, 0.75, 0.1, C.steel, { mat: 'metal' });
        b.boxC(x, 0.45, 0, 0.5, 0.1, 2.0, C.steel, { mat: 'metal' });
      }

      // ---- portal penyangga + bracing (pipa & platform servis) ----
      for (const x of [-31, -18, -12]) {
        for (const s of [-1, 1]) b.box(x, 0, s * 2.3, 0.3, 6.4, 0.3, C.paintGreen, { mat: 'metal' });
        b.boxC(x, 6.4, 0, 0.3, 0.3, 4.9, C.steel, { mat: 'metal' });
        for (const s of [-1, 1]) b.strut([x, 3.2, s * 2.3], [x, 6.3, s * 0.4], 0.12, C.steel);
      }

      // ---- pipa steam masuk + valve ----
      const bx = STEAM_X[i];
      const zh = HEADER_Z - tz;
      pipeRun(b, [[bx, 6.7, zh], [bx, 6.7, 0], [bx, R * 2 + YC - R + 0.2, 0]], 0.2, C.pipeSteam, { flow: 'steam' });
      gateValve(b, bx, 6.7, zh / 2, 'z', 0.2);
      flange(b, [bx, YC + R + 0.25, 0], [0, 1, 0], 0.2);

      // ---- exhaust + valve + muffler ----
      pipeRun(b, [[-12, YC + R, 0], [-12, 5.4, 0], [-12, 5.4, -3.0]], 0.16, C.pipeSteam);
      gateValve(b, -12, 5.4, -1.6, 'z', 0.16, C.paintBlue);
      b.cyl(-12, 5.4, -3.0, 0.1, 0.1, 0.8, C.pipeSteam, { seg: 8 });
      b.cyl(-12, 6.2, -3.0, 0.38, 0.12, 0.7, C.steelDark, { seg: 12 });

      // ---- safety valve + manometer + drain ----
      b.cyl(-16, YC + R, 0, 0.12, 0.12, 0.5, C.castIron, { seg: 8 });
      b.cyl(-16, YC + R + 0.5, 0, 0.2, 0.2, 0.5, C.paintRed, { seg: 10 });
      b.cyl(-16, YC + R + 1.0, 0, 0.12, 0.12, 0.6, C.steelLight, { seg: 8 });
      b.cyl(-16, YC + R + 1.6, 0, 0.0, 0.18, 0.3, C.steelDark, { seg: 10 });
      b.pipe([-16.2, YC + R + 0.75, 0], [-16.9, YC + R + 0.75, 0], 0.08, C.steelLight);
      b.pipe([-16.9, YC + R + 0.75, 0], [-16.9, YC + R + 1.9, 0], 0.08, C.steelLight);
      b.pipe([-26.5, YC + R, 0.9], [-26.5, YC + R + 0.6, 0.9], 0.04, C.steelLight);
      gauge(b, -26.5, YC + R + 0.75, 0.9, 'z', 0.15);
      b.pipe([X1 - 0.1, 0.9, 0], [X1 + 0.9, 0.9, 0], 0.09, C.pipeSludge);
      b.pipe([X1 + 0.9, 0.9, 0], [X1 + 0.9, 0.0, 0], 0.09, C.pipeSludge);
      gateValve(b, X1 + 0.5, 0.9, 0, 'x', 0.09);
    });
  });

  // ---- header steam (menerima 2 pipa dari boiler, memberi umpan ke 3 sterilizer) ----
  reg.define({
    id: 'STEAM_HEADER_01', type: 'steam-header', name: 'Header Steam Sterilizer', station: 'sterilizer',
    position: [0, 0, 0], label: [-21, 9.6, -23.8],
  }, (b) => {
    pipeRun(b, [[-29.5, 7, HEADER_Z], [-12, 7, HEADER_Z]], 0.4, C.pipeSteam, { flangeEvery: 3, flow: 'steam' });
    for (const x of [-22, -20]) {
      b.pipe([x, 7, -25.9], [x, 7, HEADER_Z], 0.38, C.pipeSteam);
      b.flowPipe([[x, 7, -25.9], [x, 7, HEADER_Z]], 0.38, 'steam');
      flange(b, [x, 7, -24.9], [0, 0, 1], 0.38);
    }
    gateValve(b, -22, 7, -25.0, 'z', 0.38);
    gateValve(b, -20, 7, -25.0, 'z', 0.38);
    // tumpuan, steam trap, manometer, drain
    for (const x of [-28, -16]) {
      b.box(x, 0.3, HEADER_Z, 0.28, 6.3, 0.28, C.steel, { mat: 'metal' });
      b.boxC(x, 6.55, HEADER_Z, 0.9, 0.12, 0.6, C.steel, { mat: 'metal' });
    }
    b.pipe([-14, 6.6, HEADER_Z], [-14, 5.4, HEADER_Z], 0.1, C.pipeSteam);
    b.boxC(-14, 5.2, HEADER_Z, 0.35, 0.4, 0.35, C.castIron);
    b.pipe([-17, 7.4, HEADER_Z], [-17, 7.8, HEADER_Z], 0.04, C.steelLight);
    gauge(b, -17, 8.0, HEADER_Z, 'z', 0.16);
    b.pipe([-12.1, 7, HEADER_Z], [-11.6, 7, HEADER_Z], 0.4, C.steelDark);
  });
}
