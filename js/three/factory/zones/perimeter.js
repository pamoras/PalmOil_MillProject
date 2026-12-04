import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { SITE, ROADS, BLOCKERS } from '../layout.js';
import { addLamp } from '../parts.js';

/** Pagar pabrik, gerbang + portal masuk, dan lampu penerangan jalan. */
export function buildPerimeter({ materials }) {
  const b = new ModelBuilder('perimeter');
  const fx = SITE.fenceX;
  const fz = SITE.fenceZ;
  const gx0 = SITE.gateX - SITE.gateW / 2;
  const gx1 = SITE.gateX + SITE.gateW / 2;

  // segmen pagar: [x1, z1, x2, z2]
  const segs = [
    [-fx, -fz, fx, -fz],
    [-fx, fz, gx0, fz],
    [gx1, fz, fx, fz],
    [-fx, -fz, -fx, fz],
    [fx, -fz, fx, fz],
  ];
  for (const [x1, z1, x2, z2] of segs) {
    const alongX = z1 === z2;
    const len = alongX ? x2 - x1 : z2 - z1;
    const n = Math.ceil(len / 4);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    for (let i = 0; i <= n; i++) {
      const p = i / n;
      b.box(x1 + (x2 - x1) * p, 0, z1 + (z2 - z1) * p, 0.18, 2.6, 0.18, COLOR.fence, { mat: 'metal' });
    }
    if (alongX) {
      b.box(mx, 0.3, mz, len, 2.0, 0.04, COLOR.fenceMesh, { mat: 'mesh' });
      b.box(mx, 2.45, mz, len, 0.1, 0.1, COLOR.fence, { mat: 'metal' });
      b.box(mx, 0.25, mz, len, 0.1, 0.1, COLOR.fence, { mat: 'metal' });
    } else {
      b.box(mx, 0.3, mz, 0.04, 2.0, len, COLOR.fenceMesh, { mat: 'mesh' });
      b.box(mx, 2.45, mz, 0.1, 0.1, len, COLOR.fence, { mat: 'metal' });
      b.box(mx, 0.25, mz, 0.1, 0.1, len, COLOR.fence, { mat: 'metal' });
    }
  }

  // portal masuk dengan papan nama
  for (const x of [gx0 + 0.4, gx1 - 0.4]) b.box(x, 0, fz, 0.6, 5.6, 0.6, COLOR.steelGreen, { mat: 'metal' });
  b.box(SITE.gateX, 5.0, fz, SITE.gateW, 0.6, 0.6, COLOR.steelGreen, { mat: 'metal' });
  b.box(SITE.gateX, 5.6, fz + 0.05, 7.5, 1.4, 0.15, 0x0f3d2f);
  b.box(SITE.gateX, 5.6, fz + 0.14, 7.5, 0.12, 0.05, 0x34d399, { mat: 'glow' });

  // pintu gerbang geser (terbuka, bergeser ke barat)
  b.box(-72, 0.3, fz + 0.4, 8, 2.0, 0.05, COLOR.fenceMesh, { mat: 'mesh' });
  b.box(-72, 0.25, fz + 0.4, 8, 0.12, 0.12, COLOR.steel, { mat: 'metal' });
  b.box(-72, 2.3, fz + 0.4, 8, 0.12, 0.12, COLOR.steel, { mat: 'metal' });

  // lampu penerangan: sepanjang tepi jalan, di luar bangunan & jalan lain
  const inside = (x, z, r, m) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
  for (const road of ROADS) {
    if (road.id === 'rampApron' || road.id === 'access') continue;
    const alongX = road.axis === 'x';
    const a0 = (alongX ? road.x0 : road.z0) + 6;
    const a1 = (alongX ? road.x1 : road.z1) - 4;
    const half = (alongX ? road.d : road.w) / 2;
    for (let p = a0; p <= a1; p += 18) {
      for (const side of [-1, 1]) {
        const off = side * (half + 1.8);
        const x = alongX ? p : road.cx + off;
        const z = alongX ? road.cz + off : p;
        if (Math.abs(x) > fx - 2 || Math.abs(z) > fz - 2) continue;
        if (BLOCKERS.some((r) => inside(x, z, r, 1.5))) continue;
        if (ROADS.some((r) => r !== road && inside(x, z, r, 0.6))) continue;
        addLamp(b, x, z, alongX ? x : road.cx, alongX ? road.cz : z);
      }
    }
  }
  return b.build(materials);
}
