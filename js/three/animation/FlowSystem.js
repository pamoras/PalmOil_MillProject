import * as THREE from 'three';
import { createRng } from '../../utils/rng.js';

/**
 * Aliran material & fluida dengan InstancedMesh (2-3 draw call untuk seluruh pabrik):
 *  - belt conveyor: strip belt bergerak + potongan material di atas belt
 *  - pipa: pita fluida (minyak, steam, air, lumpur) bergerak di sepanjang jalur pipa
 * Hanya aliran yang pemiliknya (mesin) berstatus RUNNING yang digerakkan.
 */
export const MATERIAL_KIND = {
  fruit:  { color: 0xd2641f, size: [0.46, 0.32, 0.5],  spacing: 0.9,  speed: 1.15 },
  efb:    { color: 0x8a6a45, size: [0.5, 0.3, 0.55],   spacing: 0.85, speed: 1.15 },
  cake:   { color: 0x5e4128, size: [0.4, 0.26, 0.4],   spacing: 0.7,  speed: 1.0 },
  fibre:  { color: 0xb08a55, size: [0.42, 0.24, 0.45], spacing: 0.75, speed: 1.0 },
  nut:    { color: 0x3b2f28, size: [0.22, 0.16, 0.22], spacing: 0.45, speed: 1.0 },
  mix:    { color: 0xcdb27a, size: [0.22, 0.15, 0.22], spacing: 0.45, speed: 1.0 },
  kernel: { color: 0xefe0b0, size: [0.2, 0.14, 0.2],   spacing: 0.42, speed: 1.0 },
};

export const FLUID_KIND = {
  oil:    { color: 0xffc94a, speed: 2.2, spacing: 2.6, len: 0.7 },
  steam:  { color: 0xf4f8f6, speed: 5.0, spacing: 3.2, len: 1.1 },
  water:  { color: 0x59b7ff, speed: 2.0, spacing: 2.4, len: 0.7 },
  sludge: { color: 0xa9794a, speed: 1.5, spacing: 2.4, len: 0.7 },
};

const UP = new THREE.Vector3(0, 1, 0);

export class FlowSystem {
  /** @param {THREE.Scene} scene  @param {object[]} flows deskriptor dari Factory (belt / pipe) */
  constructor(scene, flows) {
    this.scene = scene;
    this.time = 0;
    this.rng = createRng(777);
    this.belts = [];
    this.pipes = [];

    for (const f of flows) {
      if (f.type === 'belt' && MATERIAL_KIND[f.kind]) this.belts.push(this._makeBelt(f));
      else if (f.type === 'pipe' && FLUID_KIND[f.fluid]) this.pipes.push(this._makePipe(f));
    }

    const nItems = this.belts.reduce((n, b) => n + b.items, 0);
    const nStripes = this.belts.reduce((n, b) => n + b.stripes, 0);
    const nBands = this.pipes.reduce((n, p) => n + p.count, 0);

    this.itemMesh = this._instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), nItems, 'flow-items');
    this.stripeMesh = this._instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x38413d, roughness: 0.9 }), nStripes, 'flow-belt-stripes');
    this.bandMesh = this._instanced(new THREE.CylinderGeometry(1, 1, 1, 10, 1, false), new THREE.MeshBasicMaterial({ color: 0xffffff }), nBands, 'flow-pipe-bands');

    // atur warna & offset tetap per instans
    let ii = 0;
    for (const b of this.belts) {
      b.itemBase = ii;
      for (let k = 0; k < b.items; k++, ii++) {
        const c = new THREE.Color(b.kind.color).multiplyScalar(0.8 + this.rng() * 0.4);
        this.itemMesh.setColorAt(ii, c);
      }
    }
    let bi = 0;
    for (const p of this.pipes) {
      p.base = bi;
      const c = new THREE.Color(p.kind.color);
      for (let k = 0; k < p.count; k++, bi++) this.bandMesh.setColorAt(bi, c);
    }
    let si = 0;
    for (const b of this.belts) { b.stripeBase = si; si += b.stripes; }
    if (this.itemMesh.instanceColor) this.itemMesh.instanceColor.needsUpdate = true;
    if (this.bandMesh.instanceColor) this.bandMesh.instanceColor.needsUpdate = true;

    this._m = new THREE.Matrix4();
    this._p = new THREE.Vector3();
    this._s = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this.update(0, null); // pose awal
  }

  _instanced(geo, mat, n, name) {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    mesh.name = name;
    mesh.count = n;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(mesh);
    return mesh;
  }

  _makeBelt(f) {
    const a = new THREE.Vector3(...f.a);
    const c = new THREE.Vector3(...f.c);
    const d = c.clone().sub(a);
    const L = d.length();
    d.normalize();
    let side = new THREE.Vector3().crossVectors(d, UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0); else side.normalize();
    const n = new THREE.Vector3(...f.n).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side.clone().negate(), n, d));
    const kind = MATERIAL_KIND[f.kind];
    const items = Math.max(1, Math.floor(L / kind.spacing));
    const stripes = Math.max(1, Math.floor(L / 1.2));
    const lat = [];
    const phase = [];
    const scl = [];
    for (let i = 0; i < items; i++) {
      phase.push(i * kind.spacing + this.rng() * kind.spacing * 0.4);
      lat.push((this.rng() - 0.5) * f.width * 0.55);
      scl.push(0.8 + this.rng() * 0.45);
    }
    return { owner: f.owner, a, d, L, side, n, q, width: f.width, lift: f.lift, kind, items, stripes, lat, phase, scl, itemBase: 0, stripeBase: 0 };
  }

  _makePipe(f) {
    const pts = f.points.map((p) => new THREE.Vector3(...p));
    const seg = [];
    let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dir = pts[i + 1].clone().sub(pts[i]);
      const len = dir.length();
      if (len < 1e-4) continue;
      dir.divideScalar(len);
      seg.push({ a: pts[i], dir, len, start: L, q: new THREE.Quaternion().setFromUnitVectors(UP, dir) });
      L += len;
    }
    const kind = FLUID_KIND[f.fluid];
    const count = Math.max(1, Math.floor(L / kind.spacing));
    const phase = Array.from({ length: count }, (_, i) => i * kind.spacing + this.rng() * 0.3);
    return { owner: f.owner, fluid: f.fluid, r: f.r, seg, L, kind, count, phase, base: 0 };
  }

  /** dt dalam detik; sim bisa null saat inisialisasi (semua aktif). */
  update(dt, sim) {
    this.time += dt;
    const { _m: m, _p: p, _s: s, _q: q } = this;

    for (const b of this.belts) {
      if (sim && !sim.isActive(b.owner, null)) continue;
      const adv = this.time * b.kind.speed;
      for (let k = 0; k < b.items; k++) {
        const pos = (b.phase[k] + adv) % b.L;
        const sc = b.scl[k];
        const hh = b.kind.size[1] * sc;
        p.copy(b.a).addScaledVector(b.d, pos).addScaledVector(b.n, b.lift + hh / 2).addScaledVector(b.side, b.lat[k]);
        s.set(b.kind.size[0] * sc, hh, b.kind.size[2] * sc);
        m.compose(p, b.q, s);
        this.itemMesh.setMatrixAt(b.itemBase + k, m);
      }
      const sadv = this.time * 1.15;
      for (let k = 0; k < b.stripes; k++) {
        const pos = (k * 1.2 + sadv) % b.L;
        p.copy(b.a).addScaledVector(b.d, pos).addScaledVector(b.n, b.lift + 0.012);
        s.set(b.width * 0.96, 0.016, 0.1);
        m.compose(p, b.q, s);
        this.stripeMesh.setMatrixAt(b.stripeBase + k, m);
      }
    }

    for (const pi of this.pipes) {
      if (sim && !sim.isActive(pi.owner, pi.fluid)) continue;
      const adv = this.time * pi.kind.speed;
      for (let k = 0; k < pi.count; k++) {
        const d = (pi.phase[k] + adv) % pi.L;
        let sg = pi.seg[pi.seg.length - 1];
        for (const cand of pi.seg) if (d < cand.start + cand.len) { sg = cand; break; }
        const t = Math.min(sg.len, d - sg.start);
        p.copy(sg.a).addScaledVector(sg.dir, t);
        s.set(pi.r * 1.16, pi.kind.len, pi.r * 1.16);
        m.compose(p, sg.q, s);
        this.bandMesh.setMatrixAt(pi.base + k, m);
      }
    }
    this.itemMesh.instanceMatrix.needsUpdate = true;
    this.stripeMesh.instanceMatrix.needsUpdate = true;
    this.bandMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const mesh of [this.itemMesh, this.stripeMesh, this.bandMesh]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose?.();
    }
  }
}
