import assert from 'node:assert/strict';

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
  return {
    selector, style: {}, isConnected: true, singles: new Map(), multiples: new Map(),
    matches(query) { return query === selector; },
    querySelector(query) { return this.singles.get(query) || null; },
    querySelectorAll(query) { return this.multiples.get(query) || []; },
    animate(keyframes, options) {
      const animation = { element: this, keyframes, options, canceled: false, cancel() { this.canceled = true; } };
      calls.push(animation);
      return animation;
    }
  };
}
function createClone() {
  const clone = element('.project-detail');
  ['.detail-intro .eyebrow', '.detail-intro .detail-name', '.detail-intro h2', '.detail-art'].forEach(selector => clone.singles.set(selector, element(selector)));
  const sections = Array.from({ length: 4 }, () => element('.detail-section'));
  const methods = element('.method-list');
  const items = Array.from({ length: 7 }, () => element('li'));
  methods.multiples.set('li', items);
  sections[3].singles.set('.method-list', methods);
  sections[3].singles.set('h3', element('h3'));
  const crop = element('.crop-method');
  const signals = Array.from({ length: 3 }, () => element('.signal'));
  crop.multiples.set('.supervision-signals > div', signals);
  ['.signal-merge', '.crop-model', '.model-stem', '.inference-formats'].forEach(selector => crop.singles.set(selector, element(selector)));
  clone.multiples.set('.detail-section,.crop-method', [...sections, crop]);
  return { clone, sections, crop, items, signals };
}
const observers = [];
class Observer {
  targets = new Set();
  constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
  observe(target) { this.targets.add(target); }
  unobserve(target) { this.targets.delete(target); }
  disconnect() { this.disconnected = true; this.targets.clear(); }
  emit(targets) { this.callback(targets.map(target => ({ target, isIntersecting: true }))); }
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
globalThis.getComputedStyle = () => ({ opacity: '.3' });
const progress = element('.reading-progress > span');
const dialog = new Events();
Object.assign(dialog, {
  open: true, scrollTop: 0, scrollHeight: 2000, clientHeight: 600,
  querySelector() { return progress; }
});

const { initProjectDetailMotion } = await import('../dist/assets/detail-motion.js');
const { reduced } = await import('../dist/assets/motion.js?v=20');
const baseReducedListeners = reduced.count('change');
const first = createClone();
const cleanup = initProjectDetailMotion(dialog, first.clone);
const compact = [...preferences.entries()].find(([query]) => query.includes('max-width: 800px'))[1];
assert.equal(progress.style.transform, 'scaleX(0)');
assert.equal(calls.length, 4, 'Only the introductory layers animate immediately');
assert.equal(calls.at(-1).options.duration, 800);
assert.equal(calls.at(-1).keyframes[1].opacity, '.3', 'Art finishes at its CSS opacity without a post-animation jump');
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
dialog.scrollHeight = 2000;
dialog.scrollTop = 350;
resizeObservers.at(-1).callback();
flush();
assert.equal(progress.style.transform, 'scaleX(0.25)');

const initialObserver = observers.at(-1);
initialObserver.emit(first.sections.slice(0, 3));
const sectionCalls = calls.slice(-3);
assert.deepEqual(sectionCalls.map(call => call.options.delay), [0, 60, 120]);
assert.ok(sectionCalls.every(call => call.options.duration === 650 && call.keyframes[0].translate === '0 32px'));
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
assert.ok(initialObserver.disconnected);
assert.ok(resizeObservers.at(-1).disconnected);
assert.ok(calls.every(call => call.canceled), 'Suspending releases all presentation fills');
const hiddenCount = calls.length;
initialObserver.emit([first.crop]);
assert.equal(calls.length, hiddenCount);
const hiddenProgress = progress.style.transform;
staleFrame();
assert.equal(progress.style.transform, hiddenProgress);
document.hidden = false;
document.emit('visibilitychange');
assert.equal(calls.length, hiddenCount, 'Restoring a tab does not replay the title');
assert.deepEqual([...observers.at(-1).targets], [first.crop]);
observers.at(-1).emit([first.crop]);
assert.equal(calls.length, hiddenCount + 6);
assert.ok(!calls.some(call => call.element === first.crop.querySelector('.inference-formats')), 'CROP controls remain immediately available');
reduced.change(true);
assert.ok(calls.every(call => call.canceled));
assert.equal(dialog.count('scroll'), 1, 'Reduced motion retains functional progress updates');
dialog.scrollTop = 700;
dialog.emit('scroll');
flush();
assert.equal(progress.style.transform, 'scaleX(0.5)');
reduced.change(false);
assert.equal(observers.at(-1).targets.size, 0, 'Preference changes preserve the seen sections');
window.emit('pagehide');
assert.equal(dialog.count('scroll'), 0);
const cachedCount = observers.length;
compact.change(true);
assert.equal(observers.length, cachedCount);
window.emit('pageshow', { persisted: true });
assert.equal(dialog.count('scroll'), 1);

cleanup();
assert.equal(dialog.count('scroll'), 0);
assert.equal(window.count('resize'), 0);
assert.equal(window.count('pagehide'), 0);
assert.equal(window.count('pageshow'), 0);
assert.equal(document.count('visibilitychange'), 0);
assert.equal(reduced.count('change'), baseReducedListeners);
assert.equal(compact.count('change'), 0);
const second = createClone();
const mobileStart = calls.length;
const cleanupSecond = initProjectDetailMotion(dialog, second.clone);
observers.at(-1).emit([...second.sections, second.crop]);
calls.slice(mobileStart).forEach(call => assert.ok(call.options.duration + call.options.delay <= 500, 'Mobile timing includes all delay'));
assert.equal(calls.find(call => call.element === second.sections[0]).keyframes[0].translate, '0 16px');
assert.equal(calls.find(call => call.element === second.clone.querySelector('.detail-intro h2')).keyframes[0].translate, '0 16px');
const repeatCount = calls.length;
cleanup();
initialObserver.emit([first.crop]);
staleFrame();
assert.equal(calls.length, repeatCount, 'Old openings cannot animate the new clone');
assert.equal(dialog.count('scroll'), 1, 'Old cleanup cannot detach the new opening');
cleanupSecond();

reduced.change(true);
const reducedStart = calls.length;
const cleanupReduced = initProjectDetailMotion(dialog, createClone().clone);
assert.equal(calls.length, reducedStart);
assert.equal(progress.style.transform, 'scaleX(0.5)');
cleanupReduced();
reduced.change(false);
delete window.IntersectionObserver;
delete window.ResizeObserver;
const unsupported = createClone();
[...unsupported.clone.singles.values(), ...unsupported.sections].forEach(node => { node.animate = undefined; });
const fallbackStart = calls.length;
const cleanupFallback = initProjectDetailMotion(dialog, unsupported.clone);
assert.equal(calls.length, fallbackStart, 'Unsupported APIs leave content in its readable CSS state');
cleanupFallback();
assert.equal(frames.size, 0);
console.log('Detail motion: progress clamps, dialog-root reveals, grouped methods, CROP control isolation, cleanup, repeated openings, reduced motion, mobile, and fallbacks passed.');
