import * as THREE from 'three';

/**
 * Interaksi objek 3D dengan Raycaster: hover (tooltip), klik (pilih mesin), highlight.
 * Strategi performa:
 *  1. Uji sinar terhadap bounding box tiap mesin dulu (murah),
 *  2. baru uji segitiga pada mesin kandidat saja,
 *  3. uji oklusi terhadap bangunan (atap/dinding yang terlihat) agar mesin di dalam tidak terpilih "tembus".
 * Hover di-throttle (~14 Hz) dan dilewati saat kamera sedang digeser/dianimasikan.
 */
const OCCLUDER_SKIP = new Set(['infrastructure', 'perimeter', 'nature', 'effluent-ponds', 'interconnect-pipes', 'truck-parking']);
const HOVER_INTERVAL = 70;     // ms
const CLICK_MAX_MOVE = 6;      // px
const CLICK_MAX_TIME = 450;    // ms

export class MachinePicker {
  /**
   * @param {{scene, camera, canvas, registry, factoryGroup, isBusy?:Function,
   *          onHover?:Function, onSelect?:Function, onFocus?:Function}} o
   */
  constructor(o) {
    this.scene = o.scene;
    this.camera = o.camera;
    this.canvas = o.canvas;
    this.registry = o.registry;
    this.isBusy = o.isBusy || (() => false);
    this.onHover = o.onHover || (() => {});
    this.onSelect = o.onSelect || (() => {});
    this.onFocus = o.onFocus || (() => {});

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this._box = new THREE.Box3();
    this._hit = new THREE.Vector3();

    // mesh per mesin (untuk uji segitiga & highlight)
    this.meshes = new Map();
    for (const [id, g] of this.registry.machines) {
      const list = [];
      g.traverse((m) => { if (m.isMesh) list.push(m); });
      this.meshes.set(id, list);
    }
    // oklusi: mesh zona bangunan (selain mesin & vegetasi/jalan/pagar)
    this.occluders = [];
    for (const zone of o.factoryGroup.children) {
      if (zone === this.registry.group || OCCLUDER_SKIP.has(zone.name)) continue;
      // kaca / jaring / air tembus pandang tidak dianggap penghalang
      zone.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.material.transparent) this.occluders.push(m); });
    }

    this.hovered = null;
    this.selected = null;
    this._hlCache = new Map();
    this._pulseMats = [];
    this._outline = null;
    this._lastHover = 0;
    this._down = null;
    this.enabled = true;

    this._bind();
  }

  /* ---------- event ---------- */
  _bind() {
    const c = this.canvas;
    this._onMove = (e) => {
      if (!this.enabled || this._down?.pressed) return;
      const now = performance.now();
      if (now - this._lastHover < HOVER_INTERVAL) return;
      this._lastHover = now;
      if (this.isBusy()) return this._setHover(null, e.clientX, e.clientY);
      const hit = this.pick(e.clientX, e.clientY);
      this._setHover(hit ? hit.id : null, e.clientX, e.clientY);
    };
    this._onDown = (e) => {
      this._down = { x: e.clientX, y: e.clientY, t: performance.now(), pressed: true, button: e.button };
      this._setHover(null, e.clientX, e.clientY);
    };
    this._onUp = (e) => {
      const d = this._down;
      this._down = null;
      if (!d || !this.enabled || d.button !== 0) return;
      const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (moved > CLICK_MAX_MOVE || performance.now() - d.t > CLICK_MAX_TIME) return;
      const hit = this.pick(e.clientX, e.clientY);
      if (hit) this.select(hit.id, { focus: true });
      else this.clear();
    };
    this._onLeave = () => this._setHover(null, 0, 0);
    c.addEventListener('pointermove', this._onMove);
    c.addEventListener('pointerdown', this._onDown);
    c.addEventListener('pointerup', this._onUp);
    c.addEventListener('pointerleave', this._onLeave);
  }

  dispose() {
    const c = this.canvas;
    c.removeEventListener('pointermove', this._onMove);
    c.removeEventListener('pointerdown', this._onDown);
    c.removeEventListener('pointerup', this._onUp);
    c.removeEventListener('pointerleave', this._onLeave);
    this.clear();
    this._setHover(null, 0, 0);
  }

  /* ---------- picking ---------- */
  /** Mengembalikan { id, distance } mesin terdekat di bawah kursor, atau null. */
  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const ray = this.raycaster.ray;

    const cands = [];
    for (const [id, g] of this.registry.machines) {
      if (!g.visible) continue;
      this._box.setFromObject(g);
      if (this._box.isEmpty()) continue;
      if (ray.intersectBox(this._box, this._hit)) cands.push({ id, d: this._hit.distanceTo(ray.origin) });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.d - b.d);

    let best = null;
    for (const c of cands) {
      if (best && c.d > best.distance) break;
      const list = this.meshes.get(c.id).filter((m) => m.visible);
      const hits = this.raycaster.intersectObjects(list, false);
      if (hits.length && (!best || hits[0].distance < best.distance)) best = { id: c.id, distance: hits[0].distance };
    }
    if (!best) return null;

    // oklusi oleh bangunan yang terlihat
    const occ = this.occluders.filter((m) => m.visible);
    const blockers = this.raycaster.intersectObjects(occ, false);
    if (blockers.length && blockers[0].distance < best.distance - 0.15) return null;
    return best;
  }

  /* ---------- highlight ---------- */
  _highlightMaterial(orig, mode) {
    const key = `${orig.uuid}:${mode}`;
    let m = this._hlCache.get(key);
    if (!m) {
      m = orig.clone();
      m.emissive = new THREE.Color(mode === 'select' ? 0x34d399 : 0x1f8a67);
      m.emissiveIntensity = mode === 'select' ? 0.7 : 0.5;
      this._hlCache.set(key, m);
    }
    return m;
  }

  _applyHighlight(id, mode) {
    const list = this.meshes.get(id) || [];
    for (const mesh of list) {
      if (!mesh.userData._origMat) mesh.userData._origMat = mesh.material;
      const orig = mesh.userData._origMat;
      if (!orig.isMeshStandardMaterial) continue;
      mesh.material = this._highlightMaterial(orig, mode);
    }
  }

  _clearHighlight(id) {
    for (const mesh of this.meshes.get(id) || []) {
      if (mesh.userData._origMat) mesh.material = mesh.userData._origMat;
    }
  }

  _setHover(id, x, y) {
    if (id !== this.hovered) {
      if (this.hovered && this.hovered !== this.selected) this._clearHighlight(this.hovered);
      this.hovered = id;
      if (id && id !== this.selected) this._applyHighlight(id, 'hover');
      this.canvas.style.cursor = id ? 'pointer' : '';
    }
    this.onHover(id, x, y);
  }

  /* ---------- seleksi ---------- */
  select(id, { focus = true } = {}) {
    if (!this.registry.get(id)) return false;
    if (this.selected && this.selected !== id) this._clearHighlight(this.selected);
    this.selected = id;
    this._applyHighlight(id, 'select');
    this._pulseMats = [...this._hlCache.entries()].filter(([k]) => k.endsWith(':select')).map(([, m]) => m);
    this._makeOutline(id);
    this.onSelect(id);
    if (focus) this.onFocus(id);
    return true;
  }

  clear() {
    if (this.selected) this._clearHighlight(this.selected);
    this.selected = null;
    if (this._outline) {
      this.scene.remove(this._outline);
      this._outline.geometry.dispose();
      this._outline.material.dispose();
      this._outline = null;
    }
    this.onSelect(null);
  }

  _makeOutline(id) {
    if (this._outline) {
      this.scene.remove(this._outline);
      this._outline.geometry.dispose();
      this._outline.material.dispose();
    }
    const box = new THREE.Box3().setFromObject(this.registry.get(id));
    this._outline = new THREE.Box3Helper(box, 0x34d399);
    this._outline.material.depthTest = false;
    this._outline.material.transparent = true;
    this._outline.renderOrder = 10;
    this._outline.name = 'selection-outline';
    this.scene.add(this._outline);
  }

  /** Dipanggil tiap frame: denyut highlight & ikuti mesin yang bergerak. */
  update(timeSec) {
    if (!this.selected) return;
    const k = 0.62 + 0.22 * Math.sin(timeSec * 4);
    for (const m of this._pulseMats) m.emissiveIntensity = k;
    if (this._outline) {
      const g = this.registry.get(this.selected);
      if (g.userData.dynamic) this._outline.box.setFromObject(g);
    }
  }
}
