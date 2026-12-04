/**
 * Konfigurasi global aplikasi.
 * Semua angka/nama yang mungkin diubah ditaruh di sini agar modul lain tetap bersih.
 */

export const APP = {
  name: 'Palm Oil Mill Digital Twin',
  version: '0.3.0',
  stage: 'Tahap 3 - Mesin & Peralatan 3D',
};

export const DEMO = {
  enabled: true,
  tickMs: 2000, // interval pembaruan data simulasi
};

export const DEFAULT_VIEW = 'overview';

/** Daftar halaman. `mode` menentukan tata letak: overview | factory | placeholder */
export const VIEWS = {
  overview:   { title: 'Overview',              subtitle: 'Ringkasan produksi dan kondisi pabrik hari ini', mode: 'overview',    icon: 'overview' },
  factory:    { title: '3D Factory View',       subtitle: 'Tampilan 3D pabrik kelapa sawit',                 mode: 'factory',     icon: 'factory' },
  production: { title: 'Production Monitoring', subtitle: 'Pemantauan produksi per stasiun',                 mode: 'placeholder', icon: 'production' },
  machines:   { title: 'Machine Monitoring',    subtitle: 'Status dan kinerja mesin',                        mode: 'placeholder', icon: 'machines' },
  quality:    { title: 'Quality Control',       subtitle: 'Kualitas TBS, CPO, dan kernel',                   mode: 'placeholder', icon: 'quality' },
  storage:    { title: 'Storage Monitoring',    subtitle: 'Level tangki dan gudang',                         mode: 'placeholder', icon: 'storage' },
  reports:    { title: 'Reports',               subtitle: 'Laporan produksi dan efisiensi',                  mode: 'placeholder', icon: 'reports' },
  settings:   { title: 'Settings',              subtitle: 'Pengaturan aplikasi',                             mode: 'placeholder', icon: 'settings' },
};

/** Definisi kartu KPI. `target` dipakai untuk bar progres. */
export const KPI_DEFINITIONS = [
  { id: 'ffb',    key: 'ffb',    label: 'FFB Processed',   icon: 'ffb',     unit: 'ton', digits: 1, target: 1500 },
  { id: 'cpo',    key: 'cpo',    label: 'CPO Production', icon: 'drop',    unit: 'ton', digits: 1, target: 330 },
  { id: 'kernel', key: 'kernel', label: 'Kernel Production', icon: 'kernel', unit: 'ton', digits: 1, target: 75 },
  { id: 'oer',    key: 'oer',    label: 'OER',             icon: 'percent', unit: '%',   digits: 2, target: 22 },
  { id: 'ker',    key: 'ker',    label: 'KER',             icon: 'percent', unit: '%',   digits: 2, target: 5 },
  { id: 'eff',    key: 'eff',    label: 'Mill Efficiency', icon: 'gauge',   unit: '%',   digits: 1, target: 95 },
];

/** Pengaturan scene Three.js. Satuan dunia: 1 unit = 1 meter. */
export const SCENE_CONFIG = {
  background: 0x0b0f0d,
  fog: { near: 320, far: 780 },
  camera: {
    fov: 32,
    near: 1,
    far: 1800,
    // Preset tampilan. Isometrik sejati: elevasi ~35.26 derajat (x = y = z).
    views: {
      iso:   { pos: { x: 140, y: 140, z: 140 }, target: { x: 0, y: 0, z: 0 } },
      top:   { pos: { x: 0, y: 250, z: 0.01 },  target: { x: 0, y: 0, z: 0 } },
      front: { pos: { x: 0, y: 40, z: 290 },    target: { x: 0, y: 6, z: 0 } },
    },
  },
  controls: {
    minDistance: 25,
    maxDistance: 460,
    maxPolarAngle: Math.PI / 2 - 0.04, // kamera tidak boleh masuk ke bawah tanah
    dampingFactor: 0.07,
    rotateSpeed: 0.7,
    zoomSpeed: 0.9,
    panSpeed: 0.8,
    autoRotateSpeed: 0.7,
    panLimit: 160, // batas geser kamera (meter dari pusat)
  },
  ground: { size: 1800, color: 0x0f1712 },
  pad:    { width: 160, depth: 110, color: 0x16221b },
  grid:   { size: 240, divisions: 48, centerColor: 0x25a77b, lineColor: 0x1a4033, opacity: 0.35 },
};
