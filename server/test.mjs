import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from './store.mjs';
import { gameServer } from './http.mjs';
import cat from '../animals/cat.js';
import dragon from '../animals/dragonfish.js';

test('aggregate events, deduplicate retries, validate and reopen', t => {
  const dir = mkdtempSync(join(tmpdir(), 'eye-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'test.sqlite');
  const db = openStore(file);
  const attempt = {id:'a'.repeat(32), animal:'cat', design:cat.real};
  assert(db.record(attempt));
  assert(db.record(attempt));
  assert(db.record({...attempt, id:'b'.repeat(32)}));
  assert(!db.record({...attempt, design:{...cat.real,col:5}}));
  assert(!db.record({...attempt, animal:'unknown'}));
  assert(!db.record({...attempt, design:{type:'camera'}}));
  assert(!db.record({id:'c'.repeat(32),answer:'E'}));
  assert(db.record({id:'c'.repeat(32),answer:'D'}));
  assert(db.record({id:'d'.repeat(32),animal:'dragon',design:{...dragon.real,bio:0}}));
  db.close();
  const reopened = openStore(file);
  assert(reopened.record({id:'c'.repeat(32),answer:'D'}));
  const {animals,survey} = reopened.report();
  assert.equal(animals[0].attempts,2);
  assert.equal(animals[0].perfect,2);
  assert.equal(animals[0].mean_tokens,45);
  assert.equal(animals[1].mean_score,70);
  assert.equal(animals[1].passes,0);
  assert.deepEqual(survey.map(row => row.responses),[0,0,0,1]);
  reopened.close();
});

test('private database and write-only HTTP endpoint', async t => {
  const store = openStore(':memory:');
  const server = gameServer(store);
  await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
  t.after(() => {server.close();store.close();});
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.match(await (await fetch(base)).text(), /<body data-collection>/);
  for (const path of ['/.data/game.sqlite','/server/store.mjs','/api/events','/.git/config']) {
    assert.equal((await fetch(base+path)).status,404);
  }
  const post = body => fetch(base+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body});
  assert.equal((await post('x'.repeat(3000))).status,413);
  assert.equal((await post('bad')).status,400);
  assert.equal((await post(JSON.stringify({id:'a'.repeat(32),answer:'B'}))).status,204);
  assert.equal(store.report().survey[1].responses,1);
});

test('game records attempts and opens the external survey from home and results', async t => {
  const store = openStore(':memory:');
  const server = gameServer(store);
  await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
  t.after(() => {server.close();store.close();});
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const events = {}, nodes = {}, requests = [];
  function element() {
    return {
      style: {}, children: [], append(item) { this.children.push(item); },
      querySelectorAll: () => [], addEventListener() {}, setAttribute() {},
      focus() {}, scrollIntoView() {}
    };
  }
  const send = globalThis.fetch;
  const mocks = {
    fetch(path, options) {
      const request = send(new URL(path, base), options);
      requests.push(request);
      return request;
    },
    document: {
      body: {hasAttribute: () => true},
      getElementById: id => nodes[id] ??= element(),
      createElement: element, querySelector: element, querySelectorAll: () => []
    },
    window: {}, location: { hash: '' }, scrollTo() {}, requestAnimationFrame() {},
    addEventListener(key, fn) { events[key] = fn; }
  };
  for (const [key,value] of Object.entries(mocks)) {
    const original = globalThis[key];
    t.after(() => { globalThis[key] = original; });
    globalThis[key] = value;
  }
  await import('../main.js');
  for (const animal of ['cat','falcon','dragonfly','dragon']) {
    location.hash = '#' + animal;
    events.hashchange();
    nodes.test.onclick();
    nodes.tryreal.onclick();
    nodes.test.onclick();
  }
  const opened = [];
  window.open = (...args) => opened.push(args);
  const form = ['https://docs.google.com/forms/d/e/1FAIpQLSf57ESzdJT2dAnwW_cvDoVvxnc9bRAiYUG6IEFMnCtfti6Qbw/viewform', '_blank', 'noopener,noreferrer'];
  nodes.back.onclick();
  events.hashchange();
  assert.equal(nodes.start.innerHTML, 'Take exit survey');
  nodes.start.onclick();
  assert.deepEqual(opened, [form]);
  assert.equal(nodes.start.innerHTML, 'Play again');

  location.hash = '#dragon';
  events.hashchange();
  nodes.next.onclick();
  assert.deepEqual(opened, [form, form]);
  assert.equal(location.hash, '');
  events.hashchange();
  assert.equal(nodes.home.hidden, false);
  assert.equal(nodes.play.hidden, true);
  assert.equal(nodes.start.innerHTML, 'Play again');
  assert.equal(requests.length, 4);
  for (const response of await Promise.all(requests)) assert.equal(response.status,204);
  assert.deepEqual(store.report().animals.map(row => row.attempts), [1,1,1,1]);
  assert.deepEqual(store.report().survey.map(row => row.responses), [0,0,0,0]);
});
