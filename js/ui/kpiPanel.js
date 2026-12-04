import { formatNumber, clamp } from '../utils/format.js';
import { icon } from './icons.js';

/** Kartu KPI produksi. Dibuat sekali, lalu hanya nilainya yang diperbarui. */
export class KpiPanel {
  constructor(root, definitions) {
    this.root = root;
    this.definitions = definitions;
    this.refs = new Map();
    this._render();
  }

  _render() {
    this.root.innerHTML = this.definitions.map((d) => `
      <article class="kpi" data-kpi="${d.id}">
        <header class="kpi__head">
          <span class="kpi__label">${d.label}</span>
          <span class="kpi__icon">${icon(d.icon)}</span>
        </header>
        <p class="kpi__value"><span data-role="value">--</span><span class="kpi__unit">${d.unit}</span></p>
        <div class="kpi__bar" role="progressbar" aria-label="Capaian ${d.label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-role="bar"></span></div>
        <p class="kpi__foot"><span>Target ${formatNumber(d.target, d.unit === 'ton' ? 0 : 1)} ${d.unit}</span><b data-role="pct">0%</b></p>
      </article>`).join('');

    for (const d of this.definitions) {
      const card = this.root.querySelector(`[data-kpi="${d.id}"]`);
      this.refs.set(d.id, {
        value: card.querySelector('[data-role="value"]'),
        bar: card.querySelector('[data-role="bar"]'),
        barWrap: card.querySelector('.kpi__bar'),
        pct: card.querySelector('[data-role="pct"]'),
      });
    }
  }

  update(values) {
    for (const d of this.definitions) {
      const v = values[d.key];
      const ref = this.refs.get(d.id);
      if (v === undefined || !ref) continue;
      const pct = clamp((v / d.target) * 100, 0, 100);
      ref.value.textContent = formatNumber(v, d.digits);
      ref.bar.style.width = `${pct.toFixed(1)}%`;
      ref.barWrap.setAttribute('aria-valuenow', Math.round(pct));
      ref.pct.textContent = `${formatNumber(pct, 0)}% dari target`;
    }
  }
}
