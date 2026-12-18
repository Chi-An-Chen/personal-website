import assert from 'node:assert/strict';
import { workPage } from '../src/templates/work.mjs';
import { projects, copy } from '../src/data/content.mjs';
import { projectEvidence } from '../src/data/professional-content.mjs';

for (const l of ['en', 'zh']) {
  const t = value => typeof value === 'object' ? value[l] : value;
  const path = l === 'zh' ? '/personal-website/zh/' : '/personal-website/';
  const html = workPage({ l, c: copy[l], t, path });
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
  assert.equal((html.match(/class="project-open"/g) ?? []).length, 5);
  assert.equal((html.match(/class="project-study /g) ?? []).length, 5);
  assert.ok(ids.includes('format-rationale') && ids.includes('format-label'));
  for (const [index, { id }] of projects.entries()) {
    const article = html.split(`id="detail-${id}"`)[1].split('</article>')[0];
    assert.ok(article.includes(`data-next-project="${projects[(index + 1) % projects.length].id}"`));
    assert.ok(article.includes(`href="${path}resume/#`));
    const evidence = projectEvidence[id];
    if (evidence.status) assert.ok(article.includes(t(evidence.status)));
    for (const role of evidence.experience) assert.ok(article.includes(`href="${path}experience/#role-${role}"`));
    const options = [...article.matchAll(/<input type="radio" name="([^"]+)" id="([^"]+)" value="([^"]+)"( checked)?>/g)];
    assert.ok(options.length >= 2);
    assert.equal(new Set(options.map(match => match[1])).size, 1);
    assert.equal(options.filter(match => match[4]).length, 1);
    for (const [, , key, value] of options) {
      assert.ok(article.includes(`<label for="${key}">`));
      assert.ok(article.includes(`data-scene="${value}"`));
    }
  }
}

class Events {
  listeners = new Map();
  addEventListener(type, listener, options = {}) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    options.signal?.addEventListener('abort', () => this.listeners.get(type).delete(listener), { once: true });
  }
  emit(type, event = {}) { [...(this.listeners.get(type) || [])].forEach(listener => listener(event)); }
  count(type) { return this.listeners.get(type)?.size || 0; }
}
const preferences = new Map();
globalThis.matchMedia = query => {
  if (!preferences.has(query)) {
    const media = new Events();
    media.matches = false;
    media.change = matches => { media.matches = matches; media.emit('change', { matches }); };
    preferences.set(query, media);
  }
  return preferences.get(query);
};
const frames = new Map();
let nextFrame = 0;
globalThis.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const flush = () => {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback());
  assert.equal(frames.size, 0, 'Progress has no permanent animation loop');
};
const calls = [];
function element(selector) {
  return Object.assign(new Events(), {
    selector, style: {}, isConnected: true, singles: new Map(), multiples: new Map(),
    querySelector(query) { return this.singles.get(query) || null; },
    querySelectorAll(query) { return this.multiples.get(query) || []; },
    animate(keyframes, options) {
      const animation = { element: this, keyframes, options, canceled: false, cancel() { this.canceled = true; } };
      calls.push(animation);
      return animation;
    },
  });
}
function createClone() {
  const clone = element('.project-detail');
  for (const selector of ['.detail-name', '.detail-source', '.detail-question', '.detail-contribution']) {
    clone.singles.set(selector, element(selector));
  }
  const sections = Array.from({ length: 4 }, () => element('.detail-section'));
  const methods = element('.method-list');
  const items = Array.from({ length: 7 }, () => element('li'));
  methods.multiples.set('li', items);
  sections[3].singles.set('.method-list', methods);
  sections[3].singles.set('h4', element('h4'));
  const study = element('.project-study');
  const control = Object.assign(element('input:checked'), { value: 'rationale' });
  const label = element('label output');
  const rationale = element('rationale output');
  const capsule = element('.study-capsule');
  const shortLabel = element('label alone');
  const longLabel = element('label below rationale');
  shortLabel.getBoundingClientRect = () => ({ top: 500 });
  longLabel.getBoundingClientRect = () => ({ top: 592 });
  label.singles.set('.output-label', shortLabel);
  rationale.singles.set('.output-label', longLabel);
  rationale.singles.set('.rationale-lines', element('.rationale-lines'));
  study.singles.set('input:checked', control);
  study.singles.set('.study-capsule', capsule);
  study.singles.set('[data-scene="rationale"]', rationale);
  study.singles.set('[data-scene="label"]', label);
  const paths = Array.from({ length: 3 }, () => element('.study-trace'));
  rationale.multiples.set('.study-trace', paths);
  clone.singles.set('.project-study', study);
  clone.multiples.set('.detail-section', sections);
  return { clone, sections, study, control, label, rationale, shortLabel, longLabel, capsule, paths, items };
}
const observers = [];
class Observer {
  targets = new Set();
  constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
  observe(target) { this.targets.add(target); }
  unobserve(target) { this.targets.delete(target); }
  disconnect() { this.disconnected = true; this.targets.clear(); }
  emit(targets, isIntersecting = true) { this.callback(targets.map(target => ({ target, isIntersecting }))); }
}
const resizeObservers = [];
class Resize {
  targets = new Set();
  constructor(callback) { this.callback = callback; resizeObservers.push(this); }
  observe(target) { this.targets.add(target); }
  disconnect() { this.disconnected = true; this.targets.clear(); }
}
globalThis.IntersectionObserver = Observer;
globalThis.ResizeObserver = Resize;
globalThis.window = new Events();
window.IntersectionObserver = Observer;
window.ResizeObserver = Resize;
globalThis.document = new Events();
document.hidden = false;
const progress = element('.reading-progress > span');
const dialog = Object.assign(new Events(), {
  open: true, scrollTop: 0, scrollHeight: 2000, clientHeight: 600,
  querySelector() { return progress; },
});

const { initProjectDetailMotion } = await import('../dist/assets/detail-motion.js');
const compact = matchMedia('(max-width: 800px), (pointer: coarse)');
const systemPreference = matchMedia('(prefers-reduced-motion: reduce)');
const initialListeners = systemPreference.count('change');
const first = createClone();
const cleanup = initProjectDetailMotion(dialog, first.clone);
assert.equal(progress.style.transform, 'scaleX(0)');
assert.equal(calls.length, 4, 'Only the introductory layers animate immediately');
const intro = calls.map(({ options, keyframes }) => ({ options, keyframes }));
assert.ok(intro.every(({ keyframes }) => keyframes.at(-1).opacity === 1));
assert.equal(observers.at(-1).options.root, dialog, 'Content intersections use the dialog scrollport');
assert.equal(observers.at(-1).targets.size, 5);
assert.equal(dialog.count('scroll'), 1);
assert.equal(resizeObservers.at(-1).targets.size, 2);

for (const [scrollTop, expected] of [[700, '.5'], [-30, '0'], [1700, '1']]) {
  dialog.scrollTop = scrollTop;
  dialog.emit('scroll');
  dialog.emit('scroll');
  assert.equal(frames.size, 1);
  flush();
  assert.equal(progress.style.transform, `scaleX(${Number(expected)})`);
}
dialog.scrollHeight = dialog.clientHeight;
window.emit('resize');
flush();
assert.equal(progress.style.transform, 'scaleX(1)', 'Non-scrollable content is fully read');
assert.equal(Number(progress.style.opacity), 0, 'A short detail has no progress bar');
dialog.scrollHeight = 2000;
dialog.scrollTop = 350;
resizeObservers.at(-1).callback();
flush();
assert.equal(progress.style.transform, 'scaleX(0.25)');
assert.equal(Number(progress.style.opacity), 1);

const initialObserver = observers.at(-1);
initialObserver.emit(first.sections.slice(0, 3));
const sectionCalls = calls.slice(-3);
assert.deepEqual(sectionCalls.map(call => call.options.delay), [0, 60, 120]);
assert.ok(sectionCalls.every(call => call.options.duration === 550 && call.keyframes[0].translate === '0 16px'));
const beforeRepeat = calls.length;
initialObserver.emit(first.sections.slice(0, 3));
assert.equal(calls.length, beforeRepeat, 'A section plays only once per opening');
initialObserver.emit([first.sections[3]]);
const methodCalls = first.items.map(item => calls.find(call => call.element === item));
assert.deepEqual(methodCalls.map(call => call.options.delay), [0, 0, 0, 60, 60, 60, 120]);
assert.ok(!calls.some(call => call.element === first.sections[3]), 'Method groups avoid a second moving parent');

dialog.emit('scroll');
const staleFrame = [...frames.values()][0];
document.hidden = true;
document.emit('visibilitychange');
assert.equal(frames.size, 0);
assert.equal(dialog.count('scroll'), 0);
assert.equal(first.study.count('change'), 0);
assert.ok(initialObserver.disconnected);
assert.ok(resizeObservers.at(-1).disconnected);
assert.ok(calls.every(call => call.canceled), 'Suspending releases all presentation fills');
const hiddenCount = calls.length;
initialObserver.emit([first.study]);
first.study.emit('change');
assert.equal(calls.length, hiddenCount);
const hiddenProgress = progress.style.transform;
staleFrame();
assert.equal(progress.style.transform, hiddenProgress);
document.hidden = false;
document.emit('visibilitychange');
assert.equal(calls.length, hiddenCount, 'Restoring a tab does not replay the title');
assert.deepEqual([...observers.at(-1).targets], [first.study]);
observers.at(-1).emit([first.study]);
const sample = calls.slice(hiddenCount);
assert.deepEqual(sample.map(({ element }) => element), [first.rationale, first.capsule, ...first.paths]);
assert.deepEqual(sample.slice(-3).map(call => call.options.delay), [60, 125, 190]);
assert.ok(sample.slice(-3).every(call => call.keyframes.at(-1).strokeDashoffset === '0'));
assert.ok(!calls.some(call => call.element === first.control), 'CROP controls remain immediately available');
first.control.value = 'label';
first.study.emit('change');
assert.ok(sample.every(call => call.canceled), 'The previous drawing stops on selection');
assert.deepEqual(calls.slice(-2).map(call => call.element), [first.shortLabel, first.capsule]);
assert.equal(calls.at(-2).keyframes[0].translate, '0 92px', 'The shared class moves from its prior position');
first.control.value = 'rationale';
first.study.emit('change');
assert.equal(calls.find(call => call.element === first.longLabel).keyframes[0].translate, '0 -92px');
observers.at(-1).emit([first.study], false);
assert.ok(calls.every(call => call.canceled), 'The drawing stops when the study scrolls out of sight');
const beforeReentry = calls.length;
observers.at(-1).emit([first.study]);
assert.equal(calls.length, beforeReentry);
dialog.scrollTop = 700;
dialog.emit('scroll');
flush();
assert.equal(progress.style.transform, 'scaleX(0.5)');
window.emit('pagehide');
assert.equal(dialog.count('scroll'), 0);
const cachedCount = observers.length;
compact.change(true);
assert.equal(observers.length, cachedCount);
window.emit('pageshow', { persisted: true });
assert.equal(dialog.count('scroll'), 1);
assert.equal(first.study.count('change'), 1);
assert.equal(calls.length, beforeReentry, 'Restoring a cached page does not replay the sample');

cleanup();
assert.equal(dialog.count('scroll'), 0);
assert.equal(window.count('resize'), 0);
assert.equal(window.count('pagehide'), 0);
assert.equal(window.count('pageshow'), 0);
assert.equal(document.count('visibilitychange'), 0);
assert.equal(first.study.count('change'), 0);
assert.equal(systemPreference.count('change'), initialListeners);
assert.equal(compact.count('change'), 0);

const second = createClone();
systemPreference.change(true);
const mobileStart = calls.length;
const cleanupSecond = initProjectDetailMotion(dialog, second.clone);
assert.deepEqual(calls.slice(mobileStart).map(({ options, keyframes }) => ({ options, keyframes })), intro,
  'The complete entrance also runs on phones and under the system motion preference');
observers.at(-1).emit([...second.sections, second.study]);
assert.equal(calls.find(call => call.element === second.sections[0]).keyframes[0].translate, '0 16px');
assert.equal(calls.find(call => call.element === second.paths[0]).options.duration, 820);
const repeatCount = calls.length;
cleanup();
initialObserver.emit([first.study]);
first.study.emit('change');
staleFrame();
assert.equal(calls.length, repeatCount, 'Old openings cannot animate the new clone');
assert.equal(dialog.count('scroll'), 1, 'Old cleanup cannot detach the new opening');
cleanupSecond();
systemPreference.change(false);

delete window.IntersectionObserver;
delete window.ResizeObserver;
const unsupported = createClone();
[...unsupported.clone.singles.values(), ...unsupported.sections, unsupported.rationale, unsupported.capsule, ...unsupported.paths]
  .forEach(node => { node.animate = undefined; });
const fallbackStart = calls.length;
const cleanupFallback = initProjectDetailMotion(dialog, unsupported.clone);
unsupported.study.emit('change');
assert.equal(calls.length, fallbackStart, 'Unsupported APIs leave content in its readable CSS state');
cleanupFallback();
assert.equal(frames.size, 0);
console.log('Detail motion: both locales, project links, progress, reveals, native study controls, suspension, mobile and fallbacks passed.');
