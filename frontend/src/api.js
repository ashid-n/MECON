/* Centralized API client — proxied through Vite to http://localhost:5000 */

const BASE = '/api';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json();
}

/** POST /api/schedule with weights → { schedule, deferred, metrics } */
export async function fetchSchedule(weights) {
  return apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ weights }),
  });
}

/** GET /api/high-risk?threshold=0.5 */
export async function fetchHighRisk(threshold = 0.5) {
  return apiFetch(`/high-risk?threshold=${threshold}`);
}

/** GET /api/machines */
export async function fetchMachines() {
  return apiFetch('/machines');
}

/** GET /api/scenarios */
export async function fetchScenarios() {
  return apiFetch('/scenarios');
}

/** POST /api/export → triggers CSV download */
export async function exportCSV(weights) {
  const res = await fetch(`${BASE}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weights }),
  });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'mecon_phase5_schedule.csv';
  a.click();
  URL.revokeObjectURL(url);
}

/** GET /api/health */
export async function fetchHealth() {
  return apiFetch('/health');
}
