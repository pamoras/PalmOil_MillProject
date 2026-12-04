import { clamp } from '../utils/format.js';

/**
 * Simulator data produksi untuk DEMO MODE.
 * Nanti dapat diganti dengan sumber data nyata (API / SCADA) tanpa mengubah UI,
 * selama objek yang dikembalikan memiliki bentuk yang sama.
 */
export class DemoSimulator {
  constructor() {
    this.state = { ffb: 1248.6, oer: 21.0, ker: 4.5, eff: 92.4 };
  }

  snapshot() {
    const s = this.state;
    return {
      ffb: s.ffb,
      cpo: (s.ffb * s.oer) / 100,
      kernel: (s.ffb * s.ker) / 100,
      oer: s.oer,
      ker: s.ker,
      eff: s.eff,
    };
  }

  tick() {
    const s = this.state;
    const wiggle = (amp) => (Math.random() - 0.5) * amp;
    s.ffb += 0.18 + Math.random() * 0.12;
    s.oer = clamp(s.oer + wiggle(0.1), 20.4, 21.6);
    s.ker = clamp(s.ker + wiggle(0.04), 4.3, 4.7);
    s.eff = clamp(s.eff + wiggle(0.3), 91, 94);
    return this.snapshot();
  }
}
