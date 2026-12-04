import { ModelBuilder } from '../ModelBuilder.js';
import { COLOR } from '../palette.js';
import { ROADS, PAVEMENTS, LAWNS, DRAINS, LEVEL } from '../layout.js';

/** Rumput, perkerasan, jalan beton + sambungan + marka, dan saluran drainase. */
export function buildInfrastructure({ materials }) {
  const b = new ModelBuilder('infrastructure');

  for (const r of LAWNS) b.box(r.cx, 0, r.cz, r.w, LEVEL.lawn, r.d, COLOR.grass);
  for (const r of PAVEMENTS) b.box(r.cx, 0, r.cz, r.w, LEVEL.paving, r.d, COLOR.concrete);

  for (const r of ROADS) {
    b.box(r.cx, 0, r.cz, r.w, LEVEL.road, r.d, COLOR.road);

    const alongX = r.axis === 'x';
    const a0 = alongX ? r.x0 : r.z0;
    const a1 = alongX ? r.x1 : r.z1;

    // sambungan pelat beton tiap 6 m
    for (let p = a0 + 6; p < a1 - 1; p += 6) {
      if (alongX) b.box(p, 0.14, r.cz, 0.12, 0.04, r.d, COLOR.roadJoint);
      else b.box(r.cx, 0.14, p, r.w, 0.04, 0.12, COLOR.roadJoint);
    }

    // marka jalan
    const lineColor = r.kind === 'main' ? COLOR.markYellow : COLOR.markWhite;
    const half = (alongX ? r.d : r.w) / 2;
    for (const [s0, s1] of r.segs) {
      for (let p = s0; p + 3 <= s1; p += 6) {
        if (alongX) b.box(p + 1.5, 0.14, r.cz, 3, 0.06, 0.25, lineColor);
        else b.box(r.cx, 0.14, p + 1.5, 0.25, 0.06, 3, lineColor);
      }
      if (r.kind === 'main') {
        const len = s1 - s0;
        const mid = (s0 + s1) / 2;
        for (const side of [-1, 1]) {
          const off = side * (half - 0.6);
          if (alongX) b.box(mid, 0.14, r.cz + off, len, 0.06, 0.2, COLOR.markWhite);
          else b.box(r.cx + off, 0.14, mid, 0.2, 0.06, len, COLOR.markWhite);
        }
      }
    }
  }

  // saluran drainase terbuka dengan tutup grating gelap
  for (const r of DRAINS) {
    b.box(r.cx, 0, r.cz, r.w, 0.25, r.d, COLOR.concreteLight);
    if (r.axis === 'z') b.box(r.cx, 0.25, r.cz, r.w - 0.3, 0.02, r.d - 0.2, COLOR.voidDark);
    else b.box(r.cx, 0.25, r.cz, r.w - 0.2, 0.02, r.d - 0.3, COLOR.voidDark);
  }

  return b.build(materials);
}
