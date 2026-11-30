// tools/surface_contact.mjs - THE SURFACE-CONTACT TEST, for any body that stands on the field (12.24, Claude Fable 5.2).
// Douglas, 2026-11-14: "do the tests in a manner that we can re-use the building learnings to keep troops marching on the surface rather
// than beneath and siege engines too"; the Spiracle error ("troops ... half swimming in quicksand") must not come back by another door.
//
// ONE RULE FOR EVERY BODY: a body is drawn with its base at one height (baseY) over a footprint (radius r). Against the ground under that
// footprint it is SUNK by the most the ground stands above its base, and it FLOATS by the most its base stands above the ground. A body
// passes when both are within its tolerance. A harness hands in whatever it has - houses, steadings, companies' marks, siege engines,
// a fort's modules - as { name, x, z, r, baseY, tolerance? } and gets the same report for each.
//
//   import { contactOf, contactReport, bodiesOfBuildings, bodiesOfMarks, bodiesOfEngines } from './surface_contact.mjs';
//   const report = contactReport(heightAt, bodies);        // heightAt(x, z) -> field units (e.g. (x, z) => STEEP.fieldHeight(bf, x, z))
//   report.bad -> the bodies that failed; report.worstSunk / report.worstFloat -> the worst of each, with the body's name
export const DEFAULT_TOLERANCE = 0.25;   // field units: under a fifth of a man (a man is 1.4)
const RIM_POINTS = 8;

/** One body against the ground: how far it is sunk and how far it floats across its footprint. */
export function contactOf(heightAt, body) {
  const r = Math.max(0, body.r || 0);
  let sunk = 0, float = 0;
  const probe = (x, z) => { const gap = heightAt(x, z) - body.baseY; if (gap > sunk) sunk = gap; if (-gap > float) float = -gap; };
  probe(body.x, body.z);
  if (r > 0) for (let k = 0; k < RIM_POINTS; k++) { const a = (k / RIM_POINTS) * Math.PI * 2; probe(body.x + Math.cos(a) * r, body.z + Math.sin(a) * r); }
  const tolerance = body.tolerance == null ? DEFAULT_TOLERANCE : body.tolerance;
  return { name: body.name, sunk, float, tolerance, ok: sunk <= tolerance && float <= tolerance };
}

/** Every body against the ground. */
export function contactReport(heightAt, bodies) {
  const each = (bodies || []).map((b) => contactOf(heightAt, b));
  const worst = (key) => each.reduce((w, c) => (c[key] > w[key] ? c : w), { name: null, sunk: 0, float: 0 });
  return { each, bad: each.filter((c) => !c.ok), worstSunk: worst('sunk'), worstFloat: worst('float'), count: each.length };
}

/** Houses and steadings as bodies: each drawn with its base at the ground under its middle. footOf(b) -> its footprint radius. */
export function bodiesOfBuildings(heightAt, list, footOf, label = 'house') {
  return (list || []).map((b, i) => ({ name: `${label} ${b.id || b.name || i}`, x: b.x, z: b.z, r: footOf(b), baseY: heightAt(b.x, b.z) }));
}

/**
 * A company's marks as bodies: each figure drawn with its feet at standAt(x, z) (the painter's own answer - the drawn surface), judged
 * against groundAt handed to the report. offsetOf(u, k) -> { ox, oz } is the field's own mark offset.
 */
export function bodiesOfMarks(units, offsetOf, standAt, marksPerUnit = 12) {
  const out = [];
  for (const u of units || []) for (let k = 0; k < Math.min(u.marks | 0, marksPerUnit); k++) {
    const off = offsetOf(u, k), x = u.ax + off.ox, z = u.az + off.oz;
    out.push({ name: `${u.side} ${(u.fig && (u.fig.name || u.fig.job)) || 'company'} mark ${k}`, x, z, r: 0, baseY: standAt(x, z) });
  }
  return out;
}

/** Siege engines (or any parked work) as bodies: { x, z } each, a footprint radius, the base at the ground under the middle. */
export function bodiesOfEngines(heightAt, engines, r = 1.6) {
  return (engines || []).map((e, i) => ({ name: `engine ${e.kind || e.id || i}`, x: e.x, z: e.z, r, baseY: heightAt(e.x, e.z) }));
}
