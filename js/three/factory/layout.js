/**
 * Satu-satunya sumber koordinat layout pabrik (satuan: meter).
 *
 * Sumbu: +x = timur, -z = utara, +z = selatan (gerbang). Alur proses mengalir dari
 * barat ke timur:
 *   Gerbang -> Jembatan timbang -> Loading Ramp -> Sterilizer (Gedung Utama)
 *   -> Area Produksi (klarifikasi & kernel) -> CPO Storage / Kernel Storage
 * Boiler berada di utara gedung utama (uap ke sterilizer, bahan bakar dari press).
 */

const B = (x0, x1, z0, z1, extra = {}) => ({
  x0, x1, z0, z1,
  cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
  w: x1 - x0, d: z1 - z0,
  axis: z1 - z0 > x1 - x0 ? 'z' : 'x',
  ...extra,
});

/** Tinggi permukaan (y) untuk menghindari z-fighting. */
export const LEVEL = { yard: 0.04, lawn: 0.06, grid: 0.09, paving: 0.12, road: 0.15 };

export const SITE = { w: 160, d: 110, fenceX: 78, fenceZ: 53, gateX: -62, gateW: 10 };

export const BUILD = {
  security:    B(-73.5, -68.5, 45, 49),
  weighbridge: B(-63.8, -60.2, 36, 52),
  weighBooth:  B(-56.9, -54.9, 42.5, 45.5),
  office:      B(-53, -35, 39, 49),
  parking:     B(-28, 16, 37, 52),

  ramp:        B(-52, -40, -28, 11, { deckH: 3.6, inclineZ: [11, 27] }),
  hall:        B(-36, 14, -26, 0),
  hallApron:   B(-40, 18, -28, 2),
  production:  B(19, 53, -28, -2),

  boiler:      B(-33, -7, -50, -36),
  fuelShed:    B(0, 16, -50, -38),
  chimney:     { x: -4, z: -43 },

  cpo:         B(57, 77, -30, -4),
  tankerBay:   B(56, 69, -3, 2),
  pumpHouse:   B(70, 76, -3, 1),
  kernel:      B(24, 48, 12, 26),
  ponds:       [B(28, 48, -49, -39), B(52, 72, -49, -39)],
};

/** Jalan beton. `segs` = rentang (sepanjang sumbu jalan) yang diberi marka. */
export const ROADS = [
  { id: 'access',    kind: 'main', ...B(-67, -57, 53, 96),  segs: [[58, 92]] },
  { id: 'M1',        kind: 'main', ...B(-67, -57, -36, 53), segs: [[-28, 26]] },
  { id: 'M2',        kind: 'main', ...B(-67, 70, 28, 36),   segs: [[-55, -40], [-30, 56]] },
  { id: 'R3',        kind: 'ops',  ...B(-38, 64, 2, 8),     segs: [[-30, 56]] },
  { id: 'R4',        kind: 'ops',  ...B(-57, 55, -34, -29), segs: [[-50, 50]] },
  { id: 'R5',        kind: 'ops',  ...B(58, 64, 2, 36),     segs: [[10, 26]] },
  { id: 'R7',        kind: 'ops',  ...B(-38, -32, 8, 28),   segs: [[10, 26]] },
  { id: 'rampApron', kind: 'ops',  ...B(-52, -40, 26, 28),  segs: [] },
];

/** Perkerasan beton (lantai area). */
export const PAVEMENTS = [
  BUILD.hallApron,
  BUILD.parking,
  B(-55, -33, 36, 40),   // halaman depan kantor
  B(22, 50, 8, 28),      // apron kernel storage
  B(-35, -5, -52, -34),  // apron boiler
  B(-6, 18, -52, -34),   // apron fuel shed
  BUILD.tankerBay,
];

/** Saluran drainase terbuka. */
export const DRAINS = [
  B(-68.4, -67.5, -34, 34),
  B(-67, -52.5, 27.1, 27.9),
  B(-31.5, 57.5, 27.1, 27.9),
  B(64.1, 65, 2, 36),
  B(-57, 55, -35.9, -35),
];

/** Area rumput. `trees` = jarak antar pohon sawit (m); `tz` membatasi rentang z pohon. */
export const LAWNS = [
  B(-55, -30, 49, 52.5),
  B(-77, -68.6, -52, 52, { trees: 10, tz: [-50, 38] }),
  B(66, 77, -3, 52, { trees: 10 }),
  B(-30, 22, 9, 27, { trees: 9 }),
  B(-56, -35, -52, -34, { trees: 9 }),
];

/** Area yang tidak boleh ditempati lampu / vegetasi (footprint + margin). */
export const BLOCKERS = [
  BUILD.security, BUILD.weighbridge, BUILD.weighBooth, BUILD.office, BUILD.parking,
  BUILD.ramp, B(-52, -40, 11, 27), BUILD.hall, BUILD.production, BUILD.boiler, BUILD.fuelShed,
  BUILD.cpo, BUILD.tankerBay, BUILD.pumpHouse, BUILD.kernel, ...BUILD.ponds,
  B(-6, -2, -45, -41), B(49, 57, 12, 26),
];

/** Label area (posisi dunia). kind: area | road */
export const LABELS = [
  { id: 'site',       text: 'Area Tanah Pabrik',  kind: 'road', x: -66, y: 2,    z: -44 },
  { id: 'mainRoad',   text: 'Jalan Utama',        kind: 'road', x: -62, y: 2,    z: 8 },
  { id: 'opsRoad',    text: 'Jalan Operasional',  kind: 'road', x: 24,  y: 2,    z: 5 },
  { id: 'security',   text: 'Pos Keamanan',       kind: 'area', x: -71, y: 5.5,  z: 47 },
  { id: 'office',     text: 'Kantor',             kind: 'area', x: -44, y: 9.5,  z: 44 },
  { id: 'parking',    text: 'Area Parkir Truk',   kind: 'area', x: -6,  y: 4,    z: 44.5 },
  { id: 'ramp',       text: 'Loading Ramp',       kind: 'area', x: -46, y: 12.5, z: -8 },
  { id: 'hall',       text: 'Gedung Utama PKS',   kind: 'area', x: -11, y: 15.5, z: -13 },
  { id: 'production', text: 'Area Produksi',      kind: 'area', x: 36,  y: 11,   z: -15 },
  { id: 'boiler',     text: 'Area Boiler',        kind: 'area', x: -20, y: 14,   z: -43 },
  { id: 'cpo',        text: 'CPO Storage',        kind: 'area', x: 67,  y: 16,   z: -17 },
  { id: 'kernel',     text: 'Kernel Storage',     kind: 'area', x: 36,  y: 11,   z: 19 },
  { id: 'ponds',      text: 'Kolam Limbah',       kind: 'road', x: 50,  y: 3,    z: -44 },
];
