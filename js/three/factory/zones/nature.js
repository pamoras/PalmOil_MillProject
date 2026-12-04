import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLOR } from '../palette.js';
import { LAWNS, SITE } from '../layout.js';

const FRONDS = 12;

/** Geometri 1 pelepah sawit: dua segmen (naik lalu melengkung turun). */
function createFrondGeometry() {
  const a = new THREE.BoxGeometry(3.0, 0.06, 0.55);
  a.translate(1.5, 0, 0);
  a.rotateZ(0.28);
  const b = new THREE.BoxGeometry(2.7, 0.05, 0.42);
  b.translate(1.35, 0, 0);
  b.rotateZ(-0.6);
  b.translate(3.0 * Math.cos(0.28), 3.0 * Math.sin(0.28), 0);
  const merged = mergeGeometries([a, b], false);
  a.dispose();
  b.dispose();
  return merged;
}

/** Titik-titik sepanjang [a,b] dengan jarak s, disisakan margin 2 m di tepi. */
function span(a, b, s) {
  const len = b - a;
  if (len < 4 + s * 0.5) return [(a + b) / 2];
  const n = Math.max(1, Math.floor((len - 4) / s) + 1);
  const step = n > 1 ? (len - 4) / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => a + 2 + i * step);
}

/**
 * Pohon sawit, semak, dan tumpukan TBS. Semua memakai InstancedMesh
 * (ratusan objek tetapi hanya beberapa draw call).
 */
export function buildNature({ rng }) {
  const group = new THREE.Group();
  group.name = 'nature';

  /* ---------- posisi pohon sawit ---------- */
  const palms = [];
  const addPalm = (x, z) => palms.push({ x, z, h: 7.5 + rng() * 3.2, s: 0.9 + rng() * 0.3 });

  for (const l of LAWNS) {
    if (!l.trees) continue;
    const z0 = l.tz ? l.tz[0] : l.z0;
    const z1 = l.tz ? l.tz[1] : l.z1;
    for (const x of span(l.x0, l.x1, l.trees)) {
      for (const z of span(z0, z1, l.trees)) addPalm(x + (rng() - 0.5) * 1.2, z + (rng() - 0.5) * 1.2);
    }
  }

  // kebun di luar pagar (dengan koridor jalan akses di selatan)
  const mx = SITE.fenceX + 8;
  const mz = SITE.fenceZ + 7;
  for (let zi = 0, z = -112; z <= 112; zi++, z += 8) {
    const off = (zi % 2) * 4.5;
    for (let x = -120 + off; x <= 120; x += 9) {
      if (Math.abs(x) < mx && Math.abs(z) < mz) continue;
      if (z > 60 && Math.abs(x) < 100) continue; // sisi selatan dibiarkan terbuka (gerbang & tampilan depan)
      addPalm(x + (rng() - 0.5) * 1.6, z + (rng() - 0.5) * 1.6);
    }
  }

  /* ---------- batang & pelepah (instanced) ---------- */
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.4, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const trunks = new THREE.InstancedMesh(
    trunkGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), palms.length,
  );
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const fronds = new THREE.InstancedMesh(createFrondGeometry(), leafMat, palms.length * FRONDS);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  const trunkBase = new THREE.Color(COLOR.palmTrunk);
  const leafBase = new THREE.Color(COLOR.palmLeaf);

  let fi = 0;
  palms.forEach((p, i) => {
    pos.set(p.x, 0, p.z);
    q.identity();
    sc.set(p.s, p.h, p.s);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(i, m);
    trunks.setColorAt(i, col.copy(trunkBase).multiplyScalar(0.85 + rng() * 0.3));

    const spin = rng() * Math.PI * 2;
    for (let j = 0; j < FRONDS; j++) {
      const yaw = spin + (j / FRONDS) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const pitch = (rng() - 0.55) * 0.35;
      e.set(0, yaw, pitch, 'YXZ');
      q.setFromEuler(e);
      pos.set(p.x, p.h, p.z);
      const s = p.s * (0.85 + rng() * 0.3);
      sc.set(s, s, s);
      m.compose(pos, q, sc);
      fronds.setMatrixAt(fi, m);
      fronds.setColorAt(fi, col.copy(leafBase).multiplyScalar(0.8 + rng() * 0.4));
      fi++;
    }
  });
  for (const mesh of [trunks, fronds]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
  }
  trunks.name = 'palm-trunks';
  fronds.name = 'palm-fronds';

  /* ---------- semak ---------- */
  const bushSpots = [];
  for (const l of LAWNS) {
    const n = Math.floor((l.w * l.d) / 200);
    for (let i = 0; i < n; i++) {
      bushSpots.push([l.x0 + 1.2 + rng() * (l.w - 2.4), l.z0 + 1.2 + rng() * (l.d - 2.4)]);
    }
  }
  for (let x = -52; x <= -36; x += 3.2) bushSpots.push([x, 50.6]); // depan kantor (sisi selatan)

  const bushes = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }),
    bushSpots.length,
  );
  const bushBase = new THREE.Color(COLOR.bush);
  bushSpots.forEach(([x, z], i) => {
    const s = 0.7 + rng() * 0.8;
    pos.set(x, s * 0.55, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * 6.28);
    sc.set(s * 1.3, s * 0.85, s * 1.3);
    m.compose(pos, q, sc);
    bushes.setMatrixAt(i, m);
    bushes.setColorAt(i, col.copy(bushBase).multiplyScalar(0.75 + rng() * 0.5));
  });
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.name = 'bushes';
  group.add(bushes);

  /* ---------- tumpukan TBS di dek Loading Ramp ---------- */
  const piles = [[-49.2, -24], [-49.2, -11], [-49.2, 5]];
  const perPile = 90;
  const fruit = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, flatShading: true }),
    piles.length * perPile,
  );
  const colA = new THREE.Color(COLOR.fruitA);
  const colB = new THREE.Color(COLOR.fruitB);
  let k = 0;
  for (const [px, pz] of piles) {
    for (let i = 0; i < perPile; i++) {
      const R = 1.8;
      const rr = Math.sqrt(rng()) * R;
      const a = rng() * 6.28;
      const y = 3.66 + 0.3 + (1 - rr / R) * 1.2 * rng();
      pos.set(px + Math.cos(a) * rr, y, pz + Math.sin(a) * rr);
      e.set(rng() * 3, rng() * 3, rng() * 3);
      q.setFromEuler(e);
      const s = 0.8 + rng() * 0.5;
      sc.set(s, s * 1.3, s);
      m.compose(pos, q, sc);
      fruit.setMatrixAt(k, m);
      fruit.setColorAt(k, col.copy(rng() > 0.45 ? colA : colB).multiplyScalar(0.85 + rng() * 0.3));
      k++;
    }
  }
  fruit.castShadow = true;
  fruit.instanceMatrix.needsUpdate = true;
  if (fruit.instanceColor) fruit.instanceColor.needsUpdate = true;
  fruit.name = 'ffb-piles';
  group.add(fruit);

  return group;
}
