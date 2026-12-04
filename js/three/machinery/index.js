import { MachineRegistry } from './registry.js';
import { registerWeighbridge } from './stations/weighbridge.js';
import { registerLoadingRamp } from './stations/loadingRamp.js';
import { registerSterilizer } from './stations/sterilizer.js';
import { registerThresherStation } from './stations/thresher.js';
import { registerPressStation } from './stations/press.js';
import { registerClarification } from './stations/clarification.js';
import { registerKernelStation } from './stations/kernel.js';
import { registerBoilerStation } from './stations/boiler.js';
import { registerCpoStorage } from './stations/cpoStorage.js';

/**
 * Daftar stasiun mesin. Setiap stasiun adalah modul terpisah yang mendaftarkan mesin
 * berID unik; tambah/ubah/hapus mesin cukup di berkas stasiunnya.
 */
export const STATIONS = [
  { id: 'weighbridge', name: 'Weighbridge', register: registerWeighbridge },
  { id: 'loading-ramp', name: 'Loading Ramp', register: registerLoadingRamp },
  { id: 'sterilizer', name: 'Sterilizer Station', register: registerSterilizer },
  { id: 'thresher', name: 'Thresher Station', register: registerThresherStation },
  { id: 'press', name: 'Press Station', register: registerPressStation },
  { id: 'clarification', name: 'Clarification Station', register: registerClarification },
  { id: 'kernel', name: 'Kernel Station', register: registerKernelStation },
  { id: 'boiler', name: 'Boiler Station', register: registerBoilerStation },
  { id: 'cpo-storage', name: 'CPO Storage', register: registerCpoStorage },
];

/** Membangun seluruh mesin. Mengembalikan MachineRegistry (group, map ID, label, update). */
export function buildMachinery(materials) {
  const registry = new MachineRegistry(materials);
  for (const st of STATIONS) st.register(registry);
  return registry;
}
