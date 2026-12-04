import * as THREE from 'three';

/** Pencahayaan dasar: ambient + hemisphere + directional (bayangan) + fill. */
export function createLighting(scene) {
  const ambient = new THREE.AmbientLight(0xd8f5e6, 0.55);

  const hemi = new THREE.HemisphereLight(0xbfeedd, 0x0b140f, 0.55);

  const sun = new THREE.DirectionalLight(0xf2fff8, 2.4);
  sun.position.set(90, 150, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 520;
  sun.shadow.camera.left = -125;
  sun.shadow.camera.right = 125;
  sun.shadow.camera.top = 125;
  sun.shadow.camera.bottom = -125;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;

  const fill = new THREE.DirectionalLight(0x6fd6ad, 0.5);
  fill.position.set(-80, 60, -90);

  scene.add(ambient, hemi, sun, fill);
  return { ambient, hemi, sun, fill };
}
