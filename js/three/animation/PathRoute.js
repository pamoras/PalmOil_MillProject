/**
 * Utilitas lintasan 2D (bidang x-z) dengan tikungan membulat, serta fungsi tinggi permukaan jalan.
 */
const lerp = (a, b, t) => a + (b - a) * t;

export class Path2D {
  /** @param {number[][]} points [[x,z],...]  @param {number} radius radius fillet tikungan (m) */
  constructor(points, radius = 5) {
    const pts = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const v1 = [p0[0] - p1[0], p0[1] - p1[1]];
      const v2 = [p2[0] - p1[0], p2[1] - p1[1]];
      const l1 = Math.hypot(v1[0], v1[1]);
      const l2 = Math.hypot(v2[0], v2[1]);
      const r = Math.min(radius, l1 * 0.45, l2 * 0.45);
      const a = [p1[0] + (v1[0] / l1) * r, p1[1] + (v1[1] / l1) * r];
      const b = [p1[0] + (v2[0] / l2) * r, p1[1] + (v2[1] / l2) * r];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const u = 1 - t;
        pts.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
      }
    }
    pts.push(points[points.length - 1]);
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) {
      this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    this.length = this.cum[this.cum.length - 1];
  }

  /** Posisi & arah (unit) pada jarak s dari awal. */
  sample(s) {
    const d = Math.min(Math.max(s, 0), this.length);
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= d) lo = mid; else hi = mid;
    }
    const a = this.pts[lo];
    const b = this.pts[hi];
    const seg = this.cum[hi] - this.cum[lo] || 1;
    const t = (d - this.cum[lo]) / seg;
    const dx = (b[0] - a[0]) / seg;
    const dz = (b[1] - a[1]) / seg;
    return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), dx, dz };
  }

  /** Jarak dari awal ke titik terdekat yang memiliki z = zTarget (untuk segmen yang memotong z tsb). */
  distanceAtZ(zTarget) {
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1];
      const b = this.pts[i];
      if ((a[1] - zTarget) * (b[1] - zTarget) <= 0 && a[1] !== b[1]) {
        const t = (zTarget - a[1]) / (b[1] - a[1]);
        return lerp(this.cum[i - 1], this.cum[i], t);
      }
    }
    return 0;
  }
}

/**
 * Tinggi permukaan yang dilalui kendaraan di (x,z):
 * jalan 0.15, platform timbang 0.29 (+pelat tanjakan), tanjakan loading ramp ke dek 3.66.
 */
export function roadY(x, z) {
  if (x > -63.9 && x < -60.1) {
    if (z >= 36.4 && z <= 51.6) return 0.29;
    if (z > 51.6 && z < 53.2) return lerp(0.15, 0.29, (53.2 - z) / 1.6);
    if (z < 36.4 && z > 34.8) return lerp(0.15, 0.29, (z - 34.8) / 1.6);
  }
  if (x > -52 && x < -40) {
    if (z <= 11) return 3.66;
    if (z < 27) return lerp(3.66, 0.15, (z - 11) / 16);
  }
  return 0.15;
}
