import { inline, blocks, escape, plain } from './markdown.js';
import { parameters, yesNo, tapetumOptions, ui, readout } from './copy.js';
import { TYPES, COLS, cost, stats, BIO_COST, MULTI_COST, TAP_COST, DENSITY_MAX, BUDGET } from '../engine/simulation.js';
const $ = id => document.getElementById(id);
const CTRL = [{
  k: 'type',
  kind: 'seg',
  opts: Object.entries(TYPES).map(([v, t]) => ({
    v,
    n: t.n,
    cost: t.cost
  })),
  ...parameters.eyeType
}, {
  k: 'ap',
  kind: 'range',
  max: 10,
  ...parameters.aperture
}, {
  k: 'vr',
  kind: 'range',
  max: 6,
  ...parameters.apertureVariability
}, {
  k: 'density',
  kind: 'range',
  max: DENSITY_MAX,
  ...parameters.photoreceptorDensity
}, {
  k: 'mix',
  kind: 'range',
  labels: TYPES.camera.ratios,
  max: TYPES.camera.ratios.length - 1,
  ...parameters.rodToConeRatio
}, {
  k: 'len',
  kind: 'range',
  max: 8,
  ...parameters.rodLength
}, {
  k: 'col',
  kind: 'seg',
  opts: COLS.map((o, i) => ({
    v: i,
    n: o.n,
    cost: o.cost
  })),
  ...parameters.colorVision
}, {
  k: 'pos',
  kind: 'range',
  max: 10,
  ...parameters.eyePosition
}, {
  k: 'tap',
  kind: 'seg',
  opts: [{
    v: 0,
    n: tapetumOptions[0],
    cost: 0
  }, {
    v: 1,
    n: tapetumOptions[1],
    cost: TAP_COST
  }],
  ...parameters.tapetum
}, {
  k: 'bio',
  kind: 'seg',
  opts: [
    { v: 0, n: yesNo[0], cost: 0 },
    { v: 1, n: yesNo[1], cost: BIO_COST }
  ],
  ...parameters.bioluminescence
}, {
  k: 'multi',
  kind: 'seg',
  opts: [
    { v: 0, n: yesNo[0], cost: 0 },
    { v: 1, n: yesNo[1], cost: MULTI_COST }
  ],
  ...parameters.multizonality
}];
export function controlsFor(type) {
  const eye = TYPES[type];
  return CTRL.filter(c => c.k === 'type' || eye.parameters.includes(c.k)).map(c => ({
    ...c,
    ...eye.overrides?.[c.k]
  }));
}
function rangeControl(c) {
  const labels = c.labels
    ? '<div class="mix-labels" aria-hidden="true">' + c.labels.map(label => '<span>' + inline(label) + '</span>').join('') + '</div>'
    : '<div class="ends"><span>' + inline(c.lo) + '</span><span>' + inline(c.hi) + '</span></div>';
  const lock = c.locked ? ` disabled aria-describedby="note-${c.k}"` : '';
  const note = c.note ? `<p class="control-note" id="note-${c.k}">${inline(c.note)}</p>` : '';
  return `<input type="range" id="r-${c.k}" min="0" max="${c.max}" step="1" value="0"${lock} aria-label="${escape(plain(c.label))}">
    ${labels}${note}`;
}
const isFree = key => key === 'pos' || key === 'mix';

function populate(controls) {
  $('controls').innerHTML = controls.map(c => `<div class="ctl"><div class="ch"><b>${inline(c.label)}</b><span class="cost" id="k-${c.k}"></span></div>${c.kind === 'range' ? rangeControl(c) : `<div class="seg" role="group" aria-label="${escape(plain(c.label))}">${c.opts.map(o => `<button data-k="${c.k}" data-v="${o.v}">${inline(o.n)}<small>${inline(ui.tokens(o.cost))}</small></button>`).join('')}</div>`}<details><summary>${inline(ui.help)}</summary>${blocks(c.info)}</details></div>`).join('');
}
export function bindControls(getBuild, change, switchEye) {
  $('controls').addEventListener('input', e => {
    if (e.target.type !== 'range' || e.target.disabled) return;
    const build = getBuild();
    const k = e.target.id.slice(2);
    let v = +e.target.value;
    if (!isFree(k)) {
      const room = BUDGET - (cost(build) - build[k]);
      if (v > room) {
        v = room;
        e.target.value = v;
      }
    }
    change({
      ...build,
      [k]: v
    });
  });
  $('controls').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b || b.disabled) return;
    const k = b.dataset.k;
    if (k === 'type') return switchEye(b.dataset.v);
    const next = {
      ...getBuild(),
      [k]: +b.dataset.v
    };
    if (cost(next) <= BUDGET) change(next);
  });
}
let activeType;
export function sync(build, animal) {
  const controls = controlsFor(build.type);
  if (activeType !== build.type) {
    populate(controls);
    if (activeType) document.querySelector('button[data-k="type"][data-v="' + build.type + '"]').focus({
      preventScroll: true
    });
    activeType = build.type;
  }
  const used = cost(build);
  $('left').textContent = BUDGET - used;
  $('used').style.width = used * 100 / BUDGET + '%';
  for (const c of controls) {
    if (c.kind === 'range') {
      const input = $('r-' + c.k);
      input.value = build[c.k];
      if (c.locked) {
        input.setAttribute('aria-valuetext', plain(c.lo));
        $('k-' + c.k).innerHTML = inline(c.lo);
        continue;
      }
      if (c.labels) {
        const label = c.labels[build[c.k]];
        input.setAttribute('aria-valuetext', plain(label));
        $('k-' + c.k).innerHTML = inline(ui.freeOption(label));
        continue;
      }
      $('k-' + c.k).innerHTML = inline(isFree(c.k) ? ui.free : ui.tokens(build[c.k]));
    } else {
      const curOpt = c.opts.find(o => o.v === build[c.k]);
      $('k-' + c.k).innerHTML = inline(ui.tokens(curOpt.cost));
      document.querySelectorAll(`button[data-k="${c.k}"]`).forEach(b => {
        const v = c.k === 'type' ? b.dataset.v : +b.dataset.v,
          o = c.opts.find(x => x.v === v);
        b.setAttribute('aria-pressed', v === build[c.k]);
        b.disabled = c.k !== "type" && v !== build[c.k] && used - curOpt.cost + o.cost > BUDGET;
      });
    }
  }
  const s = stats(build, animal.L, animal.optics);
  const light = readout.light[s.E < .35 ? 0 : s.E < .7 ? 1 : s.E <= 3 ? 2 : 3];
  const sharp = readout.sharp[s.A >= .85 ? 0 : s.A >= .5 ? 1 : s.A >= .25 ? 2 : 3];
  const col = readout.colors[s.cls - 1] + (animal.w.red && s.searchlight && s.cls === 1 ? ' ' + readout.red : '');
  const values = [light, sharp, col, readout.view(Math.min(360, s.fov), s.bino)];
  $('readout').innerHTML = readout.headings.map((label, i) =>
    `<div class="ro"><span>${inline(label)}</span><b>${inline(values[i])}</b></div>`).join('');
}
