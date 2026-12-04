import { formatNumber } from '../utils/format.js';
import { icon } from './icons.js';
import { STATE_LABEL } from '../data/demoData.js';

/** Shift 1: 07-15, Shift 2: 15-23, Shift 3: 23-07. */
export function currentShift(date = new Date()) {
  const h = date.getHours();
  if (h >= 7 && h < 15) return 'Shift 1 (07:00-15:00)';
  if (h >= 15 && h < 23) return 'Shift 2 (15:00-23:00)';
  return 'Shift 3 (23:00-07:00)';
}

/** Panel informasi operasional: info shift, status stasiun, dan peringatan. */
export class OpsPanel {
  constructor(root, data) {
    this.root = root;
    this.data = data;
    this._timer = 0;
  }

  start() {
    this._render();
    this._timer = setInterval(() => this._updateShift(), 30000);
  }

  _render() {
    const d = this.data;
    const running = d.stations.filter((s) => s.state === 'running').length;

    this.root.innerHTML = `
      <section class="ops__section">
        <h2>Status operasi</h2>
        <dl class="ops__rows">
          <div><dt>Shift aktif</dt><dd data-role="shift">${currentShift()}</dd></div>
          <div><dt>Supervisor</dt><dd>${d.supervisor}</dd></div>
          <div><dt>Throughput TBS</dt><dd>${formatNumber(d.throughput, 1)} ton/jam</dd></div>
          <div><dt>Tekanan boiler</dt><dd>${formatNumber(d.boilerPressure, 1)} bar</dd></div>
          <div><dt>Daya terbangkit</dt><dd>${formatNumber(d.power, 2)} MW</dd></div>
        </dl>
      </section>

      <section class="ops__section">
        <h2>Stasiun proses <span>${running} dari ${d.stations.length} beroperasi</span></h2>
        <ul class="stations">
          ${d.stations.map((s) => `
            <li>
              <span class="dot dot--${s.state}"></span>
              <span class="stations__name">${s.name}</span>
              <span class="stations__state">${STATE_LABEL[s.state]}</span>
            </li>`).join('')}
        </ul>
      </section>

      <section class="ops__section">
        <h2>Peringatan <span>${d.alerts.length} aktif</span></h2>
        <ul class="alerts">
          ${d.alerts.map((a) => `
            <li class="alerts__${a.level}">
              ${icon(a.level === 'warn' ? 'alert' : 'info')}
              <div><p>${a.text}</p><small>${a.time}</small></div>
            </li>`).join('')}
        </ul>
      </section>`;

    this.shiftEl = this.root.querySelector('[data-role="shift"]');
  }

  _updateShift() {
    if (this.shiftEl) this.shiftEl.textContent = currentShift();
  }
}
