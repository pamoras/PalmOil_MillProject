import { VehicleSystem } from './VehicleSystem.js';
import { FlowSystem } from './FlowSystem.js';
import { PlumeSystem } from './Plume.js';
import { MachineSimulation } from '../../sim/simulation.js';

/**
 * Orkestrasi semua animasi Tahap 4. Satu-satunya titik masuk dari render loop:
 *   animation.update(dtDetik)      (delta time dari requestAnimationFrame)
 * Animasi bisa dijeda (playing=false) dan dipercepat/diperlambat (speed).
 * Mencakup: truk, lori + pintu sterilizer, palang, putaran mesin, belt & material,
 * aliran fluida di pipa, level tangki, asap cerobong, dan steam venting.
 */
export class AnimationManager {
  constructor(scene, factory) {
    this.registry = factory.machines;
    this.sim = new MachineSimulation(this.registry);
    this.playing = true;
    this.speed = 1;

    this.vehicles = new VehicleSystem(this.registry, this.sim);
    this.flow = new FlowSystem(scene, factory.flows);
    this.plumes = new PlumeSystem(scene);
    this._setupPlumes();

    this.loris = [1, 2, 3].map((n) => ({ group: this.registry.get(`LORI_0${n}`), ster: `STERILIZER_0${n}` }));
    this.doors = this.registry.swings.filter((s) => s.key === 'door');
    this.barrier = this.registry.swings.find((s) => s.machineId === 'BARRIER_GATE_01') || null;

    this._poses();            // pose awal konsisten sebelum frame pertama
  }

  _setupPlumes() {
    // asap cerobong (bergantung pada boiler + furnace)
    this.plumes.addEmitter({
      pos: [-4, 38.3, -43], rate: 16, life: 9, vy: 3.0, wind: [1.5, 0.7], spread: 0.5, drag: 0.04,
      size0: 1.8, size1: 9, color: 0x8d9692, alpha: 0.5,
      when: (sim) => (sim && sim.isRunning('BOILER_01') && sim.isRunning('FURNACE_01') ? 1 : 0),
    });
    // steam venting sterilizer (3 mufflers) saat fase VENTING
    [-20, -13, -6].forEach((tz, i) => {
      const id = `STERILIZER_0${i + 1}`;
      this.plumes.addEmitter({
        pos: [-12, 7.6, tz - 3.0], rate: 34, life: 2.4, vy: 3.2, wind: [0.4, -0.2], spread: 0.35, drag: 0.2,
        size0: 0.6, size1: 3.2, color: 0xf2f6f4, alpha: 0.7,
        when: (sim) => (sim && sim.ster.get(id).phase === 'VENTING' && sim.isRunning(id) ? 1 : 0),
      });
    });
  }

  setPlumeScale(heightPx, fovDeg) {
    this.plumes.setScale(heightPx, fovDeg);
  }

  setPlaying(v) { this.playing = v; }
  setSpeed(v) { this.speed = v; }

  /** Pose berbasis state simulasi: lori, pintu, palang, level. */
  _poses() {
    const sim = this.sim;
    for (const l of this.loris) {
      const s = sim.ster.get(l.ster);
      if (l.group && s) { l.group.position.x = s.x; l.group.visible = !s.hide; }
    }
    for (const d of this.doors) {
      const s = sim.ster.get(d.machineId);
      if (s) d.group.rotation[d.axis] = d.min + (d.max - d.min) * s.door;
    }
    if (this.barrier) this.barrier.group.rotation[this.barrier.axis] = this.barrier.max * sim.barrierOpen;
    for (const lv of this.registry.levels) {
      lv.group.scale.y = Math.max(0.001, lv.usable * sim.levelOf(lv.machineId, lv.index));
    }
  }

  update(dtReal) {
    if (!this.playing) return;
    const dt = dtReal * this.speed;
    const sim = this.sim;

    sim.update(dt);
    this.vehicles.update(dt);

    // palang gerbang: buka bila ada truk dalam radius 16 m
    const want = this.vehicles.nearestToBarrier < 16 ? 1 : 0;
    sim.barrierOpen += (want - sim.barrierOpen) * Math.min(1, dt * 2.5);

    // putaran kontinu (drum thresher, kopling press, agitator, flywheel, ...)
    for (const s of this.registry.spinners) {
      if (sim.isRunning(s.machineId)) s.group.rotation[s.axis] += s.speed * dt;
    }

    this._poses();
    this.flow.update(dt, sim);
    this.plumes.update(dt, sim);
  }

  dispose() {
    this.flow.dispose();
    this.plumes.dispose();
  }
}
