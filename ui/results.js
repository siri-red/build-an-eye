import { inline, blocks, escape, plain } from './markdown.js';
import { parameters, LABELS, grades, tips, results } from './copy.js';
import { cost } from '../engine/simulation.js';
const $ = id => document.getElementById(id);
import { score, gradeFor } from '../engine/scoring.js';
import { controlsFor } from './controls.js';
function tip(factor, stats, build, animal) {
  const { type } = build;
  if (factor === 'zones' && stats.dorsalAperture) {
    return stats.A < animal.need.A ? tips.compoundSharp : tips.facets;
  }
  if (factor === 'red' && !build.bio) return tips.bio;
  if (factor === 'red' && stats.searchlight) return tips.specializedRed;
  if (stats.shadowExposure != null) {
    if (factor === 'sharp' && build.tap) return tips.reflection;
    if (factor === 'bright' && stats.E > 3 && type === 'camera') return tips.sun;
  }
  if (factor === 'bright' && animal.w.red) return tips.deep;
  if (stats.twilightExposure != null) {
    if (factor === 'color') return tips.dichromacy;
    if (factor === 'twilight' && stats.E < .7) return tips.moonlight;
  }
  if (factor === 'bright') {
    if (stats.twilightExposure != null) return tips.moonlight;
    const dim = stats.E < .7;
    if (type === 'camera') return dim ? tips.cameraDim : tips.cameraBright;
    return dim ? tips.dim : tips.bright;
  }
  if (factor === 'sharp') return tips[type + 'Sharp'];
  return tips[factor];
}

// Read numbers from the playable preset and prices from the same options as the controls.
function answerRows(animal) {
  const { real, answer } = animal;
  const controls = controlsFor(real.type);
  const rows = [];
  for (const c of controls) {
    const v = real[c.k];
    let label = answer[c.k];
    if (c.k === 'pos') {
      rows.push([c.label, results.positions[v <= 3 ? 0 : v >= 8 ? 1 : 2]]);
    } else if (c.labels) {
      rows.push([c.label, label ?? c.labels[v]]);
    } else if (c.kind === 'range') {
      rows.push([c.label, label ? `${label} (${v})` : String(v)]);
    } else {
      const option = c.opts.find(o => o.v === v);
      if (c.k === 'col') label = results.colorNames[v];
      if (c.k === 'tap' || c.k === 'bio') label ??= v ? results.present : results.absent;
      rows.push([c.label, `${label ?? option.n} (${option.cost})`]);
    }
  }
  if (real.type === 'compound') {
    rows.push([parameters.rodToConeRatio.label, results.na], [parameters.rodLength.label, results.na]);
  } else {
    rows.push([parameters.multizonality.label, results.na]);
  }
  return rows;
}

export function outcomeMark(outcome) {
  const path = outcome === 'pass' ? 'M4 12l5 5L20 6' : 'M5 5l14 14M19 5L5 19';
  return `<span class="outcome-mark" role="img" aria-label="${escape(plain(results[outcome]))}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>
  </span>`;
}

export function showResults(A, build, last, restored = false) {
  const r = score(A, build),
    R = A.real,
    rs = score(A, R).total;
  const { index, outcome } = gradeFor(r);
  const worst = r.rows.filter(x => x[1] < 1).sort((a, b) => (1 - b[1]) * A.w[b[0]] - (1 - a[1]) * A.w[a[0]])[0];
  const list = answerRows(A);
  $('result').innerHTML = `
  <div class="box" data-outcome="${outcome}">
    ${outcomeMark(outcome)}
    <div class="outcome-label">${restored ? inline(results.lastSubmission) + ' · ' : ''}${inline(results[outcome])}</div>
    <div class="score"><b>${r.total}</b><span>${inline(results.outOf)}</span></div>
    <h3>${inline(grades[index])}</h3>
    <p><b>${inline(r.missed ? A.no : A.yes)}</b></p>
    <div class="rows">${r.rows.map(([k, v]) => `<div class="row"><span>${inline(LABELS[k])}</span><div class="t"><i style="width:${Math.round(v * 100)}%"></i></div><span>${Math.round(v * 100)}%</span></div>`).join('')}</div>
    <div class="tip">${blocks(worst ? tip(worst[0], r.s, build, A) : tips.perfect)}</div>
  </div>
  <div class="box real">
    <h3>${inline(results.heading(A.name.toLowerCase()))}</h3>
    <p>${inline(results.summary(cost(R), rs))}</p>
    <ul>${list.map(([a, b]) => `<li><b>${inline(a)}:</b> ${inline(b)}</li>`).join('')}</ul>
    ${A.facts.map(blocks).join('')}
  </div>`;
  $('result').hidden = false;
  if (!restored) $('result').scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
  $('tryreal').innerHTML = inline(results.tryReal);
  $('retry').innerHTML = inline(results.retry);
  $('next').innerHTML = inline(last ? results.exit : results.next);
  $('actions').hidden = false;
}
