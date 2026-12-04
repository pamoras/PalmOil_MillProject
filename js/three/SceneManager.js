import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SCENE_CONFIG as C } from '../config.js';
import { createLighting } from './Lighting.js';
import { createEnvironment } from './Environment.js';
import { createFactory } from './factory/Factory.js';
import { LabelLayer } from './LabelLayer.js';
import { AnimationManager } from './animation/AnimationManager.js';
import { MachinePicker } from './interaction/MachinePicker.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const RAD2DEG = 180 / Math.PI;

/**
 * Mengelola renderer, scene, kamera, kontrol, model pabrik, label, dan loop render.
 * Melempar error jika WebGL tidak tersedia (ditangani oleh main.js).
 */
export class SceneManager {
  /**
   * @param {HTMLElement} container elemen tempat canvas dipasang
   * @param {{onStats?: Function, onFirstFrame?: Function, onStateChange?: Function,
   *          onHover?: Function, onSelect?: Function}} options
   */
  constructor(container, options = {}) {
    this.container = container;
    this.onStats = options.onStats ?? null;
    this.onFirstFrame = options.onFirstFrame ?? null;
    this.onStateChange = options.onStateChange ?? null;
    this.onHover = options.onHover ?? null;
    this.onSelect = options.onSelect ?? null;
    this._dragging = false;

    this.running = false;
    this._raf = 0;
    this._flight = null;
    this._frames = 0;
    this._lastStat = performance.now();
    this._firstFrameDone = false;
    this._tick = this._tick.bind(this);

    // Status tampilan (disinkronkan ke tombol di viewport)
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.state = { view: 'iso', labels: true, roofs: true, grid: true, rotate: false, machineIds: false, anim: !reduceMotion, selected: null, speed: 1 };
    this._lastT = 0;

    this._createRenderer();
    this._createScene();
    this._createCamera();
    this._createControls();
    this._observeResize();
    this.resize();
  }

  /* ---------- setup ---------- */

  _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Model pabrik statis: bayangan dihitung sekali (lihat refreshShadows) agar render ringan.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.domElement.classList.add('viewport__canvas');
    this.renderer.domElement.setAttribute('aria-label', 'Viewport 3D pabrik');
    this.container.appendChild(this.renderer.domElement);

    this._onContextLost = (e) => e.preventDefault();
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
  }

  _createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(C.background);
    this.scene.fog = new THREE.Fog(C.background, C.fog.near, C.fog.far);

    this.lights = createLighting(this.scene);
    const shadowSize = this.renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048;
    this.lights.sun.shadow.mapSize.set(shadowSize, shadowSize);

    this.environment = createEnvironment(this.scene);

    this.factory = createFactory();
    this.scene.add(this.factory.group);

    this.machines = this.factory.machines;
    // Tahap 4: simulasi + animasi (truk, lori, belt, pipa, asap, level, putaran)
    this.animation = new AnimationManager(this.scene, this.factory);
    this.animation.setPlaying(this.state.anim);
    this.sim = this.animation.sim;
    this.labels = new LabelLayer(this.container);
    this.labels.populate(this.scene, this.factory.labels, 'zones');
    this.labels.populate(
      this.scene,
      this.machines.labels.map((l) => ({ ...l, kind: 'machine' })),
      'machines',
      { visible: false },
    );
  }

  _createCamera() {
    const v = C.camera.views.iso;
    this.camera = new THREE.PerspectiveCamera(C.camera.fov, 1, C.camera.near, C.camera.far);
    this.camera.position.set(v.pos.x, v.pos.y, v.pos.z);
  }

  _createControls() {
    const k = C.controls;
    const v = C.camera.views.iso;
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(v.target.x, v.target.y, v.target.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = k.dampingFactor;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.rotateSpeed = k.rotateSpeed;
    this.controls.zoomSpeed = k.zoomSpeed;
    this.controls.panSpeed = k.panSpeed;
    this.controls.minDistance = k.minDistance;
    this.controls.maxDistance = k.maxDistance;
    this.controls.maxPolarAngle = k.maxPolarAngle;
    this.controls.screenSpacePanning = false;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = k.autoRotateSpeed;
    this.controls.update();

    this._panBox = new THREE.Box3(
      new THREE.Vector3(-k.panLimit, 0, -k.panLimit),
      new THREE.Vector3(k.panLimit, 40, k.panLimit),
    );

    // Interaksi pengguna membatalkan animasi kamera dan melepas penanda preset
    this.controls.addEventListener('start', () => {
      this._flight = null;
      this._dragging = true;
      this._setState({ view: null });
    });
    this.controls.addEventListener('end', () => { this._dragging = false; });

    // Raycaster: hover / klik mesin
    this.picker = new MachinePicker({
      scene: this.scene,
      camera: this.camera,
      canvas: this.renderer.domElement,
      registry: this.machines,
      factoryGroup: this.factory.group,
      isBusy: () => this._dragging || !!this._flight,
      onHover: (id, x, y) => this.onHover?.(id, x, y),
      onSelect: (id) => {
        this._setState({ selected: id });
        this.onSelect?.(id);
      },
      onFocus: (id) => this.focusMachine(id),
    });
  }

  _observeResize() {
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
  }

  _setState(patch) {
    let changed = false;
    for (const [key, val] of Object.entries(patch)) {
      if (this.state[key] !== val) {
        this.state[key] = val;
        changed = true;
      }
    }
    if (changed) this.onStateChange?.({ ...this.state });
  }

  /* ---------- public API ---------- */

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 2 || h < 2) return; // container tersembunyi
    this.renderer.setSize(w, h, false);
    this.labels.setSize(w, h);
    this.animation.setPlumeScale(this.renderer.domElement.height, C.camera.fov);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.running) this._renderOnce();
  }

  _renderOnce() {
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }

  setRunning(flag) {
    if (flag === this.running) return;
    this.running = flag;
    if (flag) {
      this.resize();
      this._lastStat = performance.now();
      this._lastT = performance.now();
      this._frames = 0;
      this._raf = requestAnimationFrame(this._tick);
    } else {
      cancelAnimationFrame(this._raf);
    }
  }

  /** Bayangan statis perlu dihitung ulang bila geometri berubah (mis. atap disembunyikan). */
  refreshShadows() {
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Preset kamera: 'iso' | 'top' | 'front'. */
  setView(name) {
    const v = C.camera.views[name];
    if (!v) return;
    this.flyTo(v.pos, v.target);
    this.controls.autoRotate = false;
    this._setState({ view: name, rotate: false });
  }

  /** Kembali ke tampilan awal: kamera isometrik + semua tampilan ke bawaan. */
  resetView() {
    this.setLabelsVisible(true);
    this.setMachineIdsVisible(false);
    this.setRoofsVisible(true);
    this.setGridVisible(true);
    this.setView('iso');
  }

  setLabelsVisible(v) {
    this.labels.setGroupVisible('zones', v);
    this._setState({ labels: v });
    if (!this.running) this._renderOnce();
    return v;
  }

  /** Label ID mesin (STERILIZER_01, ...). */
  setMachineIdsVisible(v) {
    this.labels.setGroupVisible('machines', v);
    this._setState({ machineIds: v });
    if (!this.running) this._renderOnce();
    return v;
  }

  /** Jalankan / jeda seluruh animasi (truk, lori, belt, pipa, asap, putaran, simulasi data). */
  setAnimation(v) {
    this.animation.setPlaying(v);
    this._setState({ anim: v });
    return v;
  }

  setSpeed(v) {
    this.animation.setSpeed(v);
    this._setState({ speed: v });
  }

  selectMachine(id, opts) {
    return this.picker.select(id, opts);
  }

  clearSelection() {
    this.picker.clear();
  }

  focusSelected() {
    return this.state.selected ? this.focusMachine(this.state.selected) : false;
  }

  /** Zoom bertahap: factor < 1 = mendekat, > 1 = menjauh (dibatasi min/max distance). */
  zoomBy(factor) {
    const target = this.controls.target.clone();
    const off = this.camera.position.clone().sub(target);
    const r = THREE.MathUtils.clamp(off.length() * factor, C.controls.minDistance, C.controls.maxDistance);
    const pos = target.clone().addScaledVector(off.normalize(), r);
    this.flyTo(pos, target, 320);
    this._setState({ view: null });
  }

  setRoofsVisible(v) {
    this.factory.setRoofsVisible(v);
    this.refreshShadows();
    this._setState({ roofs: v });
    return v;
  }

  setGridVisible(v) {
    this.environment.grid.visible = v;
    this._setState({ grid: v });
    return v;
  }

  toggleLabels() { return this.setLabelsVisible(!this.state.labels); }
  toggleMachineIds() { return this.setMachineIdsVisible(!this.state.machineIds); }
  toggleAnimation() { return this.setAnimation(!this.state.anim); }
  toggleRoofs() { return this.setRoofsVisible(!this.state.roofs); }
  toggleGrid() { return this.setGridVisible(!this.state.grid); }

  toggleAutoRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    this._setState({ rotate: this.controls.autoRotate, view: this.controls.autoRotate ? null : this.state.view });
    return this.controls.autoRotate;
  }

  /** Animasi kamera dalam koordinat bola (orbit halus, bukan garis lurus). */
  flyTo(position, target, duration = 900) {
    const toTarget = new THREE.Vector3(target.x, target.y, target.z);
    const toPos = new THREE.Vector3(position.x, position.y, position.z);
    const fromS = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    const toS = new THREE.Spherical().setFromVector3(toPos.clone().sub(toTarget));
    let dTheta = toS.theta - fromS.theta;
    while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    this._flight = {
      t0: performance.now(), duration, fromS, toS, dTheta,
      fromTarget: this.controls.target.clone(), toTarget,
      sph: new THREE.Spherical(),
    };
  }

  /** Arahkan kamera ke sebuah mesin berdasarkan ID (mis. 'STERILIZER_01'). */
  focusMachine(id) {
    const g = this.machines.get(id);
    if (!g) return false;
    const box = new THREE.Box3().setFromObject(g);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const dist = THREE.MathUtils.clamp(size.length() * 1.5, 22, 150);
    const dir = new THREE.Vector3(1, 0.85, 1).normalize();
    const pos = center.clone().addScaledVector(dir, dist);
    this.flyTo(pos, center);
    this.controls.autoRotate = false;
    this._setState({ view: null, rotate: false });
    return true;
  }

  getViewInfo() {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const distance = offset.length();
    let azimuth = Math.atan2(offset.x, offset.z) * RAD2DEG;
    if (azimuth < 0) azimuth += 360;
    const elevation = Math.asin(THREE.MathUtils.clamp(offset.y / (distance || 1), -1, 1)) * RAD2DEG;
    return { azimuth, elevation, distance };
  }

  dispose() {
    this.setRunning(false);
    this._resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
    this.controls.dispose();
    this.picker.dispose();
    this.animation.dispose();
    this.labels.dispose();
    this.factory.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /* ---------- loop ---------- */

  _stepFlight(now) {
    const f = this._flight;
    if (!f) return;
    const k = Math.min(1, (now - f.t0) / f.duration);
    const e = easeInOutCubic(k);
    f.sph.set(
      THREE.MathUtils.lerp(f.fromS.radius, f.toS.radius, e),
      THREE.MathUtils.lerp(f.fromS.phi, f.toS.phi, e),
      f.fromS.theta + f.dTheta * e,
    );
    this.controls.target.lerpVectors(f.fromTarget, f.toTarget, e);
    this.camera.position.setFromSpherical(f.sph).add(this.controls.target);
    if (k >= 1) this._flight = null;
  }

  _tick(now) {
    if (!this.running) return;
    this._raf = requestAnimationFrame(this._tick);

    const dt = Math.min(0.1, (now - this._lastT) / 1000);
    this._lastT = now;
    if (this.state.anim) this.animation.update(dt);
    this.picker.update(now / 1000);

    this._stepFlight(now);
    this.controls.target.clamp(this._panBox.min, this._panBox.max);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);

    if (!this._firstFrameDone) {
      this._firstFrameDone = true;
      this.onFirstFrame?.();
    }

    this._frames += 1;
    const elapsed = now - this._lastStat;
    if (elapsed >= 500) {
      const info = this.getViewInfo();
      info.fps = (this._frames * 1000) / elapsed;
      this.onStats?.(info);
      this._frames = 0;
      this._lastStat = now;
    }
  }
}
