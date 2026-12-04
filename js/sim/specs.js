/**
 * Katalog informasi mesin per `type` (deskripsi, spesifikasi, dan metrik SIMULASI).
 * Semua angka di sini adalah data simulasi untuk DEMO MODE, bukan data sensor nyata.
 * Fungsi metrics(c) menerima: { id, sim, t, run, seed } dan mengembalikan [[label, nilai], ...].
 */
const w = (t, base, amp, per, ph = 0) => base + amp * Math.sin((t * 2 * Math.PI) / per + ph);
const f = (v, d = 1) => Number(v).toFixed(d);
const on = (c, v) => (c.run ? v : 0);

const PHASE_ID = {
  LOADING: 'Pengisian lori', TO_DOOR: 'Lori menuju pintu', DOOR_OPEN: 'Pintu membuka', ENTERING: 'Lori masuk',
  DOOR_CLOSE: 'Pintu menutup', STERILIZING: 'Sterilisasi', VENTING: 'Pelepasan steam', DOOR_OPEN2: 'Pintu membuka',
  EXITING: 'Lori keluar', DOOR_CLOSE2: 'Pintu menutup', RETURNING: 'Lori kembali',
};

const generic = (label, desc, specs, metrics) => ({ label, desc, specs, metrics });

export const SPECS = {
  weighbridge: generic('Jembatan Timbang', 'Menimbang truk TBS masuk untuk menentukan berat bruto dan netto.',
    [['Kapasitas', '60 ton'], ['Panjang platform', '15,2 m'], ['Load cell', '6 titik, digital']],
    (c) => [
      ['Status timbang', c.sim.weigh.state],
      ['Berat bruto terakhir', `${f(c.sim.weigh.last, 1)} ton`],
      ['Truk hari ini', `${c.sim.weigh.count}`],
      ['Load cell', '6/6 OK'],
    ]),
  'weighbridge-booth': generic('Pos Operator Timbang', 'Ruang operator untuk mencetak tiket timbang dan mencatat kedatangan TBS.',
    [['Sistem', 'Komputer timbang + printer tiket'], ['Jaringan', 'LAN pabrik']],
    (c) => [
      ['Operator', 'Shift aktif'],
      ['Antrian truk', `${Math.max(0, Math.round(w(c.t, 1.2, 1.2, 60, c.seed * 6)))}`],
      ['No. tiket terakhir', `TK-${2400 + c.sim.weigh.count}`],
      ['Jaringan', 'Online'],
    ]),
  truck: generic('Truk TBS', 'Mengangkut tandan buah segar dari kebun ke pabrik.',
    [['Muatan', 'TBS 14-22 ton'], ['Panjang', '9,6 m']],
    (c) => {
      const tr = c.sim.trucks.get(c.id) || { state: 'WAITING', speed: 0, dest: '-', cargo: 0 };
      return [
        ['Status', tr.state],
        ['Kecepatan', `${f(tr.speed * 3.6, 0)} km/jam`],
        ['Tujuan', tr.dest],
        ['Muatan TBS', `${f(tr.cargo, 1)} ton`],
        ['Plat', `BK ${8100 + Math.round(c.seed * 800)} PX`],
      ];
    }),
  barrier: generic('Palang Gerbang', 'Palang otomatis yang terbuka saat truk mendekat gerbang.',
    [['Lebar bukaan', '10 m'], ['Penggerak', 'Motor listrik']],
    (c) => [['Posisi', c.sim.barrierOpen > 0.5 ? 'TERBUKA' : 'TERTUTUP'], ['Siklus hari ini', `${c.sim.weigh.count * 2}`]]),
  conveyor: generic('Conveyor', 'Memindahkan material proses antar stasiun.',
    [['Tipe', 'Belt / screw conveyor'], ['Penggerak', 'Motor + gearbox']],
    (c) => [
      ['Kecepatan belt', `${f(on(c, 1.1), 1)} m/s`],
      ['Beban', `${f(on(c, w(c.t, 68, 12, 40, c.seed * 6)), 0)} %`],
      ['Arus motor', `${f(on(c, w(c.t, 14, 1.5, 30, c.seed * 6)), 1)} A`],
      ['Suhu bearing', `${f(w(c.t, 47, 2, 90, c.seed * 6), 0)} °C`],
    ]),
  hopper: generic('Hopper Pengisi Lori', 'Menampung TBS dari conveyor dan mengisinya ke lori sterilizer.',
    [['Kapasitas', '8 ton'], ['Pintu', 'Hidrolik']],
    (c) => [
      ['Level hopper', `${f(w(c.t, 55, 25, 45, c.seed * 6), 0)} %`],
      ['Pintu', c.run ? 'OPERASI' : 'TERTUTUP'],
      ['Laju umpan', `${f(on(c, w(c.t, 20, 2, 50, c.seed * 6)), 1)} ton/jam`],
    ]),
  lori: generic('Lori Sterilizer', 'Kereta rel berisi sangkar TBS yang masuk ke sterilizer.',
    [['Kapasitas', '~5 ton TBS'], ['Rel', 'Lebar 1,1 m']],
    (c) => {
      const s = c.sim.ster.get(c.id.replace('LORI', 'STERILIZER'));
      return [
        ['Posisi rel', s ? `x = ${f(s.x, 1)} m` : '-'],
        ['Fase', s ? PHASE_ID[s.phase] : '-'],
        ['Muatan', s && s.hide ? 'Di dalam sterilizer' : '~5 ton TBS'],
      ];
    }),
  sterilizer: generic('Sterilizer', 'Bejana horizontal bertekanan untuk merebus TBS dengan steam (sterilisasi).',
    [['Dimensi', 'Ø 2,8 m x 22 m'], ['Kapasitas', '3 lori / siklus'], ['Tekanan kerja', '3,0 Bar']],
    (c) => {
      const s = c.sim.ster.get(c.id);
      return [
        ['Temperature', `${f(s.temp, 0)} °C`],
        ['Pressure', `${f(s.pressure, 1)} Bar`],
        ['Cycle', `${s.count}`],
        ['Efficiency', `${f(w(c.t, 92, 1.2, 55, c.seed * 6), 0)} %`],
        ['Fase', PHASE_ID[s.phase]],
      ];
    }),
  'steam-header': generic('Header Steam', 'Mendistribusikan steam dari boiler ke 3 sterilizer.',
    [['Diameter', '0,8 m'], ['Tekanan desain', '3,5 Bar']],
    (c) => [
      ['Pressure', `${f(on(c, w(c.t, 3.0, 0.15, 25, c.seed * 6)), 2)} Bar`],
      ['Temperature', `${f(on(c, w(c.t, 142, 1.5, 40)), 0)} °C`],
      ['Aliran steam', `${f(on(c, w(c.t, 11, 1.2, 35)), 1)} ton/jam`],
    ]),
  tippler: generic('Cage Tippler', 'Membalik sangkar lori untuk menuang TBS matang ke feeder.',
    [['Sudut tuang', '40°'], ['Penggerak', 'Silinder hidrolik']],
    (c) => [
      ['Siklus / jam', `${f(on(c, 14), 0)}`],
      ['Tekanan hidrolik', `${f(on(c, w(c.t, 145, 8, 30, c.seed * 6)), 0)} Bar`],
      ['Posisi', 'Siap tuang'],
    ]),
  feeder: generic('Bunch Feeder', 'Mengumpan TBS matang ke thresher secara terkontrol.',
    [['Kapasitas', '60 ton/jam'], ['Tipe', 'Hopper + feeder conveyor']],
    (c) => [
      ['Laju umpan', `${f(on(c, w(c.t, 52, 3, 40, c.seed * 6)), 1)} ton/jam`],
      ['Arus motor', `${f(on(c, w(c.t, 21, 1.4, 30)), 1)} A`],
      ['Level hopper', `${f(w(c.t, 60, 15, 50, c.seed * 6), 0)} %`],
    ]),
  thresher: generic('Thresher', 'Drum berputar yang memisahkan buah dari tandan (janjangan kosong).',
    [['Ø drum', '2,2 m'], ['Panjang', '5,5 m'], ['Daya motor', '30 kW']],
    (c) => [
      ['Putaran drum', `${f(on(c, 21 + w(c.t, 0, 0.6, 20)), 1)} RPM`],
      ['Throughput', `${f(on(c, w(c.t, 52, 3, 45)), 1)} ton/jam`],
      ['Arus motor', `${f(on(c, w(c.t, 38, 2.5, 25)), 1)} A`],
      ['Getaran', `${f(on(c, w(c.t, 2.1, 0.3, 17)), 1)} mm/s`],
      ['Efficiency', `${f(w(c.t, 94, 0.8, 70), 0)} %`],
    ]),
  elevator: generic('Bucket Elevator', 'Mengangkat material secara vertikal ke conveyor distribusi.',
    [['Tinggi angkat', '8 m'], ['Tipe', 'Bucket belt']],
    (c) => [
      ['Kecepatan', `${f(on(c, 1.3), 1)} m/s`],
      ['Beban', `${f(on(c, w(c.t, 62, 10, 35, c.seed * 6)), 0)} %`],
      ['Arus motor', `${f(on(c, w(c.t, 16, 1, 28)), 1)} A`],
    ]),
  digester: generic('Digester', 'Bejana pengaduk yang melumatkan buah dengan steam sebelum dipres.',
    [['Volume', '~4 m3'], ['Suhu operasi', '95-100 °C']],
    (c) => [
      ['Temperature', `${f(w(c.t, 96, 1.5, 38, c.seed * 6), 0)} °C`],
      ['Level', `${f(w(c.t, 72, 8, 41, c.seed * 6), 0)} %`],
      ['Putaran pengaduk', `${f(on(c, 24 + w(c.t, 0, 0.8, 20)), 0)} RPM`],
      ['Arus motor', `${f(on(c, w(c.t, 45, 3, 26, c.seed * 6)), 0)} A`],
    ]),
  'screw-press': generic('Screw Press', 'Mengepres massa buah untuk memisahkan minyak kasar dari cake (fiber + nut).',
    [['Kapasitas', '10 ton TBS/jam'], ['Daya motor', '110 kW'], ['Tekanan press', '30-45 Bar']],
    (c) => [
      ['Putaran screw', `${f(on(c, 11 + w(c.t, 0, 0.4, 24)), 1)} RPM`],
      ['Tekanan press', `${f(on(c, w(c.t, 38, 3, 31, c.seed * 6)), 0)} Bar`],
      ['Beban motor', `${f(on(c, w(c.t, 78, 5, 29, c.seed * 6)), 0)} %`],
      ['Arus motor', `${f(on(c, w(c.t, 168, 9, 29, c.seed * 6)), 0)} A`],
      ['Kadar air cake', `${f(w(c.t, 38, 1.2, 80, c.seed * 6), 1)} %`],
    ]),
  piping: generic('Perpipaan', 'Jalur pipa penghubung antar mesin (minyak, steam, air, lumpur).',
    [['Material', 'Baja karbon, terisolasi'], ['Sambungan', 'Flens']],
    (c) => [
      ['Aliran', `${f(on(c, w(c.t, 22, 3, 30, c.seed * 6)), 1)} m3/jam`],
      ['Tekanan', `${f(on(c, w(c.t, 4.2, 0.4, 22, c.seed * 6)), 1)} Bar`],
      ['Suhu', `${f(on(c, w(c.t, 88, 3, 45)), 0)} °C`],
    ]),
  tank: generic('Tangki Proses', 'Tangki proses klarifikasi (pemisahan minyak, air, dan lumpur).',
    [['Material', 'Baja, terisolasi'], ['Tipe', 'Tangki vertikal']],
    (c) => {
      const lv = c.sim.levelOf(c.id, 0);
      return [
        ['Level', `${f(lv * 100, 0)} %`],
        ['Temperature', `${f(w(c.t, 90, 2, 60, c.seed * 6), 0)} °C`],
        ['Pompa', c.run ? 'RUNNING' : 'STOPPED'],
        ['Aliran masuk', `${f(on(c, w(c.t, 18, 2, 33)), 1)} m3/jam`],
      ];
    }),
  depericarper: generic('Depericarper', 'Memisahkan fiber dari nut dengan hembusan udara dan siklon.',
    [['Kolom udara', 'Ø 1,1 m, tinggi 5 m'], ['Fan', 'Induced draft']],
    (c) => [
      ['Putaran fan', `${f(on(c, 1450 + w(c.t, 0, 20, 30)), 0)} RPM`],
      ['Aliran udara', `${f(on(c, w(c.t, 9800, 300, 40)), 0)} m3/jam`],
      ['Efisiensi pisah', `${f(w(c.t, 96, 0.6, 70), 1)} %`],
    ]),
  silo: generic('Silo', 'Menampung dan mengeringkan nut / kernel.',
    [['Kapasitas', '60 ton'], ['Tipe', 'Silo baja kerucut']],
    (c) => [
      ['Level', `${f(c.sim.levelOf(c.id, 0) * 100, 0)} %`],
      ['Suhu udara', `${f(on(c, w(c.t, 68, 2, 50)), 0)} °C`],
      ['Kadar air', `${f(w(c.t, 9, 0.5, 90, c.seed * 6), 1)} %`],
    ]),
  'ripple-mill': generic('Ripple Mill', 'Memecah cangkang nut untuk melepaskan kernel.',
    [['Daya motor', '15 kW'], ['Tipe', 'Rotor + ripple plate']],
    (c) => [
      ['Putaran rotor', `${f(on(c, 1180 + w(c.t, 0, 15, 24)), 0)} RPM`],
      ['Efisiensi pecah', `${f(w(c.t, 95, 0.8, 55), 1)} %`],
      ['Beban motor', `${f(on(c, w(c.t, 72, 5, 31)), 0)} %`],
    ]),
  separator: generic('Kernel Separator', 'Memisahkan kernel dari cangkang dengan larutan clay bath (berat jenis).',
    [['Volume bath', '~6 m3'], ['Agitator', 'Motor + gearbox']],
    (c) => [
      ['Densitas clay', `${f(w(c.t, 1.12, 0.01, 40), 2)} kg/L`],
      ['Kemurnian kernel', `${f(w(c.t, 97.5, 0.5, 50), 1)} %`],
      ['Putaran agitator', `${f(on(c, 32), 0)} RPM`],
    ]),
  furnace: generic('Furnace', 'Ruang bakar fiber dan cangkang sebagai bahan bakar boiler.',
    [['Bahan bakar', 'Fiber + shell'], ['Grate', 'Traveling grate']],
    (c) => [
      ['Suhu furnace', `${f(on(c, w(c.t, 780, 25, 36)), 0)} °C`],
      ['Draft', `${f(on(c, w(c.t, -25, 3, 21)), 0)} Pa`],
      ['Umpan bahan bakar', `${f(on(c, w(c.t, 6.8, 0.5, 33)), 1)} ton/jam`],
      ['Oksigen sisa', `${f(w(c.t, 6.2, 0.4, 28), 1)} %`],
    ]),
  boiler: generic('Boiler', 'Water-tube boiler penghasil steam bertekanan untuk proses dan turbin.',
    [['Kapasitas', '30 ton steam/jam'], ['Tekanan desain', '25 Bar'], ['Bahan bakar', 'Fiber + shell']],
    (c) => [
      ['Steam pressure', `${f(on(c, w(c.t, 22, 0.5, 40)), 1)} Bar`],
      ['Steam flow', `${f(on(c, w(c.t, 28, 1.5, 55)), 1)} ton/jam`],
      ['Level drum', `${f(on(c, w(c.t, 50, 4, 29)), 0)} %`],
      ['Efficiency', `${f(on(c, w(c.t, 84, 1, 70)), 0)} %`],
    ]),
  'dust-collector': generic('Dust Collector', 'Multi-cyclone penangkap abu terbang dari gas buang.',
    [['Tipe', 'Multi-cyclone'], ['Efisiensi desain', '95 %']],
    (c) => [
      ['Delta P', `${f(on(c, w(c.t, 90, 8, 22)), 0)} mmH2O`],
      ['Efisiensi', `${f(on(c, w(c.t, 96, 0.5, 50)), 1)} %`],
      ['Level abu', `${f(w(c.t, 35, 10, 120, c.seed * 6), 0)} %`],
    ]),
  fan: generic('Fan Boiler', 'Mengalirkan udara pembakaran atau gas buang.',
    [['Tipe', 'Centrifugal'], ['Penggerak', 'Motor listrik']],
    (c) => [
      ['Putaran', `${f(on(c, 1470 + w(c.t, 0, 12, 20, c.seed * 6)), 0)} RPM`],
      ['Aliran', `${f(on(c, w(c.t, 41000, 1500, 31)), 0)} m3/jam`],
      ['Arus motor', `${f(on(c, w(c.t, 82, 4, 26)), 0)} A`],
    ]),
  turbine: generic('Turbin Uap', 'Mengubah energi steam menjadi putaran untuk generator.',
    [['Tipe', 'Back-pressure'], ['Daya', '1,5 MW']],
    (c) => [
      ['Putaran', `${f(on(c, 5800 + w(c.t, 0, 20, 17)), 0)} RPM`],
      ['Tekanan masuk', `${f(on(c, w(c.t, 21, 0.5, 40)), 1)} Bar`],
      ['Tekanan keluar', `${f(on(c, w(c.t, 3.0, 0.15, 25)), 2)} Bar`],
      ['Daya', `${f(on(c, w(c.t, 1450, 40, 36)), 0)} kW`],
    ]),
  generator: generic('Generator', 'Membangkitkan listrik untuk kebutuhan pabrik.',
    [['Daya', '1,5 MW'], ['Tegangan', '400 V']],
    (c) => [
      ['Output', `${f(on(c, w(c.t, 1420, 40, 36)), 0)} kW`],
      ['Tegangan', `${f(on(c, w(c.t, 400, 3, 23)), 0)} V`],
      ['Frekuensi', `${f(on(c, w(c.t, 50, 0.05, 19)), 2)} Hz`],
      ['Faktor daya', `${f(on(c, 0.86 + w(c.t, 0, 0.01, 30)), 2)}`],
    ]),
  pump: generic('Pompa', 'Pompa feed water boiler.',
    [['Tipe', 'Multistage horizontal'], ['Daya', '45 kW']],
    (c) => [
      ['Aliran', `${f(on(c, w(c.t, 34, 2, 30)), 1)} m3/jam`],
      ['Tekanan', `${f(on(c, w(c.t, 28, 1, 27)), 1)} Bar`],
      ['Arus motor', `${f(on(c, w(c.t, 78, 3, 24)), 0)} A`],
    ]),
  chimney: generic('Cerobong', 'Membuang gas buang boiler ke atmosfer dengan ketinggian 37 m.',
    [['Tinggi', '37 m'], ['Bahan', 'Baja berlapis']],
    (c) => [
      ['Suhu gas buang', `${f(on(c, w(c.t, 180, 6, 38)), 0)} °C`],
      ['Opasitas', `${f(on(c, w(c.t, 14, 3, 25)), 0)} %`],
      ['Partikulat', `${f(on(c, w(c.t, 85, 8, 33)), 0)} mg/Nm3`],
    ]),
  'cpo-tank': generic('Tangki CPO', 'Tangki penimbun minyak sawit mentah (CPO) bersuhu terjaga.',
    [['Ø', '8 m'], ['Tinggi', '12 m'], ['Kapasitas', '~600 ton']],
    (c) => {
      const lv = c.sim.levelOf(c.id, 0);
      return [
        ['Level', `${f(lv * 100, 0)} %`],
        ['Volume', `${f(lv * 600, 0)} ton`],
        ['Temperature', `${f(w(c.t, 52, 1.5, 90, c.seed * 6), 0)} °C`],
        ['FFA', `${f(w(c.t, 3.1, 0.15, 120, c.seed * 6), 2)} %`],
        ['Status aliran', c.sim.levelTrend(c.id) > 0 ? 'MENGISI' : 'MENGURANGI'],
      ];
    }),
  walkway: generic('Jembatan Inspeksi', 'Jembatan inspeksi antar tangki CPO di ketinggian puncak.',
    [['Lebar', '1,0 m'], ['Pagar', 'Ya']],
    () => [['Inspeksi terakhir', 'Hari ini 07:30'], ['Kondisi', 'Baik']]),
};
