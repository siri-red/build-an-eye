import { inline, blocks, plain } from './ui/markdown.js';
import { home, survey, ui } from './ui/copy.js';
import cat from './animals/cat.js';
import dragonfly from './animals/dragonfly.js';
import dragon from './animals/dragonfish.js';
import falcon from './animals/falcon.js';
import { fresh, TYPES, COLS, cost, BUDGET, DENSITY_MAX, RECEPTOR_MAX } from './engine/simulation.js';
import { render, layers } from './engine/rendering.js';
import { bindControls, sync, controlsFor } from './ui/controls.js';
import { score, gradeFor } from './engine/scoring.js';
import { showResults, outcomeMark } from './ui/results.js';
import { createProgress } from './engine/progress.js';

const ANIMALS = { cat, falcon, dragonfly, dragon };
const KEYS = Object.keys(ANIMALS);
// Rebuild only currently supported controls from browser storage.
function restoreDesign(draft) {
  if (!draft || !Object.hasOwn(TYPES, draft.type)) return null;
  const design = fresh(draft.type);
  for (const control of controlsFor(draft.type)) {
    if (control.locked) continue;
    const value = draft[control.k];
    if (control.kind === 'range') {
      if (!Number.isInteger(value) || value < 0 || value > control.max) return null;
    } else if (!control.opts.some(option => option.v === value)) return null;
    design[control.k] = value;
  }
  return cost(design) <= BUDGET ? design : null;
}
const progress = createProgress(KEYS, restoreDesign);
const $ = id => document.getElementById(id);
let cur = 'cat',
  build = fresh(),
  mode = 'eye',
  queued = false;
let drafts = {};
function queue() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    render($('view'), ANIMALS[cur], build, mode);
  });
}
function update(next) {
  build = next;
  drafts[build.type] = build;
  progress.edit(cur, build, drafts);
  $('result').hidden = true;
  sync(build, ANIMALS[cur]);
  queue();
  save();
}
bindControls(() => build, update, type => {
  if (type !== build.type) update(drafts[type] ?? fresh(type));
});
function resetRound() {
  drafts = {};
  build = fresh();
  mode = 'eye';
  $('result').hidden = true;
  $('actions').hidden = true;
  document.querySelectorAll('#controls details[open]').forEach(detail => detail.open = false);
}

$('test').onclick = () => {
  drafts[build.type] = build;
  progress.grade(cur, build, drafts);
  showResults(ANIMALS[cur], build, progress.surveyReady);
  save();
};
$('tryreal').onclick = () => {
  mode = 'eye';
  syncMode();
  // Preview the answer without replacing the player's draft.
  build = { ...ANIMALS[cur].real };
  sync(build, ANIMALS[cur]);
  queue();
  $('view').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
$('retry').onclick = () => {
  progress.retry(cur);
  resetRound();
  syncMode();
  sync(build, ANIMALS[cur]);
  queue();
  scrollTo(0, 0);
  save();
};
$('next').onclick = () => {
  location.hash = progress.next;
};
$('start').onclick = () => {
  if (progress.action === 'replay') progress.restart();
  location.hash = progress.destination;
};

/* ---------- home ---------- */
document.title = plain(home.title);
$('search').content = plain(home.search);
$('title').innerHTML = inline(home.title);
$('intro').innerHTML = blocks(home.intro);
$('how').innerHTML = inline(home.how);
for (const step of home.steps) {
  const item = document.createElement('li');
  item.innerHTML = `<b>${inline(step.title)}</b>${blocks(step.body)}`;
  $('steps').append(item);
}

$('back').innerHTML = inline(ui.back);
$('viewmode').setAttribute('aria-label', plain(ui.viewGroup));
$('human').innerHTML = inline(ui.human);
$('view').setAttribute('aria-label', plain(ui.canvas));
$('balance').innerHTML = inline(ui.balance(BUDGET));
$('test').innerHTML = inline(ui.test);

function renderCards() {
  $('cards').innerHTML = KEYS.map(key => {
    const animal = ANIMALS[key];
    const submitted = progress.submission(key);
    const outcome = submitted && gradeFor(score(animal, submitted)).outcome;
    return `<button class="card" data-a="${key}"${outcome ? ` data-outcome="${outcome}"` : ''}>
      <canvas width="400" height="240" data-s="${key}"></canvas>
      ${outcome ? outcomeMark(outcome) : ''}
      <div><h2>${inline(animal.name)}</h2><p>${inline(animal.sub)}</p></div>
    </button>`;
  }).join('');
  document.querySelectorAll('.card canvas').forEach(cv => {
    const c = cv.getContext('2d'),
      l = layers(ANIMALS[cv.dataset.s]);
    c.drawImage(l.base, 0, 0, 400, 240);
    c.globalAlpha = .8;
    c.drawImage(l.red, 0, 0, 400, 240);
  });
}

$('cards').addEventListener('click', e => {
  const b = e.target.closest('.card');
  if (b) location.hash = b.dataset.a;
});
$('viewmode').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  mode = b.dataset.v;
  syncMode();
  queue();
});
function syncMode() {
  $('viewmode').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === mode));
}
/* ---------- exit survey ---------- */
$('surveyBack').innerHTML = inline(ui.back);
$('surveyTitle').innerHTML = inline(survey.title);
$('question').innerHTML = inline(survey.question);
survey.answers.forEach((answer, index) => {
  const choice = document.createElement('button');
  const letter = 'ABCD'[index];
  choice.innerHTML = `<b>${letter}:</b> <span>${inline(answer)}</span>`;
  choice.onclick = () => {
    progress.finish();
    $('surveyFeedback').innerHTML = inline(letter === 'D' ? survey.correct : survey.incorrect);
    $('surveyFeedback').hidden = false;
    location.hash = '';
  };
  $('answers').append(choice);
});

/* ---------- screens ---------- */
function show() {
  const h = location.hash.slice(1);
  const playing = KEYS.includes(h);
  const surveying = h === 'survey' && progress.surveyReady;
  $('home').hidden = playing || surveying;
  $('play').hidden = !playing;
  $('survey').hidden = !surveying;
  if (playing || surveying) $('surveyFeedback').hidden = true;

  if (playing) {
    resetRound();
    cur = h;
    const level = progress.enter(cur);
    drafts = level?.drafts ?? {};
    build = Object.hasOwn(drafts, level?.active) ? drafts[level.active] : fresh();
    const A = ANIMALS[cur];
    $('pname').innerHTML = inline(A.name);
    $('eyebtn').innerHTML = inline(ui.eye(A.short));
    $('pintro').innerHTML = blocks(A.intro);
    syncMode();
    sync(build, A);
    if (level?.submission) showResults(A, level.submission, progress.surveyReady, true);
    queue();
  } else {
    resetRound();
    if (surveying) $('question').focus({preventScroll: true});
    else {
      renderCards();
      $('start').innerHTML = inline(home[progress.action]);
    }
  }
  scrollTo(0, 0);
  save();
}
$('back').onclick = $('surveyBack').onclick = () => {
  location.hash = '';
};
addEventListener('hashchange', show);
function save() {
  try {
    if (!KEYS.includes(location.hash.slice(1))) return;
    window.claude?.hot?.snapshot(() => ({
      cur,
      build,
      drafts,
      densityMax: DENSITY_MAX
    }));
  } catch (e) {}
}
function start(d) {
  if (d && d.cur && KEYS.includes(d.cur) && d.build) {
    cur = d.cur;
    // Older snapshots can include retired types or designs over the new budget.
    const saved = {...d.drafts, [d.build.type]: d.build};
    for (const [type, eye] of Object.entries(TYPES)) {
      const draft = saved[type];
      if (draft?.type !== type || !COLS[draft.col]) continue;
      const restored = { ...(eye.restore ? eye.restore(draft) : draft) };
      if (restored.density != null) {
        // Legacy pit drafts stored separate 0–10 rod and cone counts.
        const scale = draft.density == null ? RECEPTOR_MAX : (d.densityMax ?? RECEPTOR_MAX);
        restored.density = Math.round(restored.density * DENSITY_MAX / scale);
      }
      if (cost(restored) <= BUDGET) drafts[type] = { bio: 0, ...restored };
    }
    if (!progress.hasDesign(cur) && Object.hasOwn(drafts, d.build.type)) {
      progress.edit(cur, drafts[d.build.type], drafts);
    }
  }
  show();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
