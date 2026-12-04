/**
 * Panel detail mesin (di kanan viewport) + tooltip hover.
 * Semua angka berasal dari MachineSimulation (data SIMULASI, bukan sensor nyata).
 */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TONE_CLASS = { run: 'pill--run', stop: 'pill--stop', idle: 'pill--idle' };

export class MachinePanel {
  constructor({ root, scene }) {
    this.root = root;
    this.scene = scene;
    this.id = null;
    this._timer = 0;
    this.root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act || !this.id) return;
      if (act === 'focus') this.scene.focusMachine(this.id);
      if (act === 'close') this.scene.clearSelection();
      if (act === 'toggle') {
        const sim = this.scene.sim;
        sim.setRunning(this.id, !sim.isRunning(this.id));
        this.refresh();
      }
    });
    this.show(null);
  }

  show(id) {
    this.id = id;
    clearInterval(this._timer);
    if (!id) {
      this.root.innerHTML = `
        <div class="mp-empty">
          <h2>Detail mesin</h2>
          <p>Klik mesin pada model 3D untuk melihat nama, ID, status, dan informasinya. Arahkan kursor untuk tooltip.</p>
          <p class="mp-note">Data pada panel ini adalah simulasi.</p>
        </div>`;
      return;
    }
    this._renderStatic();
    this.refresh();
    this._timer = setInterval(() => { if (!document.hidden) this.refresh(); }, 250);
    if (window.innerWidth <= 1180) this.root.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  _renderStatic() {
    const d = this.scene.sim.describe(this.id);
    if (!d) return;
    this.root.innerHTML = `
      <header class="mp-head">
        <span class="mp-station">${esc(d.station)}</span>
        <button class="mp-close" type="button" data-act="close" aria-label="Tutup panel">&times;</button>
      </header>
      <h2 class="mp-id">${esc(d.id)}</h2>
      <p class="mp-name">${esc(d.name)}</p>
      <div class="mp-status"><span class="pill" data-f="pill"></span><small data-f="detail"></small></div>
      <dl class="mp-metrics" data-f="metrics"></dl>
      <div class="mp-actions">
        <button class="mp-btn" type="button" data-act="focus">Fokus kamera</button>
        <button class="mp-btn mp-btn--ghost" type="button" data-act="toggle" data-f="toggle"></button>
      </div>
      <h3>Informasi mesin</h3>
      <p class="mp-desc">${esc(d.desc)}</p>
      <ul class="mp-specs">${d.specs.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
      <p class="mp-note">Data simulasi &middot; bukan data sensor nyata</p>`;
    this.refs = {
      pill: this.root.querySelector('[data-f="pill"]'),
      detail: this.root.querySelector('[data-f="detail"]'),
      metrics: this.root.querySelector('[data-f="metrics"]'),
      toggle: this.root.querySelector('[data-f="toggle"]'),
    };
  }

  refresh() {
    if (!this.id || !this.refs) return;
    const d = this.scene.sim.describe(this.id);
    if (!d) return;
    const { pill, detail, metrics, toggle } = this.refs;
    pill.textContent = d.status.text;
    pill.className = `pill ${TONE_CLASS[d.status.tone] || 'pill--idle'}`;
    detail.textContent = d.status.detail;
    metrics.innerHTML = d.metrics.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    toggle.hidden = !d.canToggle;
    toggle.textContent = this.scene.sim.isRunning(this.id) ? 'Hentikan mesin' : 'Jalankan mesin';
  }
}

/** Tooltip yang mengikuti kursor di atas viewport. */
export class MachineTooltip {
  constructor({ el, viewport, scene }) {
    this.el = el;
    this.viewport = viewport;
    this.scene = scene;
    this.id = null;
  }

  show(id, clientX, clientY) {
    if (!id) {
      this.el.hidden = true;
      this.id = null;
      return;
    }
    if (id !== this.id) {
      const g = this.scene.machines.get(id);
      const st = this.scene.sim.statusOf(id);
      this.el.innerHTML = `<strong>${esc(id)}</strong><span>${esc(g.userData.name)}</span><em class="${TONE_CLASS[st.tone]}">${esc(st.text)}${st.detail ? ' &middot; ' + esc(st.detail) : ''}</em>`;
      this.id = id;
    }
    this.el.hidden = false;
    const r = this.viewport.getBoundingClientRect();
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    let x = clientX - r.left + 14;
    let y = clientY - r.top + 18;
    if (x + w > r.width - 6) x = clientX - r.left - w - 12;
    if (y + h > r.height - 6) y = clientY - r.top - h - 12;
    this.el.style.transform = `translate(${Math.max(4, x)}px, ${Math.max(4, y)}px)`;
  }
}
