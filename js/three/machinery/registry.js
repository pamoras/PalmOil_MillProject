import * as THREE from 'three';
import { ModelBuilder } from '../factory/ModelBuilder.js';

/**
 * Registry mesin: setiap mesin = satu THREE.Group dengan ID unik (mis. STERILIZER_01),
 * metadata di group.userData, dan geometri yang digabung per material.
 *
 * Bagian bergerak dibuat lewat api di dalam fungsi build:
 *   api.spin(pivot, axis, speed, fn)          putaran kontinu
 *   api.swing(pivot, axis, min, max, fn)      ayunan terkontrol (pintu, palang)
 *   api.level(opts, fn)                       isi cairan yang tingginya dapat berubah
 * Deskriptor aliran (belt/pipa) dikumpulkan ke registry.flows dalam koordinat dunia.
 * Animasinya dijalankan oleh js/three/animation/AnimationManager.js.
 */
export class MachineRegistry {
  constructor(materials) {
    this.materials = materials;
    this.group = new THREE.Group();
    this.group.name = 'machinery';
    this.machines = new Map();
    this.spinners = [];   // { group, machineId, axis, speed }
    this.swings = [];     // { group, machineId, axis, min, max, key }
    this.levels = [];     // { group, machineId, usable, fill, index }
    this.flows = [];      // deskriptor aliran dalam koordinat dunia
    this.labels = [];
  }

  /**
   * @param {{id:string,type:string,name:string,station:string,position?:number[],rotY?:number,
   *          label?:number[],dynamic?:boolean}} spec  dynamic = bergerak (tanpa bayangan statis)
   * @param {(b:ModelBuilder, api:object)=>void} build
   */
  define(spec, build) {
    const { id } = spec;
    if (this.machines.has(id)) throw new Error(`ID mesin duplikat: ${id}`);

    const b = new ModelBuilder(id);
    const parts = [];
    const levelCount = { n: 0 };
    const api = {
      materials: this.materials,
      spin: (pivot, axis, speed, fn) => parts.push({ kind: 'spin', pivot, axis, speed, fn }),
      swing: (pivot, axis, min, max, fn, key = 'main') => parts.push({ kind: 'swing', pivot, axis, min, max, fn, key }),
      level: (opts, fn) => parts.push({ kind: 'level', opts, fn, index: levelCount.n++ }),
    };
    b.api = api;
    build(b, api);

    const g = b.build(this.materials);
    g.name = id;
    const pos = spec.position || [0, 0, 0];
    g.position.set(pos[0], pos[1], pos[2]);
    g.rotation.y = spec.rotY || 0;
    g.userData = {
      ...g.userData,
      id, type: spec.type, name: spec.name, station: spec.station, isMachine: true,
      dynamic: !!spec.dynamic,
    };

    // bagian animasi -> child group dengan builder sendiri
    for (const p of parts) {
      const sb = new ModelBuilder(`${id}:${p.kind}`);
      p.fn(sb);
      const pg = sb.build(this.materials);
      pg.name = `${id}:${p.kind}`;
      pg.traverse((o) => { if (o.isMesh) o.castShadow = false; }); // bayangan statis tidak ikut bergerak
      if (p.kind === 'level') {
        pg.position.set(...p.opts.pivot);
        pg.rotation.y = p.opts.ry;
        pg.scale.y = Math.max(0.001, p.opts.usable * p.opts.fill);
        this.levels.push({ group: pg, machineId: id, usable: p.opts.usable, fill: p.opts.fill, index: p.index });
      } else {
        pg.position.set(...p.pivot);
        if (p.kind === 'spin') this.spinners.push({ group: pg, machineId: id, axis: p.axis, speed: p.speed });
        else this.swings.push({ group: pg, machineId: id, axis: p.axis, min: p.min, max: p.max, key: p.key });
      }
      g.add(pg);
    }

    if (spec.dynamic) g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    g.traverse((o) => { if (o.isMesh) o.userData.machineId = id; });

    // aliran -> koordinat dunia (semua mesin memakai rotY = 0 kecuali yang ditandai)
    for (const f of b.flows) {
      const off = (v) => [v[0] + pos[0], v[1] + pos[1], v[2] + pos[2]];
      if (f.type === 'belt') this.flows.push({ ...f, owner: id, a: off(f.a), c: off(f.c) });
      else this.flows.push({ ...f, owner: id, points: f.points.map(off) });
    }

    this.group.add(g);
    this.machines.set(id, g);
    const off = spec.label || [0, 4, 0];
    this.labels.push({ id, text: id, x: pos[0] + off[0], y: pos[1] + off[1], z: pos[2] + off[2] });
    return g;
  }

  get(id) { return this.machines.get(id) || null; }
  ids() { return [...this.machines.keys()]; }
  list() { return [...this.machines.values()].map((g) => g.userData); }
  byStation(station) { return this.list().filter((m) => m.station === station); }
  setVisible(v) { this.group.visible = v; }

  dispose() {
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
}
