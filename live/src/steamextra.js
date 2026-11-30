// ============================================================================
// STEAM EXTRA — the heavy tier. Present on the Windows wrap and ARCHIVE_FULL.
// Absent on the lean itch zip. Absence is a normal answer: fetch 404s, this
// returns null, and the 41 beds / sigil mounts / sand lists stay the whole
// shelf. Rules never branch on host. Only asset weight does.
// ============================================================================

export let extra = null;

function heavyTierLikely() {
  // v10.77 — safe heavyTierLikely: protect against cross-origin iframe security restrictions
  // and avoid spurious 404 fetches for steam-extra on remote web/itch.
  if (typeof window === 'undefined') return false;
  try {
    if (window.dpsDesktop) return true;
    const loc = window.location;
    if (!loc) return false;
    const proto = loc.protocol || '';
    const host = loc.hostname || '';
    if (proto === 'file:') return false;
    if (host.includes('itch.zone') || host.includes('itch.io') || host.includes('hwcdn.net')) return false;
    return proto === 'rnp:'
      || host === 'localhost' || host === '127.0.0.1'
      || host === '::1' || host === '[::1]';
  } catch (_) {
    return false;
  }
}

export async function bootSteamExtra() {
  if (!heavyTierLikely()) return null;
  try {
    const r = await fetch('steam-extra/manifest.json');
    if (!r || !r.ok) return null;
    extra = await r.json();
    if (typeof window !== 'undefined') window.__steamExtra = extra;
    return extra;
  } catch (_) {
    return null;
  }
}

export function extraMountPath(id) {
  if (!extra || !extra.mounts || !id) return null;
  return extra.mounts[id] || null;
}

export function extraListsCharge() {
  if (!extra || !extra.lists) return null;
  return extra.lists.charge || null;
}

/** v7.80 — per-plane backdrop plate, or null. */
export function extraPlanePath(id) {
  if (!extra || !extra.planes || !id) return null;
  return extra.planes[id] || null;
}

/** v7.80 — outsider / adjunct beast plate, or null. */
export function extraBeastPath(type) {
  if (!extra || !extra.beasts || !type) return null;
  return extra.beasts[type] || null;
}

export function extraBedCount() {
  return (extra && extra.beds && extra.beds.length) || 0;
}

export function selfCheck() {
  const problems = [];
  if (extraMountPath('no-such-mount')) problems.push('missing mount path was truthy');
  if (extraPlanePath('no-such-plane')) problems.push('missing plane path was truthy');
  if (extraBeastPath('no-such-beast')) problems.push('missing beast path was truthy');
  if (extraBedCount() < 0) problems.push('negative bed count');
  return problems;
}
