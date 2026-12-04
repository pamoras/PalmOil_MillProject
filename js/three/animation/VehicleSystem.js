import { Path2D, roadY } from './PathRoute.js';

/**
 * Truk TBS: gerbang -> palang -> weighbridge (berhenti menimbang) -> jalan M2 -> tanjakan Loading Ramp
 * (berhenti membongkar, berputar 180 derajat) -> keluar lewat jalur M1 sisi timur.
 * Berbasis delta time; percepatan/pengereman halus. Posisi truk ditulis ke THREE.Group mesin.
 */
const IN_PATH = [[-62, 105], [-62, 33.5], [-46, 33.5], [-46, -2], [-47, -9]];
const OUT_PATH = [[-47, -9], [-47, 12], [-46, 28], [-46, 30.5], [-59, 30.5], [-59, 105]];

const V_MAX_IN = 6.0;   // m/s
const V_MAX_OUT = 5.0;
const ACC = 1.6;        // m/s2
const BRAKE = 2.2;      // m/s2

export class VehicleSystem {
  constructor(registry, sim) {
    this.sim = sim;
    this.pathIn = new Path2D(IN_PATH, 6);
    this.pathOut = new Path2D(OUT_PATH, 5);
    this.sWeigh = this.pathIn.distanceAtZ(44);
    this.trucks = ['TRUCK_FFB_01', 'TRUCK_FFB_02'].map((id, i) => ({
      id, group: registry.get(id), i,
      stage: 'wait', wait: i === 0 ? 0 : 24,   // truk ke-2 muncul setelah jeda
      s: 0, v: 0, dwell: 0, stopsDone: 0, yaw: 0, turnT: 0, yaw0: 0,
    }));
    this.proximity = new Map(); // id -> jarak ke palang (untuk palang otomatis)
    this._init();
  }

  _init() {
    // Truk pertama langsung berada di weighbridge agar adegan awal informatif.
    const t = this.trucks[0];
    t.stage = 'in';
    t.s = this.sWeigh;
    t.v = 0;
    t.dwell = 3.5;
    t.stopsDone = 1;   // sedang berada di perhentian pertama (weighbridge)
    t.weighing = true;
    this.sim.truckEvent('weigh_start', t.id);
    this.sim.setTruck(t.id, { state: 'WEIGHING', dest: 'Weighbridge', speed: 0, cargo: 17.2 });
    for (const tr of this.trucks) this._place(tr);
    const t2 = this.trucks[1];
    t2.group.visible = false;
    this.sim.setTruck(t2.id, { state: 'WAITING', dest: 'Menuju gerbang', speed: 0, cargo: 0 });
  }

  /** Tulis posisi & orientasi truk dari state. */
  _place(t) {
    const g = t.group;
    if (!g) return;
    const path = t.stage === 'out' ? this.pathOut : this.pathIn;
    let x; let z; let yaw;
    if (t.stage === 'turn') {
      x = this.pathIn.pts[this.pathIn.pts.length - 1][0];
      z = this.pathIn.pts[this.pathIn.pts.length - 1][1];
      const k = Math.min(1, t.turnT);
      const e = k * k * (3 - 2 * k);
      yaw = t.yaw0 + Math.PI * e;
    } else {
      const p = path.sample(t.s);
      x = p.x; z = p.z;
      yaw = Math.atan2(-p.dz, p.dx);
    }
    const y = roadY(x, z);
    const dx = Math.cos(yaw);
    const dz = -Math.sin(yaw);
    const pitch = Math.atan2(roadY(x + dx, z + dz) - roadY(x - dx, z - dz), 2);
    g.rotation.order = 'YZX';
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.rotation.z = pitch;
    t.yaw = yaw;
    t.pos = { x, z };
  }

  _stops(t) {
    if (t.stage === 'in') return [
      { s: this.sWeigh, t: 5, state: 'WEIGHING', start: 'weigh_start', end: 'weigh_end', dest: 'Weighbridge' },
      { s: this.pathIn.length, t: 7, state: 'UNLOADING', start: 'unload_start', end: 'unload_end', dest: 'Loading Ramp', final: true },
    ];
    return [];
  }

  update(dt) {
    for (const t of this.trucks) this._step(t, dt);
    // jarak truk ke palang gerbang (z = 50.2) untuk membuka/menutup otomatis
    let nearest = 1e9;
    for (const t of this.trucks) {
      if (!t.group.visible || !t.pos) continue;
      if (t.pos.x < -56 && t.pos.x > -68) nearest = Math.min(nearest, Math.abs(t.pos.z - 50.2));
    }
    this.nearestToBarrier = nearest;
  }

  _step(t, dt) {
    const id = t.id;
    if (t.stage === 'wait') {
      t.wait -= dt;
      if (t.wait <= 0) {
        t.stage = 'in'; t.s = 0; t.v = V_MAX_IN; t.stopsDone = 0; t.group.visible = true;
        this.sim.setTruck(id, { state: 'MOVING', dest: 'Weighbridge', speed: t.v, cargo: 0 });
        this._place(t);
      }
      return;
    }

    if (t.stage === 'turn') {
      t.turnT += dt / 3.2;
      if (t.turnT >= 1) {
        t.stage = 'out'; t.s = 0; t.v = 0;
        this.sim.setTruck(id, { state: 'MOVING', dest: 'Keluar pabrik', speed: 0 });
      }
      this._place(t);
      return;
    }

    if (t.dwell > 0) {
      t.dwell -= dt;
      if (t.dwell <= 0) {
        const stops = this._stops(t);
        const cur = stops[t.stopsDone - 1] ?? stops[0];
        if (t.weighing) { t.weighing = false; this.sim.truckEvent('weigh_end', id); }
        if (t.unloading) { t.unloading = false; this.sim.truckEvent('unload_end', id); }
        if (cur && cur.final) {
          t.stage = 'turn'; t.turnT = 0; t.yaw0 = t.yaw;
          this.sim.setTruck(id, { state: 'MOVING', dest: 'Berputar di ramp', speed: 0 });
        } else {
          this.sim.setTruck(id, { state: 'MOVING', dest: 'Loading Ramp', speed: 0 });
        }
      }
      return;
    }

    // bergerak mengikuti lintasan
    const path = t.stage === 'out' ? this.pathOut : this.pathIn;
    const vmax = t.stage === 'out' ? V_MAX_OUT : V_MAX_IN;
    const stops = this._stops(t);
    const next = stops[t.stopsDone];
    let vTarget = vmax;
    if (next) vTarget = Math.min(vmax, Math.sqrt(2 * BRAKE * Math.max(0, next.s - t.s)) + 0.15);
    t.v += Math.max(-BRAKE * dt, Math.min(ACC * dt, vTarget - t.v));
    t.s += t.v * dt;

    if (next && next.s - t.s < 0.04 && t.v < 0.5) {
      t.s = next.s; t.v = 0; t.dwell = next.t; t.stopsDone += 1;
      if (next.start === 'weigh_start') t.weighing = true;
      if (next.start === 'unload_start') t.unloading = true;
      this.sim.truckEvent(next.start, id);
      this.sim.setTruck(id, { state: next.state, dest: next.dest, speed: 0 });
    } else if (!next && t.s >= path.length) {
      // keluar dari area: sembunyikan dan jadwalkan kemunculan berikutnya
      t.stage = 'wait'; t.wait = 14; t.group.visible = false; t.v = 0;
      this.sim.setTruck(id, { state: 'WAITING', dest: 'Menuju gerbang', speed: 0, cargo: 0 });
      return;
    } else {
      this.sim.setTruck(id, { speed: t.v });
    }
    this._place(t);
  }
}
