const SPRITE = 'assets/icons/icons.svg';

/** Mengembalikan markup SVG yang memakai sprite ikon. */
export function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="${SPRITE}#i-${name}"/></svg>`;
}
