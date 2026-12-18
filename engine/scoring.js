import { stats } from './simulation.js';
export function gradeFor({total, missed}) {
  const index = total >= 85 ? 0 : total >= 65 ? 1 : total >= 40 ? 2 : 3;
  if (missed) return { index: Math.max(index, 2), outcome: 'fail' };
  return { index, outcome: index < 2 ? 'pass' : 'fail' };
}

export function score(A, b) {
  const s = stats(b, A.L, A.optics),
    n = A.need;
  const parts = {
    bright: A.optics?.fullOpening ? s.bright ** 3 : s.bright,
    shadow: s.shadowExposure == null ? 1 : Math.min(1, s.shadowExposure / .7) ** 3,
    twilight: A.optics?.contrast ? Math.min(1, 3 / s.twilightExposure, s.twilightExposure / .7) : 1,
    sharp: Math.min(1, s.A / n.A),
    color: s.cls < (n.minClasses ?? 0) ? 0 : n.col ? Math.min(1, s.cls / n.col) : 1,
    // A specialized upper zone needs both facet light capture and detail.
    zones: n.dorsalAperture ? Math.min(1, s.dorsalAperture / n.dorsalAperture, s.A / n.A) : 0,
    red: s.searchlight ? (s.pig === 0 ? 1 : .7) : 0,
    view: 1 - Math.abs(b.pos - n.pos) / 10
  };
  let weightedScore = 0;
  let totalWeight = 0;
  const rows = [];
  for (const k in A.w) {
    totalWeight += A.w[k];
    weightedScore += A.w[k] * parts[k];
    rows.push([k, parts[k]]);
  }
  return {
    total: Math.round(100 * weightedScore / totalWeight),
    missed: !A.spot(s),
    rows,
    s
  };
}
