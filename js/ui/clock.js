import { pad2 } from '../utils/format.js';

/** Jam digital + tanggal, diperbarui tepat pada pergantian detik. */
export class Clock {
  constructor({ timeEl, dateEl, zoneEl }) {
    this.timeEl = timeEl;
    this.dateEl = dateEl;
    this.zoneEl = zoneEl;
    this.dateFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    this.zoneFmt = new Intl.DateTimeFormat('id-ID', { timeZoneName: 'short' });
    this._timer = 0;
  }

  start() {
    this._render();
    this._schedule();
  }

  stop() {
    clearTimeout(this._timer);
  }

  _schedule() {
    const delay = 1000 - (Date.now() % 1000) + 5;
    this._timer = setTimeout(() => {
      this._render();
      this._schedule();
    }, delay);
  }

  _render() {
    const now = new Date();
    this.timeEl.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
    this.dateEl.textContent = this.dateFmt.format(now);
    if (this.zoneEl && !this.zoneEl.textContent) {
      const zone = this.zoneFmt.formatToParts(now).find((p) => p.type === 'timeZoneName');
      this.zoneEl.textContent = zone ? zone.value : '';
    }
  }
}
