(() => {
  'use strict';
  const nodes = [...document.querySelectorAll('[data-package-downloads]')];
  if (!nodes.length) return;
  const keys = ['gamepad-overlay', 'Stick-Abuse-Limited', 'WarMusic', 'aimer-sense'];
  // Both websites read the same single, complete public snapshot.
  const url = 'https://raw.githubusercontent.com/40469420/adderall-projects/main/download-stats.json';
  const key = 'adderall-project-package-counts:v1';
  const hour = 3600000;
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  function valid(value) {
    return value && value.schema === 1 && Number.isFinite(Date.parse(value.updatedAt)) &&
      value.counts && keys.every(repo => integer(value.counts[repo])) &&
      integer(value.total) && value.total === keys.reduce((n, repo) => n + value.counts[repo], 0);
  }
  let latest = null, checkedAt = 0, pending = false;
  function readCache() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      return valid(data) ? data : null;
    } catch { return null; }
  }
  function show(data) {
    if (!valid(data) || (latest && Date.parse(data.updatedAt) < Date.parse(latest.updatedAt))) return;
    latest = data;
    for (const node of nodes) {
      const repo = node.dataset.packageDownloads;
      const count = repo === 'total' ? data.total : data.counts[repo];
      if (!integer(count)) continue;
      node.textContent = count.toLocaleString('en-US') + ' package downloads';
      node.title = 'Public release package downloads, not unique users or installs. Last verified: ' +
        new Date(data.updatedAt).toLocaleString();
    }
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  const saved = readCache();
  // HTML contains a verified deploy-time snapshot; do not downgrade it to an older cache.
  const baseline = Date.parse(nodes[0].dataset.snapshotAt || '');
  if (saved && Date.parse(saved.updatedAt) >= baseline) show(saved);
  async function refresh() {
    if (pending || document.hidden || Date.now() - checkedAt < hour) return;
    pending = true;
    checkedAt = Date.now();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit', cache: 'no-cache' });
      if (!response.ok) throw new Error('Snapshot unavailable');
      const data = await response.json();
      if (!valid(data) || Date.parse(data.updatedAt) < baseline) throw new Error('Invalid or old snapshot');
      show(data);
    } catch {
      // Keep last valid value (including valid zero) or verified HTML fallback.
    } finally { pending = false; }
  }
  refresh();
  setInterval(refresh, hour);
  document.addEventListener('visibilitychange', refresh);
})();
