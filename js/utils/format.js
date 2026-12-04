const locale = 'id-ID';

/** Format angka dengan pemisah ribuan lokal (1.248,6). */
export function formatNumber(value, digits = 0) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export const pad2 = (n) => String(n).padStart(2, '0');
