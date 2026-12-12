import assert from 'node:assert/strict';

class Events {
  listeners = new Map();
  addEventListener(type, listener, options = {}) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    options.signal?.addEventListener('abort', () => this.removeEventListener(type, listener), { once: true });
  }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  emit(type, event = {}) { [...(this.listeners.get(type) || [])].forEach(listener => listener(event)); }
  count(type) { return this.listeners.get(type)?.size || 0; }
}

const preferences = new Map();
globalThis.matchMedia = query => {
  if (!preferences.has(query)) {
    const media = new Events();
    media.matches = !query.includes('prefers-reduced-motion');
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
  assert.equal(frames.size, 0, 'Drawing never starts a permanent animation loop');
};
const observers = [];
class Observer {
  targets = new Set();
  constructor(callback) { this.callback = callback; observers.push(this); }
  observe(target) { this.targets.add(target); }
  disconnect() { this.disconnected = true; this.targets.clear(); }
  emit(entries) { this.callback(entries.map(([target, isIntersecting]) => ({ target, isIntersecting }))); }
}
globalThis.IntersectionObserver = Observer;
globalThis.window = new Events();
window.IntersectionObserver = Observer;
globalThis.innerHeight = 800;

const element = (top, height) => ({
  rect: { top, height },
  dataset: {},
  classList: new Set(),
  style: {
    values: new Map(),
    setProperty(name, value) { this.values.set(name, value); },
    removeProperty(name) { this.values.delete(name); }
  },
  getBoundingClientRect() { return { ...this.rect, bottom: this.rect.top + this.rect.height }; }
});
const exhibition = element(900, 2000);
const hero = element(0, 800);
const depth = element(0, 800);
exhibition.classList.remove = exhibition.classList.delete;
depth.closest = () => hero;
const elements = new Map([['.exhibition', exhibition], ['.hero-depth', depth]]);
globalThis.document = new Events();
document.hidden = false;
document.querySelector = selector => elements.get(selector) || null;

const { initExhibition, stageProgress, reduced } = await import('../dist/assets/motion.js');
assert.equal(stageProgress(900, 2000, 800), 0);
assert.equal(stageProgress(0, 2000, 800), 0);
assert.equal(stageProgress(-300, 2000, 800), .25);
assert.equal(stageProgress(-540, 2000, 800), .45);
assert.equal(stageProgress(-600, 2000, 800), .5);
assert.equal(stageProgress(-660, 2000, 800), .55);
assert.equal(stageProgress(-1200, 2000, 800), 1);
assert.equal(stageProgress(-3000, 2000, 800), 1);
assert.equal(stageProgress(20, 400, 800), 0);
assert.equal(stageProgress(-20, 400, 800), 1);
assert.equal(stageProgress(0, 800, 800), 0);

const baseReducedListeners = reduced.count('change');
const dispose = initExhibition();
const desktop = [...preferences.entries()].find(([query]) => query.includes('min-width: 1000px'))[1];
assert.ok(exhibition.classList.has('is-enhanced'));
assert.equal(exhibition.dataset.scene, 'crop');
assert.equal(depth.style.values.get('--hero-shift'), '0px');
assert.equal(window.count('scroll'), 0, 'IntersectionObserver controls the scroll subscription');
const initialObserver = observers.at(-1);
initialObserver.emit([[exhibition, false], [hero, true]]);
assert.equal(window.count('scroll'), 1);
flush();
window.emit('scroll');
window.emit('scroll');
window.emit('scroll');
assert.equal(frames.size, 1, 'Both decorations share one scheduled frame');
flush();

exhibition.rect.top = -600;
hero.rect.top = -400;
initialObserver.emit([[exhibition, true], [hero, true]]);
flush();
assert.equal(exhibition.dataset.scene, 'retrieval');
assert.equal(exhibition.style.values.get('--exhibit-progress'), '0.5');
assert.equal(depth.style.values.get('--hero-shift'), '24px');
hero.rect.top = -1200;
window.emit('scroll');
flush();
assert.equal(depth.style.values.get('--hero-shift'), '48px');
window.emit('scroll');
initialObserver.emit([[exhibition, false], [hero, false]]);
assert.equal(window.count('scroll'), 0, 'Off-screen visuals remove their scroll listener');
assert.equal(frames.size, 0, 'Off-screen visuals cancel pending work');

initialObserver.emit([[exhibition, true]]);
assert.equal(frames.size, 1);
reduced.change(true);
assert.ok(initialObserver.disconnected);
assert.equal(frames.size, 0);
assert.equal(window.count('scroll'), 0);
assert.ok(!exhibition.classList.has('is-enhanced'));
assert.equal(exhibition.dataset.scene, undefined);
assert.equal(exhibition.style.values.size, 0);
assert.equal(depth.style.values.size, 0);
initialObserver.emit([[exhibition, true]]);
assert.equal(frames.size, 0, 'Queued callbacks from a disconnected observer stay inert');

reduced.change(false);
assert.ok(exhibition.classList.has('is-enhanced'));
assert.equal(exhibition.dataset.scene, 'retrieval', 'Restored positions paint without waiting for a scroll');
desktop.change(false);
assert.ok(!exhibition.classList.has('is-enhanced'));
hero.rect.top = -400;
observers.at(-1).emit([[hero, true]]);
flush();
assert.equal(depth.style.values.get('--hero-shift'), '12px', 'Touch scroll moves the hero without pinning the chapters');
assert.ok(!observers.at(-1).targets.has(exhibition));
desktop.change(true);
assert.ok(exhibition.classList.has('is-enhanced'));
const beforeResize = observers.at(-1);
window.emit('resize');
assert.ok(beforeResize.disconnected);
assert.notEqual(observers.at(-1), beforeResize);

const beforeHidden = observers.at(-1);
beforeHidden.emit([[exhibition, true]]);
assert.equal(frames.size, 1);
const hiddenScene = exhibition.dataset.scene;
const hiddenProgress = exhibition.style.values.get('--exhibit-progress');
document.hidden = true;
document.emit('visibilitychange');
assert.ok(exhibition.classList.has('is-enhanced'), 'Hidden pages preserve their layout');
assert.equal(exhibition.dataset.scene, hiddenScene);
assert.equal(exhibition.style.values.get('--exhibit-progress'), hiddenProgress);
assert.ok(beforeHidden.disconnected);
assert.equal(window.count('scroll'), 0);
assert.equal(frames.size, 0);
beforeHidden.emit([[exhibition, true]]);
assert.equal(frames.size, 0);
document.hidden = false;
document.emit('visibilitychange');
assert.ok(exhibition.classList.has('is-enhanced'));
assert.equal(exhibition.dataset.scene, hiddenScene, 'Resuming keeps the current scene');
assert.notEqual(observers.at(-1), beforeHidden);
document.hidden = true;
document.emit('visibilitychange');
reduced.change(true);
assert.ok(!exhibition.classList.has('is-enhanced'), 'Preference changes still reset a suspended page');
reduced.change(false);
assert.ok(!exhibition.classList.has('is-enhanced'));
document.hidden = false;
document.emit('visibilitychange');
assert.ok(exhibition.classList.has('is-enhanced'));
window.emit('pagehide');
assert.ok(exhibition.classList.has('is-enhanced'), 'Page cache suspension also preserves layout');
assert.ok(observers.at(-1).disconnected);
window.emit('pageshow', { persisted: true });
assert.ok(exhibition.classList.has('is-enhanced'));

dispose();
assert.equal(window.count('scroll'), 0);
assert.equal(window.count('resize'), 0);
assert.equal(window.count('pagehide'), 0);
assert.equal(window.count('pageshow'), 0);
assert.equal(document.count('visibilitychange'), 0);
assert.equal(reduced.count('change'), baseReducedListeners);
assert.equal(desktop.count('change'), 0);
assert.ok(!exhibition.classList.has('is-enhanced'));

delete window.IntersectionObserver;
const disposeFallback = initExhibition();
assert.ok(!exhibition.classList.has('is-enhanced'), 'Unsupported browsers retain static content');
assert.equal(window.count('scroll'), 0);
disposeFallback();
elements.clear();
const observerCount = observers.length;
initExhibition()();
assert.equal(observers.length, observerCount, 'Other pages add no observers');
console.log('Exhibition: progress clamps, shared frames, visibility, live preferences, resize, bfcache, cleanup, and static fallback passed.');
