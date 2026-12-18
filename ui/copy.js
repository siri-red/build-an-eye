// Each level-two heading names a field. Numeric path segments identify list items.
async function load(name) {
  const url = new URL('../copy/' + name + '.md', import.meta.url);
  let text;
  if (url.protocol === 'file:' && typeof window === 'undefined') {
    text = await (await import('node:fs/promises')).readFile(url, 'utf8');
  } else {
    const response = await fetch(url);
    if (!response.ok) throw new Error(name + '.md: ' + response.status);
    text = await response.text();
  }
  const source = text.replace(/\r\n?/g, '\n');
  const fields = Object.create(null);
  const sections = source.split(/^##[ \t]+(.+)$/m);
  for (let i = 1; i < sections.length; i += 2) {
    const id = sections[i].trim();
    const path = id.split('.');
    let parent = fields;
    for (const [j, key] of path.entries()) {
      if (!/^[a-zA-Z0-9]+$/.test(key) || key in Object.prototype ||
          (Array.isArray(parent) && !/^\d+$/.test(key))) {
        throw new Error('Invalid heading in ' + name + '.md: ' + id);
      }
      if (j === path.length - 1) {
        if (Object.hasOwn(parent, key)) throw new Error('Duplicate heading: ' + id);
        parent[key] = sections[i + 1].trim();
      } else {
        parent = parent[key] ??= /^\d+$/.test(path[j + 1]) ? [] : Object.create(null);
      }
    }
  }
  return fields;
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}

const [params, animals, feedback, general] = await Promise.all(
  ['parameters', 'animals', 'feedback', 'general'].map(load)
);

export const { cat, dragonfish, dragonfly, falcon } = animals;
export const { parameters, eyes, colors, noColor, ratios, yesNo, tapetumOptions } = params;
const descriptions = params.descriptions;
descriptions.rodToConeRatio = fill(descriptions.rodToConeRatio, descriptions);
for (const [key, control] of Object.entries(parameters)) {
  control.info = descriptions[key];
}

export const { LABELS, grades, tips } = feedback;
export const results = {
  ...feedback.results,
  heading: animal => fill(feedback.results.heading, {animal}),
  summary: (cost, score) => fill(feedback.results.summary, {cost, score})
};

export const { home, survey } = general;
const labels = general.ui;
export const ui = {
  ...labels,
  eye: animal => fill(labels.eye, {animal}),
  balance: budget => fill(labels.balance, {budget}),
  freeOption: label => fill(labels.freeOption, {label, free: labels.free}),
  tokens: count => fill(count === 1 ? labels.token : labels.tokens, {count}),
  ratio: (rods, cones) => fill(labels.ratio, {rods, cones})
};
export const readout = {
  ...general.readout,
  view: (field, depth) => fill(general.readout.view, {field, depth})
};
