import { VIEWS, DEMO, KPI_DEFINITIONS } from './config.js';
import { OPS_DEMO } from './data/demoData.js';
import { DemoSimulator } from './data/demoSimulator.js';
import { Clock } from './ui/clock.js';
import { KpiPanel } from './ui/kpiPanel.js';
import { OpsPanel } from './ui/opsPanel.js';
import { Navigation } from './ui/navigation.js';
import { ViewportHud } from './ui/viewportHud.js';
import { MachinePanel, MachineTooltip } from './ui/machinePanel.js';

const $ = (selector, root = document) => root.querySelector(selector);

let scene = null;
let currentMode = 'overview';

/* ---------- Jam & tanggal ---------- */
new Clock({
  timeEl: $('#clock-time'),
  dateEl: $('#clock-date'),
  zoneEl: $('#clock-zone'),
}).start();

/* ---------- KPI (DEMO MODE) ---------- */
const kpi = new KpiPanel($('#kpi-grid'), KPI_DEFINITIONS);
const simulator = new DemoSimulator();
kpi.update(simulator.snapshot());
if (DEMO.enabled) {
  setInterval(() => kpi.update(simulator.tick()), DEMO.tickMs);
}

/* ---------- Panel operasional ---------- */
new OpsPanel($('#ops-sections'), OPS_DEMO).start();

/* ---------- Navigasi ---------- */
const nav = new Navigation({
  navEl: $('#nav-list'),
  contentEl: $('#content'),
  titleEl: $('#page-title'),
  subtitleEl: $('#page-subtitle'),
  placeholder: {
    root: $('#placeholder'),
    title: $('#placeholder-title'),
    text: $('#placeholder-text'),
    icon: $('#placeholder-icon'),
  },
  onChange: (id) => {
    currentMode = VIEWS[id].mode;
    closeDrawer();
    scene?.setRunning(currentMode !== 'placeholder');
  },
});

/* ---------- Drawer navigasi (ponsel) ---------- */
function openDrawer() { document.body.classList.add('nav-open'); }
function closeDrawer() { document.body.classList.remove('nav-open'); }
$('#nav-open').addEventListener('click', openDrawer);
$('#nav-close').addEventListener('click', closeDrawer);
$('#scrim').addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

/* ---------- Viewport 3D ---------- */
async function initViewport() {
  const status = $('#viewport-status');
  try {
    // Dimuat dinamis supaya dashboard tetap tampil walaupun Three.js gagal dimuat.
    const { SceneManager } = await import('./three/SceneManager.js');
    let hud = null;
    let panel = null;
    let tooltip = null;
    scene = new SceneManager($('#three-host'), {
      onHover: (id, x, y) => tooltip?.show(id, x, y),
      onSelect: (id) => panel?.show(id),
      onStats: (info) => hud?.update(info),
      onFirstFrame: () => { status.hidden = true; },
      onStateChange: (state) => hud?.sync(state),
    });
    hud = new ViewportHud({ root: $('#viewport'), scene });
    panel = new MachinePanel({ root: $('#machine-panel'), scene });
    tooltip = new MachineTooltip({ el: $('#machine-tooltip'), viewport: $('#viewport'), scene });
    // Akses dari konsol browser: pksTwin.machines.get('STERILIZER_01'), pksTwin.scene.focusMachine('PRESS_02')
    window.pksTwin = { scene, machines: scene.machines };
    scene.setRunning(currentMode !== 'placeholder');
  } catch (err) {
    console.error('[viewport] gagal memuat:', err);
    status.dataset.state = 'error';
    status.innerHTML = `
      <p><strong>Viewport 3D tidak dapat dimuat.</strong></p>
      <p>Pastikan koneksi internet aktif (Three.js dimuat dari CDN), perangkat mendukung WebGL, dan halaman dibuka lewat server lokal (http://localhost), bukan file://.</p>
      <button class="btn" type="button" id="viewport-retry">Muat ulang</button>`;
    $('#viewport-retry').addEventListener('click', () => window.location.reload());
  }
}

nav.init();
initViewport();
