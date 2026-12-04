import { COLOR as C } from '../../factory/palette.js';
import {
  ring, motor, gearbox, pump, beltConveyor, gateValve, butterflyValve, gauge, ladder, platform, stairRun,
  levelGauge, railLine, pipeRun, flange, V,
} from '../components.js';

/**
 * Boiler Station (Area Boiler): furnace, boiler (steam drum + downcomer), dust collector,
 * ID/FD fan, cerobong, turbo-generator (turbin + generator), pompa feedwater,
 * conveyor bahan bakar, dan perpipaan steam.
 * Lantai gedung boiler: y dunia 0.3. Sumbu aliran gas: barat -> timur (furnace -> boiler -> dust collector -> ID fan -> cerobong).
 */
const Z0 = -43.1; // sumbu boiler (z dunia)

export function registerBoilerStation(reg) {
  /* ---------- FURNACE ---------- */
  reg.define({
    id: 'FURNACE_01', type: 'furnace', name: 'Furnace (Ruang Bakar Fibre/Shell)', station: 'boiler',
    position: [-26.5, 0.3, Z0], label: [0, 7.0, 0],
  }, (b) => {
    b.box(0, 0, 0, 8.2, 0.5, 6.4, C.castIron);
    b.box(0, 0.5, 0, 8.0, 3.9, 6.2, C.brick);
    for (const y of [1.3, 2.7]) b.boxC(0, y, 0, 8.06, 0.08, 6.26, C.brickDark);
    // buckstay baja + tie bar
    for (let x = -3.5; x <= 3.6; x += 1.75) {
      for (const z of [-3.15, 3.15]) b.box(x, 0.4, z, 0.22, 4.3, 0.22, C.paintDark, { mat: 'metal' });
    }
    for (const y of [1.0, 2.6, 4.2]) {
      for (const z of [-3.18, 3.18]) b.boxC(0, y, z, 8.0, 0.1, 0.1, C.steelDark, { mat: 'metal' });
    }
    // feed hopper (2 titik umpan) + chute dari conveyor
    for (const x of [-1.5, 1.5]) {
      b.frustum(x, 4.4, -2.2, 0.5, 0.5, 1.2, 1.0, 0.35, C.paintOrange);
      b.boxC(x, 4.5, -2.2, 0.8, 0.12, 0.6, C.steelDark);
    }
    // ash door (selatan), observation port, plenum udara
    for (const x of [-2.4, 0, 2.4]) {
      b.boxC(x, 0.9, 3.25, 1.0, 1.1, 0.12, C.paintDark);
      b.boxC(x + 0.35, 0.9, 3.33, 0.05, 0.3, 0.05, C.steelLight);
    }
    for (const x of [-3.0, -1.0, 1.0, 3.0]) {
      b.cylAxis('z', x, 2.4, 3.2, 0.2, 0.2, 0.1, C.steelDark, { seg: 10 });
      b.cylAxis('z', x, 2.4, 3.27, 0.12, 0.12, 0.05, C.alarm, { seg: 10, mat: 'glow' });
    }
    b.box(0, 3.6, 3.4, 7.0, 0.6, 0.6, C.paintBlue);
    for (const x of [-3, 0, 3]) b.boxC(x, 3.9, 3.4, 0.1, 0.15, 0.7, C.steelDark);
    // abu: hopper di bawah grate + kotak abu
    for (const x of [-2, 2]) b.box(x, 0, 3.55, 0.9, 0.5, 0.9, C.concreteDark);
    // sambungan ekspansi ke boiler
    b.boxC(4.05, 2.2, 0, 0.1, 3.4, 5.4, C.paintDark);
    gauge(b, 0.8, 3.2, 3.3, 'z', 0.12);
  });

  /* ---------- BOILER ---------- */
  reg.define({
    id: 'BOILER_01', type: 'boiler', name: 'Water-Tube Boiler 30 t/jam', station: 'boiler',
    position: [-18, 0.3, Z0], label: [0, 10.0, 0],
  }, (b) => {
    // alas, selubung terisolasi, rusuk, pita
    b.box(0, 0, 0, 9.4, 0.4, 6.6, C.castIron);
    b.box(0, 0.4, 0, 9.0, 4.6, 6.2, C.lagDark);
    for (let x = -4.2; x <= 4.3; x += 1.05) {
      b.boxC(x, 2.7, 3.12, 0.08, 4.4, 0.05, C.vessel);
      b.boxC(x, 2.7, -3.12, 0.08, 4.4, 0.05, C.vessel);
    }
    for (const y of [1.6, 3.0, 4.4]) {
      b.boxC(0, y, 3.14, 9.0, 0.1, 0.08, C.steelDark, { mat: 'metal' });
      b.boxC(0, y, -3.14, 9.0, 0.1, 0.08, C.steelDark, { mat: 'metal' });
    }
    for (const x of [-3.2, 0, 3.2]) {                                        // pintu inspeksi
      b.boxC(x, 2.0, 3.2, 0.9, 1.0, 0.1, C.paintDark);
      b.cylAxis('z', x + 0.3, 2.0, 3.27, 0.05, 0.05, 0.08, C.steelLight, { seg: 8 });
    }
    // steam drum + kepala elips + saddle + band
    const DY = 5.95;
    b.cylAxis('x', 0, DY, 0, 0.95, 0.95, 8.8, C.vessel, { seg: 22 });
    for (const s of [-1, 1]) b.ellip(s * 4.4, DY, 0, 0.42, 0.95, 0.95, C.vessel, { seg: 14 });
    for (const x of [-3.5, -1, 1.5, 3.5]) b.cylAxis('x', x, DY, 0, 1.0, 1.0, 0.18, C.paintGreen, { seg: 22 });
    for (const x of [-3, 3]) b.boxC(x, 5.1, 0, 0.6, 0.3, 2.0, C.steel, { mat: 'metal' });
    b.cylAxis('x', 4.75, DY, 0, 0.5, 0.5, 0.18, C.steelDark, { seg: 14 });                   // manhole timur
    // main steam outlet (x = -2 lokal = -20 dunia) + stop valve
    b.pipe([-2, 6.7, 0], [-2, 6.7, 3.1], 0.38, C.pipeSteam);
    gateValve(b, -2, 6.7, 2.0, 'z', 0.38);
    flange(b, [-2, 6.7, 3.1], [0, 0, 1], 0.38);
    // safety valve x2 + pipa buang ke atas
    for (const x of [1.4, 2.4]) {
      b.cyl(x, DY + 0.9, 0, 0.14, 0.14, 0.5, C.castIron, { seg: 8 });
      b.cyl(x, DY + 1.4, 0, 0.22, 0.22, 0.45, C.paintRed, { seg: 10 });
      b.pipe([x, DY + 1.85, 0], [x, 8.5, 0], 0.12, C.steelLight);
      b.cyl(x, 8.5, 0, 0.0, 0.2, 0.25, C.steelDark, { seg: 10 });
    }
    // level gauge glass + pressure gauge + feed water inlet
    levelGauge(b, 4.85, DY - 0.6, 0.0, 1.3, 0.6, 0);
    gauge(b, 0.0, DY + 0.97, 0.9, 'z', 0.18);
    pipeRun(b, [[-4.0, DY + 0.2, 0], [-4.7, DY + 0.2, 0], [-4.7, DY + 0.2, -1.0]], 0.16, C.pipeWater);
    // downcomer + mud drum di depan + blowdown valve
    b.cylAxis('x', 0, 1.0, 3.55, 0.38, 0.38, 9.2, C.vessel, { seg: 14 });
    for (const s of [-1, 1]) {
      b.pipe([s * 4.6, 1.0, 3.55], [s * 4.6, 5.6, 3.55], 0.22, C.pipeSteam);
      b.pipe([s * 4.6, 5.6, 3.55], [s * 4.4, 5.6, 0.9], 0.22, C.pipeSteam);
    }
    for (const x of [-2.5, 2.5]) {
      b.pipe([x, 0.62, 3.55], [x, 0.0, 3.55], 0.1, C.pipeWater);
      gateValve(b, x, 0.35, 3.55, 'x', 0.1, C.paintBlue);
    }
    // soot blower (lance + motor) di sisi utara
    for (const x of [-2.4, 0.6, 3.6]) {
      b.pipe([x, 3.0, -3.1], [x, 3.0, -4.0], 0.07, C.steelLight);
      motor(b, [x, 3.0, -4.6], [0, 0, 1], { len: 0.7, r: 0.2 });
    }
    // platform servis + tangga + ladder ke drum
    platform(b, 0, 4.6, 4.35, 9.0, 1.0, { open: ['N'] });
    stairRun(b, [6.0, 0.0, 4.35], [4.55, 4.6, 4.35], 0.9, 16);
    ladder(b, 5.4, 0.0, 1.0, DY + 1.0, 0.0);
    // duct gas ke dust collector
    b.obox([4.5, 3.0, 0], [5.2, 3.0, 0], 1.5, 1.5, C.paintBlue, { mat: 'metal' });
  });

  /* ---------- DUST COLLECTOR ---------- */
  reg.define({
    id: 'DUST_COLLECTOR_01', type: 'dust-collector', name: 'Dust Collector (Multi-Cyclone)', station: 'boiler',
    position: [-11.4, 0.3, Z0], label: [0, 7.2, 0],
  }, (b) => {
    for (const sx of [-1.0, 1.0]) for (const sz of [-1.2, 1.2]) b.box(sx, 0, sz, 0.2, 2.2, 0.2, C.steel, { mat: 'metal' });
    b.frustum(0, 0.7, 0, 0.6, 0.6, 2.4, 2.8, 1.4, C.vessel);                 // hopper abu
    b.cyl(0, 0.35, 0, 0.3, 0.3, 0.4, C.castIron, { seg: 10 });                // rotary valve
    b.box(0, 2.1, 0, 2.6, 1.6, 3.0, C.paintGreen);
    for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 3; iz++) {          // tabung siklon
      const x = -0.6 + ix * 1.2;
      const z = -1.0 + iz * 1.0;
      b.cyl(x, 3.7, z, 0.34, 0.34, 0.55, C.vessel, { seg: 12, mat: 'metal' });
      b.cyl(x, 4.25, z, 0.14, 0.14, 0.2, C.steelDark, { seg: 8, mat: 'metal' });
    }
    b.box(0, 4.45, 0, 2.4, 0.6, 2.8, C.paintBlue);                            // plenum keluar
    b.obox([-1.3, 3.0, 0], [-2.2, 3.0, 0], 1.4, 1.4, C.paintBlue);           // inlet dari boiler
    b.boxC(1.35, 2.2, 0.9, 0.1, 0.8, 0.7, C.steelDark);                       // pintu inspeksi
    gauge(b, 0, 3.0, 1.55, 'z', 0.12);
  });

  /* ---------- ID FAN & FD FAN ---------- */
  const fan = (b, scale = 1, colour = C.paintBlue) => {
    b.box(0, 0, 0, 3.0 * scale, 0.25, 3.6 * scale, C.castIron, { mat: 'metal' });
    b.cylAxis('z', 0, 1.4 * scale, 0, 1.0 * scale, 1.0 * scale, 0.7 * scale, colour, { seg: 20 });             // scroll
    b.cylAxis('z', 0, 1.4 * scale, 0.7 * scale, 0.3 * scale, 0.6 * scale, 0.7 * scale, colour, { seg: 16 });  // inlet cone
    b.boxC(0.0, 2.5 * scale, 0, 0.8 * scale, 1.8 * scale, 0.7 * scale, colour);                               // outlet vertikal
    motor(b, [0, 1.4 * scale, -1.5 * scale], [0, 0, 1], { len: 1.3 * scale, r: 0.45 * scale });
    b.boxC(0, 1.4 * scale, -0.6 * scale, 0.7 * scale, 0.7 * scale, 0.5 * scale, C.castIron);                   // bearing
  };
  reg.define({
    id: 'ID_FAN_01', type: 'fan', name: 'Induced Draft Fan', station: 'boiler',
    position: [-8.4, 0.3, Z0], label: [0, 7.0, 0],
  }, (b) => {
    fan(b, 1.0);
    b.boxC(0, 5.4, 0, 0.8, 2.6, 0.7, C.paintBlue);                              // riser ke duct flue
    pipeRun(b, [[-1.0, 4.4, 0], [-1.5, 4.4, 0], [-1.5, 1.4, 0]], 0.38, C.paintBlue);
  });
  reg.define({
    id: 'FD_FAN_01', type: 'fan', name: 'Forced Draft Fan', station: 'boiler',
    position: [-30, 0.3, -38.0], rotY: Math.PI / 2, label: [0, 5.0, 0],
  }, (b) => {
    // diputar 90 derajat: motor menghadap barat (ke dinding), saluran keluar ke plenum furnace di utara
    fan(b, 0.75, C.paintGreen);
    pipeRun(b, [[0, 2.0, 0], [0, 3.6, 0], [1.7, 3.6, 0]], 0.35, C.paintGreen);
  });

  /* ---------- TURBIN & GENERATOR ---------- */
  reg.define({
    id: 'TURBINE_01', type: 'turbine', name: 'Steam Turbine + Gearbox', station: 'boiler',
    position: [-26, 0.3, -38.0], label: [0.6, 5.4, 0],
  }, (b) => {
    b.box(0.6, 0, 0, 6.6, 0.35, 2.6, C.paintDark, { mat: 'metal' });
    b.cylAxis('x', 0, 1.3, 0, 0.8, 0.95, 2.8, C.vessel, { seg: 20 });                    // casing meruncing
    for (let k = 0; k < 8; k++) b.boxC(-1.2 + k * 0.35, 2.12, 0, 0.1, 0.1, 1.6, C.steelDark, { mat: 'metal' });  // baut split-line
    for (const s of [-1, 1]) b.cylAxis('x', s * 1.6, 1.3, 0, 0.45, 0.45, 0.5, C.castIron, { seg: 12 });     // bearing
    b.cyl(0, 2.1, 0, 0.36, 0.5, 0.6, C.castIron, { seg: 12 });                             // nozzle masuk
    flange(b, [0, 2.7, 0], [0, 1, 0], 0.36);
    b.boxC(0.9, 2.4, 0.8, 0.9, 0.6, 0.7, C.paintOrange);                                   // governor valve chest
    b.pipe([0.9, 2.1, 0.8], [0.9, 2.1, 0.0], 0.1, C.steelLight);
    pipeRun(b, [[1.0, 0.7, 0], [1.0, 0.6, 1.4], [1.0, 0.6, 1.7]], 0.3, C.pipeSteam);       // exhaust
    flange(b, [1.0, 0.6, 1.7], [0, 0, 1], 0.3);
    // koppling + gearbox reduksi ke generator
    b.cylAxis('x', 1.8, 1.3, 0, 0.3, 0.3, 0.8, C.steelLight, { seg: 10 });
    gearbox(b, 2.9, 1.3, 0, 1.6, 1.5, 1.3, C.paintGreen);
    // skid minyak pelumas + pipa + manometer
    b.box(-1.8, 0.35, 1.0, 1.2, 0.8, 0.7, C.paintDark);
    pipeRun(b, [[-1.8, 1.2, 1.0], [-1.8, 1.7, 1.0], [-1.0, 1.7, 0.6]], 0.06, C.pipeProcess);
    gauge(b, -1.8, 1.3, 1.37, 'z', 0.1);
    gauge(b, 0.2, 2.35, 0.0, 'z', 0.12);
  });

  reg.define({
    id: 'GENERATOR_01', type: 'generator', name: 'Generator 1.5 MW', station: 'boiler',
    position: [-20, 0.3, -38.0], label: [0, 4.6, 0],
  }, (b) => {
    b.box(0, 0, 0, 6.0, 0.3, 2.4, C.paintDark, { mat: 'metal' });
    b.cylAxis('x', -2.3, 1.3, 0, 0.32, 0.32, 1.6, C.safety, { seg: 12 });                // guard kopling
    b.cylAxis('x', 0, 1.35, 0, 0.88, 0.88, 3.0, C.paintBlue, { seg: 20 });             // stator
    for (let i = 0; i < 9; i++) b.cylAxis('x', -1.2 + i * 0.3, 1.35, 0, 0.93, 0.93, 0.06, C.motorBody, { seg: 20 });
    b.cylAxis('x', 1.9, 1.35, 0, 0.5, 0.5, 0.9, C.castIron, { seg: 14 });                // exciter
    for (const s of [-1, 1]) b.cylAxis('x', s * 1.7, 1.35, 0, 0.5, 0.5, 0.4, C.castIron, { seg: 12 });
    b.boxC(0.2, 2.5, 0, 1.2, 0.8, 0.9, C.steelDark);                                     // terminal box
    b.pipe([0.2, 2.9, 0], [0.2, 3.6, 1.0], 0.1, C.steelDark);
    b.boxC(0.2, 3.7, 1.8, 0.7, 0.1, 1.6, C.steel, { mat: 'metal' });                     // cable tray
    gauge(b, 0.9, 2.2, 0.9, 'z', 0.1);
  });

  /* ---------- FEEDWATER PUMP ---------- */
  reg.define({
    id: 'FEEDWATER_PUMP_01', type: 'pump', name: 'Boiler Feed Water Pump', station: 'boiler',
    position: [-32, 0.3, -44.5], label: [0, 4.2, 0],
  }, (b) => {
    b.box(0, 0, 0, 1.4, 0.25, 4.0, C.paintDark, { mat: 'metal' });
    b.cylAxis('z', 0, 0.9, 1.0, 0.4, 0.4, 1.6, C.paintBlue, { seg: 14 });
    for (let k = 0; k < 4; k++) b.cylAxis('z', 0, 0.9, 0.4 + k * 0.4, 0.46, 0.46, 0.1, C.steelDark, { seg: 14 });
    motor(b, [0, 0.9, -1.0], [0, 0, 1], { len: 1.6, r: 0.5 });
    b.pipe([0, 1.4, 0.7], [0, 2.0, 0.7], 0.14, C.pipeWater);
    // pipa dari tangki feedwater luar (menembus dinding barat) dan ke steam drum
    const W = (x, y, z) => [x + 32, y - 0.3, z + 44.5];
    pipeRun(b, [W(-37.6, 1.0, -40.0), W(-32.3, 1.0, -40.0), W(-32.0, 1.0, -40.0), W(-32.0, 1.0, -43.0)], 0.16, C.pipeWater, { flow: 'water' });
    pipeRun(b, [[0, 2.0, 0.7], [0, 5.6, 0.7], W(-22.0, 5.9, -43.8)], 0.16, C.pipeWater, { flow: 'water' });
    gateValve(b, 0, 0.65, 2.0, 'z', 0.16, C.paintBlue);
  });

  /* ---------- CONVEYOR BAHAN BAKAR ---------- */
  reg.define({
    id: 'FUEL_FEED_CONVEYOR_01', type: 'conveyor', name: 'Conveyor Umpan Furnace', station: 'boiler',
    position: [0, 0, 0], label: [-18, 6.8, -47],
  }, (b) => {
    beltConveyor(b, [-7.3, 2.9, -47], [-20.0, 5.5, -47], { width: 0.9, sideH: 0.34, legFloor: 0.3, legEvery: 3, drive: false, flow: 'fibre' });
    beltConveyor(b, [-20.0, 5.5, -47], [-28.8, 5.5, -47], { width: 0.9, sideH: 0.34, legFloor: 0.3, legEvery: 3, cover: true, flow: 'fibre' });
    for (const x of [-28.0, -25.0]) b.obox([x, 5.3, -47], [x, 5.0, -45.5], 0.7, 0.06, C.paintOrange);  // chute ke hopper furnace
  });

  /* ---------- PERPIPAAN STEAM BOILER ---------- */
  reg.define({
    id: 'STEAM_PIPING_01', type: 'piping', name: 'Perpipaan Steam Boiler', station: 'boiler',
    position: [0, 0, 0], label: [-22, 8.2, -39],
  }, (b) => {
    pipeRun(b, [[-20, 7, -39.0], [-20, 7, -36.3]], 0.38, C.pipeSteam, { flow: 'steam' });
    pipeRun(b, [[-20, 7, -42.4], [-20, 7, -39.0], [-26, 7, -39.0], [-26, 7, -38.0], [-26, 3.0, -38.0]], 0.38, C.pipeSteam, { flow: 'steam' });
    pipeRun(b, [[-22, 7, -39.0], [-22, 7, -36.3]], 0.38, C.pipeSteam, { flow: 'steam' });
    gateValve(b, -22, 7, -37.6, 'z', 0.38);
    gateValve(b, -20, 7, -37.6, 'z', 0.38);
    butterflyValve(b, -24, 7, -39.0, 'x', 0.4);
    gauge(b, -23, 7.55, -39.0, 'z', 0.16);
    b.pipe([-20, 6.6, -41.3], [-20, 5.8, -41.3], 0.1, C.pipeSteam);
    b.boxC(-20, 5.6, -41.3, 0.3, 0.35, 0.3, C.castIron);                                 // steam trap
    for (const [x, z] of [[-23, -39], [-26, -38.5]]) {
      b.box(x, 0.3, z, 0.25, 6.5, 0.25, C.steel, { mat: 'metal' });
      b.boxC(x, 6.75, z, 0.8, 0.1, 0.5, C.steel, { mat: 'metal' });
    }
  });

  /* ---------- CEROBONG ---------- */
  reg.define({
    id: 'CHIMNEY_01', type: 'chimney', name: 'Cerobong Boiler (37 m)', station: 'boiler',
    position: [-4, 0, -43], label: [0, 40.0, 0],
  }, (b) => {
    b.box(0, 0, 0, 3.6, 1.0, 3.6, C.concreteDark);
    const r = (y) => 1.5 - (0.6 * (y - 1)) / 36;
    const bands = [[1, 21, C.pipeSteam], [21, 27, C.steelGreen], [27, 33, C.pipeSteam], [33, 37, C.steelGreen]];
    for (const [y0, y1, col] of bands) b.cyl(0, y0, 0, r(y1), r(y0), y1 - y0, col, { seg: 18, mat: 'metal' });
    for (let y = 4; y < 36; y += 4) b.cyl(0, y, 0, r(y) + 0.05, r(y) + 0.05, 0.14, C.steelDark, { seg: 18, mat: 'metal' });
    b.cyl(0, 37, 0, 1.08, 0.95, 0.5, C.steelDark, { seg: 18, mat: 'metal' });
    // pintu pembersih, ladder + sangkar, 3 platform
    b.boxC(-1.45, 1.7, 0, 0.1, 1.0, 0.8, C.paintDark);
    ladder(b, 1.5, 1.0, 0.0, 35.8, 0.0);
    for (const y of [12, 24, 35]) {
      ring(b, 'y', 0, y, 0, r(y) + 0.6, 14, 0.1, 0.9, C.steelLight);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        b.box(Math.cos(a) * (r(y) + 1.0), y, Math.sin(a) * (r(y) + 1.0), 0.05, 1.0, 0.05, C.safety, { mat: 'metal' });
      }
    }
    b.pipe([0, 37.4, 0], [0, 39.2, 0], 0.04, C.steelLight);                               // penangkal petir
    b.sphere(0, 37.7, 0, 0.28, C.alarm, { seg: 8, mat: 'glow' });                          // lampu aviasi
    for (const y of [10, 20, 30]) gauge(b, 0, y, r(y) + 0.02, 'z', 0.1);
  });
}
