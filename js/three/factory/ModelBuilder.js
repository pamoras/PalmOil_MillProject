import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * ModelBuilder: mengumpulkan banyak primitif (box, silinder, pipa, prisma, ...) lalu
 * menggabungkannya menjadi SATU mesh per "bucket" material. Warna disimpan sebagai
 * vertex color, sehingga seluruh pabrik hanya butuh puluhan draw call.
 *
 * Konvensi: box(cx, bawahY, cz, lebar, tinggi, dalam, warna) -> pusat x/z, alas di bawahY.
 */

const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const _d = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

/** [castShadow, receiveShadow] per bucket */
const SHADOWS = {
  matte: [true, true],
  metal: [true, true],
  roof: [true, true],
  glass: [false, false],
  mesh: [false, false],
  glow: [false, false],
  water: [false, true],
};

export function createMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    matte: std({ roughness: 0.9, metalness: 0.02 }),
    metal: std({ roughness: 0.5, metalness: 0.25 }),
    roof: std({ roughness: 0.6, metalness: 0.2 }),
    glass: std({ roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.75 }),
    mesh: std({ roughness: 0.9, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    water: std({ roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }),
  };
}

export class ModelBuilder {
  constructor(name) {
    this.name = name;
    this.buckets = {};
    this.meshes = {};
    this._stack = [];
    this.flows = [];   // deskriptor animasi aliran (belt / pipa), dibaca oleh sistem animasi
    this.api = null;   // diisi MachineRegistry (spin, swing, level)
  }

  /* ---------- transform stack (untuk objek komposit seperti truk & lampu) ---------- */

  push({ x = 0, y = 0, z = 0, ry = 0 } = {}) {
    _p.set(x, y, z);
    _q.setFromAxisAngle(UP, ry);
    const m = new THREE.Matrix4().compose(_p, _q, ONE);
    if (this._stack.length) m.premultiply(this._stack[this._stack.length - 1]);
    this._stack.push(m);
    return this;
  }

  pop() {
    this._stack.pop();
    return this;
  }

  _apply(geo, m) {
    if (this._stack.length) m.premultiply(this._stack[this._stack.length - 1]);
    geo.applyMatrix4(m);
    return geo;
  }

  _place(geo, x, y, z, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    return this._apply(geo, new THREE.Matrix4().compose(_p, _q, _s));
  }

  /* ---------- inti ---------- */

  add(geo, color, bucket = 'matte') {
    let g = geo;
    if (g.index) {
      g = g.toNonIndexed();
      geo.dispose();
    }
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    _c.set(color);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = _c.r;
      arr[i * 3 + 1] = _c.g;
      arr[i * 3 + 2] = _c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!this.buckets[bucket]) this.buckets[bucket] = [];
    this.buckets[bucket].push(g);
    return this;
  }

  /* ---------- primitif ---------- */

  box(cx, by, cz, w, h, d, color, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    this._place(g, cx, by + h / 2, cz, o);
    return this.add(g, color, o.mat || 'matte');
  }

  /** Silinder tegak dengan alas di `by`. */
  cyl(cx, by, cz, rTop, rBot, h, color, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, o.seg || 14, 1);
    this._place(g, cx, by + h / 2, cz, o);
    return this.add(g, color, o.mat || 'matte');
  }

  /** Silinder dengan titik pusat di (cx, cy, cz); rotasi lewat o.rx/o.rz. */
  cylC(cx, cy, cz, rTop, rBot, h, color, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, o.seg || 12, 1);
    this._place(g, cx, cy, cz, o);
    return this.add(g, color, o.mat || 'matte');
  }

  sphere(cx, cy, cz, r, color, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 10, o.seg ? Math.ceil(o.seg * 0.7) : 7);
    this._place(g, cx, cy, cz, o);
    return this.add(g, color, o.mat || 'metal');
  }

  /** Pipa silinder lurus dari titik a ke b (array [x,y,z]). */
  pipe(a, b, r, color, o = {}) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _d.length();
    if (len < 1e-4) return this;
    _d.normalize();
    const g = new THREE.CylinderGeometry(r, r, len, o.seg || 8, 1);
    _q.setFromUnitVectors(UP, _d);
    _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this._apply(g, new THREE.Matrix4().compose(_p, _q, ONE));
    return this.add(g, color, o.mat || 'metal');
  }

  /** Batang baja persegi dari titik a ke b (untuk bracing / penyangga). */
  strut(a, b, t, color, o = {}) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _d.length();
    if (len < 1e-4) return this;
    _d.normalize();
    const g = new THREE.BoxGeometry(t, len, t);
    _q.setFromUnitVectors(UP, _d);
    _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this._apply(g, new THREE.Matrix4().compose(_p, _q, ONE));
    return this.add(g, color, o.mat || 'metal');
  }

  /** Pipa bersiku: segmen lurus + bola kecil di tiap tikungan. */
  path(points, r, color, o = {}) {
    for (let i = 0; i < points.length - 1; i++) this.pipe(points[i], points[i + 1], r, color, o);
    for (let i = 1; i < points.length - 1; i++) {
      this.sphere(points[i][0], points[i][1], points[i][2], r * 1.12, color, { seg: 8, mat: o.mat || 'metal' });
    }
    return this;
  }

  /** Solid cembung dari titik & sisi; arah normal otomatis menghadap keluar. */
  _solidGeo(points, faces) {
    const center = new THREE.Vector3();
    for (const p of points) {
      center.x += p[0];
      center.y += p[1];
      center.z += p[2];
    }
    center.divideScalar(points.length);

    const A = new THREE.Vector3();
    const Bv = new THREE.Vector3();
    const C = new THREE.Vector3();
    const N = new THREE.Vector3();
    const E = new THREE.Vector3();
    const cen = new THREE.Vector3();
    const pos = [];

    for (const f of faces) {
      for (let i = 1; i < f.length - 1; i++) {
        A.fromArray(points[f[0]]);
        Bv.fromArray(points[f[i]]);
        C.fromArray(points[f[i + 1]]);
        N.subVectors(Bv, A).cross(E.subVectors(C, A));
        cen.copy(A).add(Bv).add(C).divideScalar(3).sub(center);
        if (N.dot(cen) < 0) pos.push(A.x, A.y, A.z, C.x, C.y, C.z, Bv.x, Bv.y, Bv.z);
        else pos.push(A.x, A.y, A.z, Bv.x, Bv.y, Bv.z, C.x, C.y, C.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }

  /** Prisma segitiga (atap pelana). Punggung atap searah sumbu z lokal; alas di `by`. */
  prism(cx, by, cz, w, d, rise, color, o = {}) {
    const hw = w / 2;
    const hd = d / 2;
    const pts = [[-hw, 0, -hd], [hw, 0, -hd], [0, rise, -hd], [-hw, 0, hd], [hw, 0, hd], [0, rise, hd]];
    const faces = [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [0, 3, 5, 2], [1, 2, 5, 4]];
    const g = this._solidGeo(pts, faces);
    this._place(g, cx, by, cz, o);
    return this.add(g, color, o.mat || 'matte');
  }

  /** Baji (tanjakan): naik ke arah +z lokal. Putar dengan o.ry. */
  wedge(cx, by, cz, w, len, h, color, o = {}) {
    const hw = w / 2;
    const hl = len / 2;
    const pts = [[-hw, 0, -hl], [-hw, 0, hl], [-hw, h, hl], [hw, 0, -hl], [hw, 0, hl], [hw, h, hl]];
    const faces = [[0, 1, 2], [3, 4, 5], [0, 3, 4, 1], [1, 4, 5, 2], [0, 2, 5, 3]];
    const g = this._solidGeo(pts, faces);
    this._place(g, cx, by, cz, o);
    return this.add(g, color, o.mat || 'matte');
  }

  /** Box dengan titik PUSAT di (cx, cy, cz). */
  boxC(cx, cy, cz, w, h, d, color, o = {}) {
    return this.box(cx, cy - h / 2, cz, w, h, d, color, o);
  }

  /**
   * Silinder berarah sumbu 'x' | 'y' | 'z', pusat di (cx,cy,cz).
   * r1 = jari-jari di ujung negatif, r2 = di ujung positif (bisa berbeda -> kerucut).
   */
  cylAxis(axis, cx, cy, cz, r1, r2, len, color, o = {}) {
    const g = new THREE.CylinderGeometry(r2, r1, len, o.seg || 14, 1);
    const rot = axis === 'x' ? { rz: -Math.PI / 2 } : axis === 'z' ? { rx: Math.PI / 2 } : {};
    this._place(g, cx, cy, cz, { ...rot, ...(o.ry ? { ry: o.ry } : {}) });
    return this.add(g, color, o.mat || 'metal');
  }

  /** Ellipsoid (kepala bejana, kubah, dsb). */
  ellip(cx, cy, cz, rx, ry, rz, color, o = {}) {
    const g = new THREE.SphereGeometry(1, o.seg || 12, Math.ceil((o.seg || 12) * 0.7));
    this._place(g, cx, cy, cz, { sx: rx, sy: ry, sz: rz });
    return this.add(g, color, o.mat || 'metal');
  }

  /** Box berorientasi dari titik a ke b (panjang), lebar w (horizontal), tebal t. Untuk belt, talang, pelat miring. */
  obox(a, b, w, t, color, o = {}) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _d.length();
    if (len < 1e-4) return this;
    _d.normalize();
    const dir = _d.clone();
    const side = new THREE.Vector3().crossVectors(dir, UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    else side.normalize();
    const nrm = new THREE.Vector3().crossVectors(side, dir).normalize();
    const g = new THREE.BoxGeometry(w, len, t);
    const m = new THREE.Matrix4().makeBasis(side, dir, nrm);
    const lift = o.lift || 0;
    const sd = o.side || 0;
    m.setPosition(
      (a[0] + b[0]) / 2 + nrm.x * lift + side.x * sd,
      (a[1] + b[1]) / 2 + nrm.y * lift + side.y * sd,
      (a[2] + b[2]) / 2 + nrm.z * lift + side.z * sd,
    );
    this._apply(g, m);
    return this.add(g, color, o.mat || 'metal');
  }

  /** Frustum persegi panjang (hopper / corong): alas (wB x dB) di `by`, atas (wT x dT) di by+h. */
  frustum(cx, by, cz, wB, dB, wT, dT, h, color, o = {}) {
    const pts = [
      [-wB / 2, 0, -dB / 2], [wB / 2, 0, -dB / 2], [wB / 2, 0, dB / 2], [-wB / 2, 0, dB / 2],
      [-wT / 2, h, -dT / 2], [wT / 2, h, -dT / 2], [wT / 2, h, dT / 2], [-wT / 2, h, dT / 2],
    ];
    const faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    const g = this._solidGeo(pts, faces);
    this._place(g, cx, by, cz, o);
    return this.add(g, color, o.mat || 'metal');
  }

  /** Rekam belt conveyor agar material bisa dianimasikan di atasnya. */
  flowBelt(a, c, width, lift, normal, kind) {
    this.flows.push({ type: 'belt', a: [...a], c: [...c], width, lift, n: [...normal], kind });
    return this;
  }

  /** Rekam jalur pipa agar fluida bisa dianimasikan di dalamnya. */
  flowPipe(points, r, fluid) {
    this.flows.push({ type: 'pipe', points: points.map((p) => [...p]), r, fluid });
    return this;
  }

  /* ---------- hasil ---------- */

  build(materials) {
    const group = new THREE.Group();
    group.name = this.name;
    for (const [bucket, geos] of Object.entries(this.buckets)) {
      if (!materials[bucket]) throw new Error(`[${this.name}] bucket tidak dikenal: ${bucket}`);
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) throw new Error(`[${this.name}] gagal menggabungkan geometri "${bucket}"`);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, materials[bucket]);
      mesh.name = `${this.name}:${bucket}`;
      mesh.castShadow = SHADOWS[bucket][0];
      mesh.receiveShadow = SHADOWS[bucket][1];
      group.add(mesh);
      this.meshes[bucket] = mesh;
    }
    this.buckets = {};
    group.userData.flows = this.flows;
    return group;
  }
}
