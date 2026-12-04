import { SPECS } from './specs.js';

/**
 * Simulasi operasional (DEMO MODE): status mesin, siklus sterilizer, level tangki, dan statistik.
 * Waktu simulasi (t) hanya maju saat update() dipanggil, jadi animasi yang dijeda ikut membekukan data.
 */
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/** Urutan siklus sterilizer: posisi lori (x dunia) & bukaan pintu (0..1). */
export const CYCLE = [
  { id: 'LOADING',     d: 5,  f: () => ({ x: -38, door: 0 }) },
  { id: 'TO_DOOR',     d: 3,  f: (p) => ({ x: lerp(-38, -35, ease(p)), door: 0 }) },
  { id: 'DOOR_OPEN',   d: 2,  f: (p) => ({ x: -35, door: ease(p) }) },
  { id: 'ENTERING',    d: 4,  f: (p) => ({ x: lerp(-35, -30.5, ease(p)), door: 1 }) },
  { id: 'DOOR_CLOSE',  d: 2,  f: (p) => ({ x: -30.5, door: 1 - ease(p) }) },
  { id: 'STERILIZING', d: 14, f: () => ({ x: -30.5, door: 0, hide: true }) },
  { id: 'VENTING',     d: 3,  f: () => ({ x: -30.5, door: 0, hide: true }) },
  { id: 'DOOR_OPEN2',  d: 2,  f: (p) => ({ x: -30.5, door: ease(p) }) },
  { id: 'EXITING',     d: 4,  f: (p) => ({ x: lerp(-30.5, -35, ease(p)), door: 1 }) },
  { id: 'DOOR_CLOSE2', d: 2,  f: (p) => ({ x: -35, door: 1 - ease(p) }) },
  { id: 'RETURNING',   d: 3,  f: (p) => ({ x: lerp(-35, -38, ease(p)), door: 0 }) },
];
export const CYCLE_TOTAL = CYCLE.reduce((s, p) => s + p.d, 0);

export function evalCycle(clock) {
  let c = ((clock % CYCLE_TOTAL) + CYCLE_TOTAL) % CYCLE_TOTAL;
  for (const ph of CYCLE) {
    if (c < ph.d) return { phase: ph.id, progress: c / ph.d, hide: false, ...ph.f(c / ph.d) };
    c -= ph.d;
  }
  return { phase: 'LOADING', progress: 0, x: -38, door: 0, hide: false };
}

const TEMP_TARGET = { STERILIZING: 135, VENTING: 105, DOOR_OPEN2: 82, EXITING: 74, DOOR_CLOSE2: 68 };
const PRESS_TARGET = { STERILIZING: 2.8, VENTING: 0.8 };

/** Konfigurasi level tangki CPO (naik-turun periodik agar perubahan terlihat). */
const LEVEL_CFG = {
  CPO_TANK_01: { base: 0.62, amp: 0.30, per: 100, ph: 0.0 },
  CPO_TANK_02: { base: 0.50, amp: 0.35, per: 130, ph: 1.7 },
  CPO_TANK_03: { base: 0.70, amp: 0.25, per: 90,  ph: 3.2 },
  CPO_TANK_04: { base: 0.55, amp: 0.30, per: 150, ph: 4.4 },
};

export class MachineSimulation {
  constructor(registry) {
    this.registry = registry;
    this.t = 0;
    this.machines = new Map();
    for (const m of registry.list()) this.machines.set(m.id, { status: 'RUNNING', type: m.type });

    this.ster = new Map();
    ['STERILIZER_01', 'STERILIZER_02', 'STERILIZER_03'].forEach((id, i) => {
      const clock = i * 15;
      this.ster.set(id, { clock, count: 4 + i, temp: 60, pressure: 0, ...evalCycle(clock) });
    });

    this.trucks = new Map();
    this.weigh = { state: 'IDLE', last: 0, count: 12 };
    this.barrierOpen = 0;
    this.levelBase = new Map(registry.levels.map((l) => [`${l.machineId}#${l.index}`, l.fill]));
  }

  /* ---------- status mesin ---------- */
  isRunning(id) { return this.machines.get(id)?.status !== 'STOPPED'; }

  setRunning(id, on) {
    const m = this.machines.get(id);
    if (m) m.status = on ? 'RUNNING' : 'STOPPED';
  }

  canToggle(id) {
    const t = this.machines.get(id)?.type;
    return !!t && t !== 'truck' && t !== 'walkway';
  }

  /** Apakah aliran milik `owner` aktif? Aliran steam juga bergantung pada boiler. */
  isActive(owner, fluid) {
    if (fluid === 'steam' && !this.isRunning('BOILER_01')) return false;
    return owner === 'GLOBAL' ? true : this.isRunning(owner);
  }

  /** Status ringkas untuk tooltip & panel. */
  statusOf(id) {
    const m = this.machines.get(id);
    if (!m) return { text: 'UNKNOWN', tone: 'idle', detail: '' };
    if (m.status === 'STOPPED') return { text: 'STOPPED', tone: 'stop', detail: '' };
    if (m.type === 'truck') {
      const tr = this.trucks.get(id);
      return { text: tr ? tr.state : 'WAITING', tone: tr && tr.state === 'WAITING' ? 'idle' : 'run', detail: tr ? tr.dest : '' };
    }
    if (m.type === 'weighbridge') return { text: 'RUNNING', tone: 'run', detail: this.weigh.state };
    if (m.type === 'barrier') return { text: 'RUNNING', tone: 'run', detail: this.barrierOpen > 0.5 ? 'OPEN' : 'CLOSED' };
    return { text: 'RUNNING', tone: 'run', detail: '' };
  }

  /* ---------- update ---------- */
  update(dt) {
    this.t += dt;
    for (const [id, s] of this.ster) {
      if (this.isRunning(id)) {
        const before = Math.floor(s.clock / CYCLE_TOTAL);
        s.clock += dt;
        if (Math.floor(s.clock / CYCLE_TOTAL) > before) s.count += 1;
        Object.assign(s, evalCycle(s.clock));
      }
      const tt = TEMP_TARGET[s.phase] ?? 60;
      const pt = PRESS_TARGET[s.phase] ?? 0;
      const run = this.isRunning(id);
      s.temp += ((run ? tt : 55) - s.temp) * Math.min(1, dt * 0.7);
      s.pressure += ((run ? pt : 0) - s.pressure) * Math.min(1, dt * 1.1);
    }
  }

  /* ---------- level tangki ---------- */
  levelOf(id, index = 0) {
    const cfg = LEVEL_CFG[id];
    if (cfg) return Math.min(0.97, Math.max(0.06, cfg.base + cfg.amp * Math.sin((this.t * 2 * Math.PI) / cfg.per + cfg.ph)));
    const base = this.levelBase.get(`${id}#${index}`) ?? 0.6;
    const h = hash(id + index);
    return Math.min(0.95, Math.max(0.05, base + 0.07 * Math.sin((this.t * 2 * Math.PI) / (35 + h * 25) + h * 6)));
  }

  /** >0 bila level sedang naik (mengisi). */
  levelTrend(id) {
    const cfg = LEVEL_CFG[id];
    return cfg ? Math.cos((this.t * 2 * Math.PI) / cfg.per + cfg.ph) : 0;
  }

  /* ---------- kendaraan ---------- */
  setTruck(id, patch) {
    this.trucks.set(id, { state: 'WAITING', speed: 0, dest: '-', cargo: 0, ...this.trucks.get(id), ...patch });
  }

  /** Dipanggil VehicleSystem saat ada kejadian. */
  truckEvent(type, id) {
    const tr = this.trucks.get(id);
    if (type === 'weigh_start') this.weigh.state = 'WEIGHING';
    if (type === 'weigh_end') {
      this.weigh.state = 'IDLE';
      this.weigh.count += 1;
      this.weigh.last = 14 + ((this.weigh.count * 37) % 80) / 10;
      if (tr) tr.cargo = this.weigh.last;
    }
    if (type === 'unload_end' && tr) tr.cargo = 0;
  }

  /* ---------- metrik untuk panel ---------- */
  describe(id) {
    const g = this.registry.get(id);
    if (!g) return null;
    const u = g.userData;
    const spec = SPECS[u.type];
    const c = { id, sim: this, t: this.t, run: this.isRunning(id), seed: hash(id) };
    return {
      id, name: u.name, station: u.station, type: u.type,
      status: this.statusOf(id),
      label: spec?.label ?? u.type,
      desc: spec?.desc ?? '',
      specs: spec?.specs ?? [],
      metrics: spec ? spec.metrics(c) : [],
      canToggle: this.canToggle(id),
    };
  }
}
