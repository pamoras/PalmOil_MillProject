import * as THREE from 'three';
import { createMaterials } from './ModelBuilder.js';
import { createRng } from '../../utils/rng.js';
import { LABELS } from './layout.js';
import { buildInfrastructure } from './zones/infrastructure.js';
import { buildLoadingRamp, buildMainHall, buildProductionArea } from './zones/processing.js';
import { buildBoiler, buildFuelShed, buildCpoStorage, buildKernelStorage, buildPonds } from './zones/utilities.js';
import { buildOffice, buildSecurity, buildParking } from './zones/admin.js';
import { buildPerimeter } from './zones/perimeter.js';
import { buildPipes } from './zones/pipes.js';
import { buildNature } from './zones/nature.js';
import { buildMachinery } from '../machinery/index.js';

/**
 * Menyusun seluruh model pabrik. Setiap zona adalah Group sendiri
 * (mudah disembunyikan / disorot pada tahap berikutnya).
 */
export function createFactory() {
  const materials = createMaterials();
  const ctx = { materials, rng: createRng(20260) };

  const group = new THREE.Group();
  group.name = 'factory';

  const builders = [
    buildInfrastructure, buildLoadingRamp, buildMainHall, buildProductionArea,
    buildBoiler, buildFuelShed, buildCpoStorage, buildKernelStorage, buildPonds,
    buildOffice, buildSecurity, buildParking,
    buildPerimeter, buildPipes, buildNature,
  ];
  for (const build of builders) group.add(build(ctx));

  // Tahap 3: mesin & peralatan (tiap mesin = Group berID unik)
  const machines = buildMachinery(materials);
  group.add(machines.group);

  // deskriptor aliran: mesin (owner = ID mesin) + perpipaan Tahap 2 (owner = 'GLOBAL')
  const flows = [...machines.flows];
  for (const zone of group.children) {
    if (zone === machines.group) continue;
    for (const f of zone.userData.flows || []) flows.push({ ...f, owner: 'GLOBAL' });
  }

  const roofs = [];
  group.traverse((o) => {
    if (o.isMesh && o.name.endsWith(':roof')) roofs.push(o);
  });

  return {
    group,
    labels: LABELS,
    machines,
    flows,
    roofs,
    setRoofsVisible(visible) {
      for (const r of roofs) r.visible = visible;
    },
    dispose() {
      machines.dispose();
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.material && !Object.values(materials).includes(o.material)) o.material.dispose();
      });
      Object.values(materials).forEach((mat) => mat.dispose());
    },
  };
}
