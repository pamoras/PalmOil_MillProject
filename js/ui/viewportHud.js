/** Menghubungkan tombol & HUD di atas viewport dengan SceneManager. */
export class ViewportHud {
  constructor({ root, scene }) {
    this.root = root;
    this.scene = scene;
    this.fields = {
      fps: root.querySelector('[data-hud="fps"]'),
      azimuth: root.querySelector('[data-hud="azimuth"]'),
      elevation: root.querySelector('[data-hud="elevation"]'),
      distance: root.querySelector('[data-hud="distance"]'),
    };
    this.btn = (name) => root.querySelector(`[data-action="${name}"]`);
    this._bind();
    this._buildMachineSelect();
    this.sync(scene.state);
  }

  _bind() {
    const { scene, btn } = this;

    // Preset kamera
    btn('view-iso').addEventListener('click', () => scene.setView('iso'));
    btn('view-top').addEventListener('click', () => scene.setView('top'));
    btn('view-front').addEventListener('click', () => scene.setView('front'));
    btn('reset').addEventListener('click', () => scene.resetView());

    // Toggle tampilan
    btn('labels').addEventListener('click', () => scene.toggleLabels());
    btn('roof').addEventListener('click', () => scene.toggleRoofs());
    btn('grid').addEventListener('click', () => scene.toggleGrid());
    btn('rotate').addEventListener('click', () => scene.toggleAutoRotate());
    btn('machine-ids').addEventListener('click', () => scene.toggleMachineIds());
    btn('zoom-in').addEventListener('click', () => scene.zoomBy(0.72));
    btn('zoom-out').addEventListener('click', () => scene.zoomBy(1.4));
    btn('focus-selected').addEventListener('click', () => {
      if (!scene.focusSelected()) {
        // belum ada mesin terpilih: tarik perhatian ke dropdown
        const sel = this.select;
        if (sel) { sel.classList.remove('is-hint'); void sel.offsetWidth; sel.classList.add('is-hint'); sel.focus(); }
      }
    });
    const speed = this.root.querySelector('[data-action="speed"]');
    speed?.addEventListener('change', () => scene.setSpeed(parseFloat(speed.value)));
    btn('anim').addEventListener('click', () => scene.toggleAnimation());

    const full = btn('fullscreen');
    if (!document.fullscreenEnabled) {
      full.hidden = true;
    } else {
      full.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else this.root.requestFullscreen();
      });
      document.addEventListener('fullscreenchange', () => {
        full.setAttribute('aria-pressed', String(document.fullscreenElement === this.root));
      });
    }
  }

  /** Dropdown fokus-mesin: dikelompokkan per stasiun. */
  _buildMachineSelect() {
    const sel = this.root.querySelector('[data-action="focus"]');
    if (!sel) return;
    const groups = new Map();
    for (const m of this.scene.machines.list()) {
      if (!groups.has(m.station)) groups.set(m.station, []);
      groups.get(m.station).push(m);
    }
    for (const [station, items] of groups) {
      const og = document.createElement('optgroup');
      og.label = station;
      for (const m of items) {
        const o = document.createElement('option');
        o.value = m.id;
        o.textContent = `${m.id} - ${m.name}`;
        og.appendChild(o);
      }
      sel.appendChild(og);
    }
    sel.addEventListener('change', () => {
      if (sel.value) this.scene.selectMachine(sel.value, { focus: true });
    });
    this.select = sel;
  }

  /** Sinkronkan status tombol dengan state scene. */
  sync(state) {
    const set = (name, on) => this.btn(name)?.setAttribute('aria-pressed', String(!!on));
    set('view-iso', state.view === 'iso');
    set('view-top', state.view === 'top');
    set('view-front', state.view === 'front');
    set('labels', state.labels);
    set('roof', state.roofs);
    set('grid', state.grid);
    set('rotate', state.rotate);
    set('machine-ids', state.machineIds);
    set('anim', state.anim);
    // ikon & judul tombol animasi: pause saat berjalan, play saat dijeda
    const animBtn = this.btn('anim');
    animBtn.querySelector('use')?.setAttribute('href', `assets/icons/icons.svg#i-${state.anim ? 'pause' : 'play'}`);
    animBtn.title = state.anim ? 'Jeda animasi' : 'Jalankan animasi';
    if (this.select) this.select.value = state.selected || '';
  }

  update(info) {
    this.fields.fps.textContent = Math.round(info.fps);
    this.fields.azimuth.textContent = `${Math.round(info.azimuth)}°`;
    this.fields.elevation.textContent = `${Math.round(info.elevation)}°`;
    this.fields.distance.textContent = `${Math.round(info.distance)} m`;
  }
}
