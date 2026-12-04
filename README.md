# Palm Oil Mill Digital Twin

Tahap 1: fondasi aplikasi, dashboard, dan viewport 3D.
Tahap 2: lingkungan pabrik 3D prosedural (Three.js, tanpa gambar 2D/model eksternal).
Tahap 3: mesin & peralatan PKS (63 objek berID unik, procedural geometry).
Tahap 4: animasi, aliran material, dan interaksi objek 3D (Raycaster, panel detail mesin).

## Menjalankan

Aplikasi memakai ES module, sehingga harus dibuka lewat server lokal (bukan klik dua kali `index.html`).

1. Jalankan `start-server.bat` (butuh Python atau Node.js), atau
2. Di VS Code: klik kanan `index.html` > **Open with Live Server**, atau
3. Manual: `python -m http.server 8080` di folder ini, lalu buka http://localhost:8080

Three.js (v0.160.0) dan font dimuat dari CDN, jadi perlu internet pada saat pertama kali dibuka.

## Struktur

```
index.html
css/        variables, base, layout, components, responsive
js/
  main.js           titik masuk, menyatukan semua modul
  config.js         konfigurasi menu, KPI, dan scene
  data/             data demo dan simulator
  ui/               jam, KPI, panel operasional, navigasi, HUD viewport
  three/            SceneManager, Lighting, Environment, LabelLayer
    factory/        layout.js (koordinat), palette.js, ModelBuilder.js, parts.js, Factory.js
    machinery/      components.js, registry.js, index.js, stations/ (1 berkas per stasiun)
    animation/      AnimationManager, VehicleSystem, FlowSystem, Plume, PathRoute
    interaction/    MachinePicker (Raycaster, hover, klik, highlight)
      zones/        infrastructure, processing, utilities, admin, perimeter, pipes, nature
  utils/            helper format angka
  sim/              simulation.js (status, siklus sterilizer, level), specs.js (info mesin)
assets/
  images/ textures/ icons/
```

## Mode offline (opsional)

1. Unduh `three.module.js` (build) dan folder `examples/jsm` dari paket `three@0.160.0` ke `js/vendor/three/`.
2. Ubah `importmap` di `index.html`:
   ```json
   { "imports": { "three": "./js/vendor/three/build/three.module.js", "three/addons/": "./js/vendor/three/examples/jsm/" } }
   ```

## Catatan

- DEMO MODE: semua angka adalah simulasi (`js/data`). Ganti sumbernya nanti tanpa mengubah UI.
- Skala scene: 1 unit = 1 meter; grid 5 m; pelataran 120 x 80 m.

## Tahap 2: Lingkungan pabrik 3D

Kontrol di viewport: **Isometric / Top / Front / Reset** (kamera), serta tombol **Label**, **Atap**, **Grid**, **Putar otomatis**, **Layar penuh**.
Tombol Atap menyembunyikan semua atap agar bagian dalam gedung terlihat (berguna untuk penempatan mesin di Tahap 3).

Alur proses (barat ke timur): Gerbang > Jembatan timbang > Loading Ramp > Gedung Utama PKS (sterilizer) > Area Produksi > CPO Storage / Kernel Storage. Boiler di utara gedung utama.

Ruang untuk mesin Tahap 3: interior Gedung Utama (50 x 26 m), Area Produksi (34 x 26 m, sudah ada pondasi tangki), interior Area Boiler (26 x 14 m).

Semua koordinat ada di `js/three/factory/layout.js`. Geometri digabung per zona dan material (warna lewat vertex color), sehingga seluruh pabrik hanya sekitar 60 mesh. Pohon sawit, semak, dan tumpukan TBS memakai InstancedMesh. Bayangan dihitung sekali (scene statis) dan dihitung ulang saat atap di-toggle.

## Tahap 3: Mesin & peralatan

Setiap mesin adalah `THREE.Group` dengan ID unik (mis. `STERILIZER_01`) dan metadata di `userData` (`id`, `type`, `name`, `station`).
Geometri tiap mesin digabung per material, jadi satu mesin hanya beberapa draw call.

| Stasiun | ID |
|---|---|
| Weighbridge | WEIGHBRIDGE_01, WEIGHBRIDGE_BOOTH_01, TRUCK_FFB_01 |
| Loading Ramp | FFB_CONVEYOR_01, HOPPER_01-03, LORI_01-03 |
| Sterilizer | STERILIZER_01-03, STEAM_HEADER_01 |
| Thresher | TIPPLER_01, BUNCH_FEEDER_01, THRESHER_01, FRUIT_CONVEYOR_01, FRUIT_ELEVATOR_01, EFB_CONVEYOR_01 |
| Press | DIGESTER_01-03, PRESS_01-03, CAKE_CONVEYOR_01, FIBER_CONVEYOR_01, CRUDE_OIL_PIPE_01 |
| Clarification | SAND_TRAP_TANK_01, CRUDE_OIL_TANK_01, CST_01, OIL_TANK_01, SLUDGE_TANK_01, CLARIF_PIPING_01 |
| Kernel | DEPERICARPER_01, NUT_SILO_01, RIPPLE_MILL_01, KERNEL_SEPARATOR_01, NUT_CONVEYOR_01, NUT_FEED_CONVEYOR_01, CRACKED_MIX_CONVEYOR_01, KERNEL_CONVEYOR_01, KERNEL_STORAGE_01-02 |
| Boiler | FURNACE_01, BOILER_01, DUST_COLLECTOR_01, ID_FAN_01, FD_FAN_01, TURBINE_01, GENERATOR_01, FEEDWATER_PUMP_01, FUEL_FEED_CONVEYOR_01, STEAM_PIPING_01, CHIMNEY_01 |
| CPO Storage | CPO_TANK_01-04, CPO_WALKWAY_01 |

Kontrol tambahan di viewport: tombol **ID mesin** (label ID), **Animasi** (drum thresher, agitator, flywheel, polishing drum), dan dropdown **Fokus ke mesin**.
Dari konsol browser: `pksTwin.machines.ids()`, `pksTwin.machines.get('PRESS_02')`, `pksTwin.scene.focusMachine('CPO_TANK_03')`.

### Menambah / mengubah mesin
1. Buka berkas stasiun di `js/three/machinery/stations/`.
2. Panggil `reg.define({ id, type, name, station, position }, (b, api) => { ... })` dan gambar dengan komponen dari `components.js` (motor, valve, conveyor, tangga, tangki, dst).
3. Bagian yang berputar dibuat dengan `api.spin(pivot, 'x'|'y'|'z', kecepatan, (sb) => { ... })`.

## Tahap 4: Animasi & interaksi

**Animasi** (satu loop `requestAnimationFrame` dengan delta time, dikelola `AnimationManager`):
truk bergerak (gerbang > palang otomatis > weighbridge > Loading Ramp > keluar), lori bergerak pada rel dan masuk-keluar sterilizer
(pintu sterilizer membuka dan menutup), conveyor berjalan dengan material di atasnya, drum thresher dan kopling screw press berputar,
cairan dan steam mengalir di pipa (pita bergerak), level cairan pada indikator tangki berubah, asap cerobong boiler, dan steam venting sterilizer.
Belt, material, dan pipa memakai InstancedMesh (3 draw call untuk seluruh pabrik); asap memakai satu THREE.Points.

**Kontrol animasi**: tombol Jeda/Jalankan (ikon pause/play) dan pilihan kecepatan 0.5x / 1x / 2x / 4x.
Bila sistem memakai pengaturan *reduced motion*, animasi mulai dalam keadaan dijeda.

**Interaksi**: arahkan kursor ke mesin untuk tooltip (ID, nama, status); klik untuk memilih. Mesin terpilih di-highlight (emissive + kotak outline),
kamera difokuskan, dan panel detail di kanan viewport menampilkan nama, ID, status, metrik simulasi, deskripsi, dan spesifikasi.
Tombol di panel dapat menghentikan/menjalankan mesin (animasi mesin itu ikut berhenti; bila boiler dihentikan, steam dan asap berhenti).
Raycaster bekerja bertahap (bounding box mesin, lalu segitiga kandidat, lalu uji oklusi bangunan) dan di-throttle agar ringan.

**Kontrol kamera**: putar (seret), Zoom In/Out, Reset, Fokus Objek, Layar Penuh, Top View, Isometric View (+ Front View dan putar otomatis).

Semua angka pada panel adalah data SIMULASI (js/sim). Untuk menyambungkan data nyata nanti, ganti `MachineSimulation.describe()`.
