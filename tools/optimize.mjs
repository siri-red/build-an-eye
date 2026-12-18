// Run in Node 22.13+ from the repo root. Only module initialization needs browser shims.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const originalFetch = globalThis.fetch;
globalThis.fetch = async url => ({ ok: true, text: () => readFile(url, 'utf8') });
globalThis.document = { createElement: () => ({}) };
const { controlsFor } = await import('../ui/controls.js');
const { score, gradeFor } = await import('../engine/scoring.js');
const { BUDGET, TYPES, fresh, cost } = await import('../engine/simulation.js');
const animals = {};
for (const name of ['cat', 'falcon', 'dragonfly', 'dragonfish']) {
  animals[name] = (await import('../animals/' + name + '.js')).default;
}
delete globalThis.document;
globalThis.fetch = originalFetch;

function enumerate(type, visit) {
  const build = fresh(type);
  const fields = controlsFor(type).filter(c => !c.locked && c.k !== 'type').map(c => ({
    key: c.k,
    values: c.kind === 'range' ? Array.from({length: c.max + 1}, (_, i) => i) : c.opts.map(o => o.v)
  }));
  function walk(i) {
    if (i === fields.length) {
      const tokens = cost(build);
      if (tokens <= BUDGET) visit(build, tokens);
      return;
    }
    const {key, values} = fields[i];
    for (const value of values) {
      build[key] = value;
      walk(i + 1);
    }
  }
  walk(0);
}

function record(table, key, total, build, tokens) {
  const prev = table[key];
  if (!prev || total > prev.total || (total === prev.total && tokens < prev.tokens)) {
    table[key] = { total, tokens, build: {...build} };
  }
}

function analyze(animal) {
  const ref = animal.real;
  const result = score(animal, ref);
  assert(cost(ref) <= BUDGET && result.total === 100 && animal.spot(result.s));
  const switches = ['tap', 'bio', 'multi'].filter(k => k in ref);
  let proposedPerfect = 0, proposedMismatch = 0;
  const best = {}, proposed = {}, values = {};
  let passing = 0, nearPerfect = 0, count = 0, perfect = 0, mismatch = 0, missedPass = 0, missedPerfect = 0;
  for (const type of Object.keys(TYPES)) {
    const extra = type === ref.type || type === 'pinhole' ? 0 : 35 - TYPES[type].cost;
    enumerate(type, (b, tokens) => {
      count++;
      const evaluation = score(animal, b);
      const {total, s} = evaluation;
      const spotted = animal.spot(s);
      if (gradeFor(evaluation).outcome === 'pass') {
        passing++;
        if (!spotted) missedPass++;
      }
      record(best, type, total, b, tokens);
      if (spotted && tokens + extra <= BUDGET) record(proposed, type, total, b, tokens + extra);
      if (type === ref.type) {
        for (const k of switches) {
          if (b[k] !== ref[k]) record(best, k, total, b, tokens);
        }
      }
      if (type === ref.type && b.mix !== ref.mix) record(best, 'mix', total, b, tokens);
      if (type === ref.type && b.col !== ref.col) record(best, 'col', total, b, tokens);
      if (total >= 95) {
        nearPerfect++;
        assert(spotted && type === ref.type && b.tap === ref.tap && b.bio === ref.bio);
        assert(b.mix === ref.mix && b.col === ref.col && b.multi === ref.multi);
        if (total === 100) {
          for (const k of ['ap', 'vr', 'density', 'len', 'pos']) assert(Math.abs(b[k] - ref[k]) <= 1);
        }
      }
      if (total !== 100) return;
      perfect++;
      if (!spotted) missedPerfect++;
      const differs = type !== ref.type || switches.some(k => b[k] !== ref[k]);
      if (differs) mismatch++;
      if (spotted && tokens + extra <= BUDGET) {
        proposedPerfect++;
        if (differs) proposedMismatch++;
      }
      if (type === ref.type) {
        for (const [key, value] of Object.entries(b)) (values[key] ??= new Set()).add(value);
      }
    });
  }
  if (animal === animals.dragonfly || animal === animals.dragonfish) assert.equal(perfect, 1);
  assert(passing > perfect);
  assert.equal(missedPass, 0);
  for (const key in values) values[key] = [...values[key]].sort((a,b) => a-b);
  return { passing, nearPerfect, proposedPerfect, proposedMismatch, count, perfect, mismatch, missedPass, missedPerfect, best, proposed, values };
}

const report = {};
for (const [name, animal] of Object.entries(animals)) {
  if (!process.argv[2] || process.argv[2] === name) report[name] = analyze(animal);
}
assert(Object.keys(report).length, 'Unknown animal');
console.log(JSON.stringify(report, null, 2));
