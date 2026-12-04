import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/**
 * Label DOM yang mengikuti posisi 3D. Dibagi per grup ('zones', 'machines')
 * sehingga tiap grup bisa ditampilkan/disembunyikan sendiri.
 */
export class LabelLayer {
  constructor(container) {
    this.renderer = new CSS2DRenderer();
    this.el = this.renderer.domElement;
    this.el.classList.add('label-layer');
    container.appendChild(this.el);
    this.groups = new Map(); // nama -> { objects, visible }
  }

  populate(scene, items, group = 'zones', { visible = true } = {}) {
    const entry = { objects: [], visible };
    for (const item of items) {
      const el = document.createElement('div');
      el.className = `zone-label zone-label--${item.kind || 'area'}`;
      const pill = document.createElement('span');
      pill.className = 'zone-label__pill';
      pill.textContent = item.text;
      el.appendChild(pill);

      const obj = new CSS2DObject(el);
      obj.position.set(item.x, item.y, item.z);
      obj.center.set(0.5, 1); // dasar elemen (ujung garis penunjuk) tepat di titik anchor
      obj.name = `label:${group}:${item.id}`;
      obj.visible = visible;
      scene.add(obj);
      entry.objects.push(obj);
    }
    this.groups.set(group, entry);
    this._syncDisplay();
  }

  setGroupVisible(group, v) {
    const entry = this.groups.get(group);
    if (!entry) return;
    entry.visible = v;
    entry.objects.forEach((o) => { o.visible = v; });
    this._syncDisplay();
  }

  isGroupVisible(group) {
    return this.groups.get(group)?.visible ?? false;
  }

  get anyVisible() {
    return [...this.groups.values()].some((g) => g.visible);
  }

  _syncDisplay() {
    this.el.style.display = this.anyVisible ? '' : 'none';
  }

  setSize(w, h) {
    this.renderer.setSize(w, h);
  }

  render(scene, camera) {
    if (this.anyVisible) this.renderer.render(scene, camera);
  }

  dispose() {
    for (const g of this.groups.values()) g.objects.forEach((o) => o.removeFromParent());
    this.groups.clear();
    this.el.remove();
  }
}
