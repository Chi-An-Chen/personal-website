import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

for (const locale of ['', 'zh/']) {
  const html = fs.readFileSync(`dist/${locale}index.html`, 'utf8');
  assert.ok(html.includes('data-intro="skip"'), 'No-JS fallback shows content');
  const bootstrap = html.match(/<script data-intro-bootstrap>(.*?)<\/script>/s)?.[1];
  assert.ok(bootstrap);
  for (const [name, hash, historical, seen, denied, expected] of [
    ['first visit', '', false, null, false, 'show'],
    ['return visit', '', false, '1', false, 'skip'],
    ['deep link', '#contact', false, null, false, 'skip'],
    ['history return', '', true, null, false, 'skip'],
    ['storage denied', '', false, null, true, 'show'],
  ]) {
    const document = {documentElement: {dataset: {intro:'skip'}}};
    let load;
    vm.runInNewContext(bootstrap, {document, location:{hash},
      window:{addEventListener(type,fn){if(type==='load')load=fn;}},
      performance:{getEntriesByType:()=>[{type:historical?'back_forward':'navigate'}]},
      matchMedia:()=>({matches:true}),
      sessionStorage:{getItem(){if(denied)throw new Error('denied');return seen;}}});
    assert.equal(document.documentElement.dataset.intro, expected, name);
    document.getElementById=()=>({hasAttribute:()=>true});
    load();
    assert.equal(document.documentElement.dataset.intro,expected,'Ready intro waits for a gesture');
    document.getElementById=()=>null;
    load();
    assert.equal(document.documentElement.dataset.intro,'skip','A failed home module cannot lock the page');
  }
  assert.ok(html.includes('id="opening"'));
  assert.ok(html.includes(locale ? "從一個問題開始" : "It starts with <em>a question</em>"));
  assert.equal((html.match(/role="switch"/g) || []).length,1);
  assert.ok(html.includes('class="period"'));
  assert.ok(html.includes('class="hyphen-knob"'));
  assert.ok(html.includes('class="replay-intro"'));
  const hero = html.match(/<section class="hero"[^>]*>(.*?)<\/section>/s)[1];
  const statements = [...hero.matchAll(/class="profile"[^>]*>\s*<p>(.*?)<\/p>/gs)]
    .map(([, line]) => line.replace(/<[^>]*>/g, ''));
  assert.deepEqual(statements, locale ? [
    '我設計實驗，探究 AI 如何運作。',
    '我從人們的工作方式出發，設計 AI 系統。',
  ] : [
    'I design experiments to understand how AI works.',
    'I build AI systems around how people work.',
  ]);
  assert.doesNotMatch(hero, /project-links|#detail-|All 5 projects|全部 5 個專案/);
  assert.match(hero, /class="index-down" href="#exhibition-title" aria-label="[^"]+"/);
  assert.equal((html.match(/href="[^"]*work\/#detail-/g) || []).length, 5);
  for (const page of ['experience','achievements','work','about','resume']) {
    const source = fs.readFileSync(`dist/${locale}${page}/index.html`, 'utf8');
    assert.ok(!source.includes('id="opening"'));
    assert.ok(!source.includes('data-intro-bootstrap'));
  }
}
console.log('Both locales: first entry, revisit, deep link, full animation, history return, storage denial, and subpages passed.');

globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { readyState: 'interactive', hidden: false, prerendering: false });
globalThis.matchMedia = () => Object.assign(new EventTarget(), { matches: false });
const frames = new Map(), timers = new Map();
let clock = 0;
globalThis.setTimeout = (callback, ms) => { timers.set(++nextFrame, { at: clock + ms, callback }); return nextFrame; };
globalThis.clearTimeout = id => timers.delete(id);
let nextFrame = 0;
globalThis.requestAnimationFrame = run => { frames.set(++nextFrame, run); return nextFrame; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const { afterPagePresentation } = await import('../dist/assets/motion.js');
async function paint(time) {
  clock = time;
  for (const [id, timer] of timers) if (timer.at <= time) { timers.delete(id); timer.callback(); }
  const callbacks = [...frames.values()]; frames.clear();
  callbacks.forEach(callback => callback(time));
  await Promise.resolve();
}
let started = 0;
afterPagePresentation().then(() => started++);
await paint(1000);
assert.equal(started, 0, 'Fetching modules or fonts cannot start the entrance before pageshow');
window.dispatchEvent(new Event('pageshow'));
await paint(1050);
document.hidden = true; document.dispatchEvent(new Event('visibilitychange'));
await paint(8000);
assert.equal(started, 0);
document.hidden = false; document.dispatchEvent(new Event('visibilitychange'));
await paint(9000); await paint(9050);
assert.equal(started, 0, 'Time in the background is excluded');
await paint(9112);
assert.equal(started, 1, 'Playback starts after visible frames');
window.dispatchEvent(new Event('pageshow'));
assert.equal(frames.size, 0, 'A restored page does not start another entrance');
document.readyState = 'complete';
document.prerendering = true;
afterPagePresentation().then(() => started++);
await paint(9500);
assert.equal(started, 1);
document.prerendering = false; document.dispatchEvent(new Event('prerenderingchange'));
await paint(9600);
window.dispatchEvent(new Event('pagehide'));
await paint(10000);
assert.equal(started, 1);
window.dispatchEvent(new Event('pageshow'));
await paint(10010); await paint(10120);
assert.equal(started, 2, 'A late module or a suspended initial load starts when actually presented');
console.log('Presentation timing: cold load, visible frames, background activation, prerender and history restoration passed.');
