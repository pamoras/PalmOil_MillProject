import * as THREE from 'three';
import { SCENE_CONFIG as C } from '../config.js';
import { LEVEL } from './factory/layout.js';

/**
 * Lingkungan dasar (Tahap 1, disesuaikan Tahap 2): bidang tanah, lahan pabrik
 * dan grid 5 m. Model pabrik ada di ./factory/.
 */
export function createEnvironment(scene) {
  const group = new THREE.Group();
  group.name = 'environment';

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(C.ground.size, C.ground.size),
    new THREE.MeshStandardMaterial({ color: C.ground.color, roughness: 0.95, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  group.add(ground);

  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(C.pad.width, C.pad.depth),
    new THREE.MeshStandardMaterial({ color: C.pad.color, roughness: 0.92, metalness: 0.02 }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = LEVEL.yard;
  pad.receiveShadow = true;
  pad.name = 'pad';
  group.add(pad);

  const grid = new THREE.GridHelper(C.grid.size, C.grid.divisions, C.grid.centerColor, C.grid.lineColor);
  grid.position.y = LEVEL.grid;
  grid.material.transparent = true;
  grid.material.opacity = C.grid.opacity;
  grid.name = 'grid';
  group.add(grid);

  scene.add(group);

  return {
    group,
    grid,
    dispose() {
      group.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (obj.material) [].concat(obj.material).forEach((m) => m.dispose());
      });
      scene.remove(group);
    },
  };
}
