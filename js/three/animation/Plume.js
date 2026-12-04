import * as THREE from 'three';

/**
 * Sistem partikel asap/steam: satu THREE.Points (1 draw call) dengan shader kecil
 * (ukuran & transparansi per partikel). Dihitung di CPU dengan pool tetap.
 */
const VERT = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
uniform float uScale; varying float vA; varying vec3 vC;
void main() {
  vA = aAlpha; vC = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = min(aSize * uScale / max(-mv.z, 0.1), 160.0);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying float vA; varying vec3 vC;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(pow(vC, vec3(1.0 / 2.2)), a);
}`;

export class PlumeSystem {
  constructor(scene, max = 420) {
    this.max = max;
    this.cursor = 0;
    this.emitters = [];
    const n = max;
    this.pos = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1e9);
    this.life = new Float32Array(n).fill(1);
    this.meta = new Float32Array(n * 3); // size0, size1, alphaPeak
    this.drag = new Float32Array(n);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 600 } },
    });
    this.points = new THREE.Points(g, this.material);
    this.points.name = 'plumes';
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }

  /** Konversi ukuran dunia -> piksel: tinggi buffer render (px) dan FOV vertikal (derajat). */
  setScale(heightPx, fovDeg) {
    this.material.uniforms.uScale.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360));
  }

  /**
   * @param {{pos:number[], rate:number, life:number, vy:number, wind?:number[], spread?:number,
   *          size0:number, size1:number, color:number, alpha:number, when?:Function}} e
   */
  addEmitter(e) {
    const c = new THREE.Color(e.color);
    this.emitters.push({ ...e, rgb: [c.r, c.g, c.b], acc: 0, wind: e.wind || [0, 0], spread: e.spread ?? 0.3 });
  }

  _spawn(e) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    const r = () => (Math.random() - 0.5) * 2;
    this.pos[i * 3] = e.pos[0] + r() * e.spread * 0.4;
    this.pos[i * 3 + 1] = e.pos[1];
    this.pos[i * 3 + 2] = e.pos[2] + r() * e.spread * 0.4;
    this.vel[i * 3] = e.wind[0] * (0.6 + Math.random() * 0.8) + r() * e.spread;
    this.vel[i * 3 + 1] = e.vy * (0.8 + Math.random() * 0.4);
    this.vel[i * 3 + 2] = e.wind[1] * (0.6 + Math.random() * 0.8) + r() * e.spread;
    this.age[i] = 0;
    this.life[i] = e.life * (0.8 + Math.random() * 0.4);
    this.meta[i * 3] = e.size0;
    this.meta[i * 3 + 1] = e.size1;
    this.meta[i * 3 + 2] = e.alpha;
    this.col[i * 3] = e.rgb[0]; this.col[i * 3 + 1] = e.rgb[1]; this.col[i * 3 + 2] = e.rgb[2];
    this.drag[i] = e.drag ?? 0.05;
  }

  update(dt, sim) {
    if (dt > 0) {
      for (const e of this.emitters) {
        const gain = e.when ? e.when(sim) : 1;
        if (gain <= 0) continue;
        e.acc += e.rate * gain * dt;
        while (e.acc >= 1) { e.acc -= 1; this._spawn(e); }
      }
      for (let i = 0; i < this.max; i++) {
        if (this.age[i] > this.life[i]) { this.alpha[i] = 0; continue; }
        this.age[i] += dt;
        const k = Math.min(1, this.age[i] / this.life[i]);
        const damp = 1 - this.drag[i] * dt;
        this.vel[i * 3] *= damp; this.vel[i * 3 + 2] *= damp;
        this.pos[i * 3] += this.vel[i * 3] * dt;
        this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
        this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
        this.size[i] = this.meta[i * 3] + (this.meta[i * 3 + 1] - this.meta[i * 3]) * k;
        const fade = k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88;
        this.alpha[i] = this.meta[i * 3 + 2] * Math.max(0, fade);
      }
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = true;
    a.aSize.needsUpdate = true;
    a.aAlpha.needsUpdate = true;
    a.aColor.needsUpdate = true;
  }

  dispose() {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
