import { VIEWS, DEFAULT_VIEW } from '../config.js';

/**
 * Navigasi berbasis hash (#overview, #factory, ...).
 * Mengatur menu aktif, judul halaman, dan mode tata letak konten.
 */
export class Navigation {
  constructor({ navEl, contentEl, titleEl, subtitleEl, placeholder, onChange }) {
    this.navEl = navEl;
    this.contentEl = contentEl;
    this.titleEl = titleEl;
    this.subtitleEl = subtitleEl;
    this.placeholder = placeholder; // { title, text, icon }
    this.onChange = onChange;
    this.items = [...navEl.querySelectorAll('[data-view]')];
    this.current = null;
  }

  init() {
    window.addEventListener('hashchange', () => this._syncFromHash());
    this._syncFromHash();
  }

  _syncFromHash() {
    const id = window.location.hash.slice(1);
    this.show(VIEWS[id] ? id : DEFAULT_VIEW);
  }

  show(id) {
    const view = VIEWS[id];
    if (!view || id === this.current) return;
    this.current = id;

    for (const item of this.items) {
      const active = item.dataset.view === id;
      item.classList.toggle('is-active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }

    this.titleEl.textContent = view.title;
    this.subtitleEl.textContent = view.subtitle;
    document.title = `${view.title} - Palm Oil Mill Digital Twin`;
    this.contentEl.dataset.mode = view.mode;
    this.contentEl.scrollTop = 0;

    if (view.mode === 'placeholder') {
      this.placeholder.title.textContent = view.title;
      this.placeholder.text.textContent = `${view.subtitle}. Modul ini dikerjakan pada tahap berikutnya; navigasi dan tata letaknya sudah siap.`;
      this.placeholder.icon.innerHTML = `<use href="assets/icons/icons.svg#i-${view.icon}"/>`;
      this.placeholder.root.hidden = false;
    } else {
      this.placeholder.root.hidden = true;
    }

    this.onChange?.(id, view);
  }
}
