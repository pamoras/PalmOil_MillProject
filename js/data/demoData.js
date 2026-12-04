/** Data statis untuk panel informasi operasional (DEMO MODE). */

export const OPS_DEMO = {
  supervisor: 'Budi Sudarto',
  throughput: 58.4,   // ton TBS per jam
  boilerPressure: 22.4, // bar
  power: 1.84,        // MW
  stations: [
    { name: 'Penerimaan TBS (loading ramp)', state: 'running' },
    { name: 'Sterilizer',                    state: 'running' },
    { name: 'Thresher',                      state: 'running' },
    { name: 'Digester & screw press',        state: 'running' },
    { name: 'Clarifier',                     state: 'running' },
    { name: 'Kernel plant',                  state: 'standby' },
    { name: 'Boiler & turbin',               state: 'running' },
    { name: 'Pengolahan limbah cair',        state: 'maintenance' },
  ],
  alerts: [
    { level: 'warn', text: 'Level CPO tank 2 mendekati 85%',          time: '10 menit lalu' },
    { level: 'warn', text: 'Suhu clarifier sedikit di atas setpoint', time: '24 menit lalu' },
    { level: 'info', text: 'Perawatan screw press 3 dijadwalkan besok 08:00', time: 'Terjadwal' },
  ],
};

export const STATE_LABEL = {
  running: 'Beroperasi',
  standby: 'Standby',
  maintenance: 'Perawatan',
};
