import assert from 'node:assert/strict';
import { initAmbientMotion } from '../dist/assets/ambient-motion.js';

class Events {
  listeners = new Map();
  addEventListener(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(callback);
  }
  removeEventListener(type, callback) { this.listeners.get(type)?.delete(callback); }
  emit(type, event = {}) { [...(this.listeners.get(type) || [])].forEach(callback => callback(event)); }
  count() { return [...this.listeners.values()].reduce((total, listeners) => total + listeners.size, 0); }
}
function element() {
  const node = new Events();
  node.classList = new Set();
  node.classList.contains = node.classList.has;
  node.classList.remove = node.classList.delete;
  node.style = {
    values: new Map(),
    setProperty(key, value) { this.values.set(key, value); },
    removeProperty(key) { this.values.delete(key); delete this[key]; }
  };
  node.rect = { left: 100, top: 100, width: 600, height: 400 };
  node.getBoundingClientRect = () => ({ ...node.rect, right: node.rect.left + node.rect.width, bottom: node.rect.top + node.rect.height });
  return node;
}
const preferences = new Map();
globalThis.matchMedia = query => {
  if (!preferences.has(query)) {
    const media = new Events();
    media.matches = !query.includes('prefers-reduced-motion');
    media.change = value => { media.matches = value; media.emit('change'); };
    preferences.set(query, media);
  }
  return preferences.get(query);
};
const frames = new Map();
let nextFrame = 0, time = 0;
globalThis.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const tick = () => {
  time += 16;
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback(time));
};
const settle = () => {
  for (let step = 0; frames.size && step < 100; step++) tick();
  assert.equal(frames.size, 0, 'An idle pointer stops requesting frames');
};
globalThis.document = new Events();
globalThis.window = new Events();
window.innerHeight = 800;
window.scrollY = 0;
document.documentElement = { scrollHeight: 3200 };
document.body = { dataset: { page: 'work' } };
document.hidden = false;
const atmosphere = element(), pageGlow = element(), dialogGlow = element(), scenery = element(), dialog = element();
const dialogAmbience = element(), topbar = { offsetHeight: 60 }, content = { offsetHeight: 1400 };
dialogAmbience.querySelector = selector => selector === '.dialog-glow' ? dialogGlow : null;
dialog.open = false;
dialog.clientLeft = 2;
dialog.clientTop = 3;
dialog.clientHeight = 400;
dialog.scrollLeft = 0;
dialog.scrollTop = 120;
dialog.animations = [];
dialog.getAnimations = () => dialog.animations;
dialog.querySelector = selector => ({ ':scope > .dialog-ambience': dialogAmbience, '.dialog-topbar': topbar, '.dialog-content': content })[selector] || null;
Object.defineProperty(dialog, 'scrollHeight', { get() { throw new Error('Clip sizing must not depend on overflow from the glow itself'); } });
const nodes = new Map([
  ['body > .site-atmosphere', atmosphere], ['body > .global-glow', pageGlow],
  ['#project-dialog', dialog], ['.page-scenery', scenery]
]);
document.querySelector = selector => nodes.get(selector) || null;
const move = (x, y, pointerType = 'mouse') => document.emit('pointermove', { clientX: x, clientY: y, pointerType });
const visible = node => node.classList.has('is-visible');
const assertHidden = () => { assert.ok(!visible(pageGlow)); assert.ok(!visible(dialogGlow)); };
const ambient = initAmbientMotion();
const reduced = [...preferences.entries()].find(([query]) => query.includes('prefers-reduced-motion'))[1];
const desktop = [...preferences.entries()].find(([query]) => query.includes('min-width: 801px'))[1];
settle();
assert.equal(atmosphere.style.values.get('--ambient-shift'), '0.00px');
assertHidden();

move(300, 400);
move(320, 420);
move(340, 440);
assert.equal(frames.size, 1, 'Pointer input coalesces into one scheduled frame');
settle();
assert.ok(visible(pageGlow));
assert.ok(!visible(dialogGlow));
assert.equal(pageGlow.style.transform, 'translate3d(60.00px, 160.00px, 0)');
move(500, 600);
tick();
assert.notEqual(pageGlow.style.transform, 'translate3d(220.00px, 320.00px, 0)', 'Movement follows smoothly');
settle();
assert.equal(pageGlow.style.transform, 'translate3d(220.00px, 320.00px, 0)');

dialog.open = true;
dialog.animations = [{ playState: 'running' }];
ambient.sync();
assertHidden();
move(300, 250);
settle();
assertHidden();
assert.equal(dialogAmbience.style.height, '1460px', 'Glow clipping covers content without measuring its own overflow');
dialog.animations = [];
move(300, 250);
settle();
assert.ok(visible(dialogGlow));
assert.ok(!visible(pageGlow));
assert.equal(dialogGlow.style.transform, 'translate3d(-82.00px, -13.00px, 0)', 'Dialog coordinates include its border and scroll offset');
dialog.scrollTop = 170;
dialog.emit('scroll');
settle();
assert.equal(dialogGlow.style.transform, 'translate3d(-82.00px, 37.00px, 0)');
content.offsetHeight = 520;
ambient.sync();
settle();
assert.equal(dialogAmbience.style.height, '580px', 'A shorter project shrinks the clip rather than retaining stale overflow');
content.offsetHeight = 100;
window.emit('resize');
settle();
assert.equal(dialogAmbience.style.height, '400px', 'The clip covers at least the visible dialog');
move(30, 30);
settle();
assertHidden();
dialog.classList.add('is-closing');
move(300, 250);
settle();
assertHidden();
dialog.classList.remove('is-closing');
dialog.open = false;
dialog.emit('close');
settle();
assertHidden();
move(300, 250);
settle();
assert.ok(visible(pageGlow));

for (const [target, type, event] of [[document, 'pointerleave', {}], [document, 'keydown', { key: 'Tab' }], [window, 'blur', {}]]) {
  move(200, 200);
  target.emit(type, event);
  assert.equal(frames.size, 0, `${type} cancels pending pointer work`);
  assertHidden();
  if (type === 'blur') window.emit('focus');
  move(300, 300);
  settle();
  assert.ok(visible(pageGlow));
}
move(300, 300, 'touch');
assertHidden();
assert.equal(frames.size, 0);

window.scrollY = 9999;
scenery.rect.top = -390;
window.emit('scroll');
settle();
assert.equal(atmosphere.style.values.get('--ambient-shift'), '24.00px');
const visibleShift = scenery.style.values.get('--ambient-shift');
assert.ok(parseFloat(visibleShift) <= 32);
scenery.rect.top = -1000;
window.emit('scroll');
settle();
assert.equal(scenery.style.values.get('--ambient-shift'), visibleShift, 'Off-screen scenery is not updated');

move(300, 300);
settle();
reduced.change(true);
assertHidden();
assert.equal(frames.size, 0);
assert.equal(atmosphere.style.values.size, 0, 'Reduced motion clears background displacement');
assert.equal(scenery.style.values.size, 0);
window.emit('scroll');
assert.equal(frames.size, 0);
reduced.change(false);
settle();

desktop.change(false);
settle();
assertHidden();
window.scrollY = 1200;
scenery.rect.top = 0;
window.emit('scroll');
move(250, 300, 'touch');
assert.equal(frames.size, 1, 'Touch input does not cancel a pending mobile scroll paint');
settle();
assert.equal(atmosphere.style.values.get('--ambient-shift'), '7.00px');
assert.ok(parseFloat(scenery.style.values.get('--ambient-shift')) > 0);
move(250, 300);
assert.equal(frames.size, 0, 'Emulated mouse movement cannot activate a mobile glow');
assertHidden();
reduced.change(true);
assert.equal(atmosphere.style.values.size, 0);
window.emit('scroll');
assert.equal(frames.size, 0);
reduced.change(false);
desktop.change(true);
settle();
move(300, 300);
document.hidden = true;
document.emit('visibilitychange');
assertHidden();
assert.equal(frames.size, 0);
document.hidden = false;
document.emit('visibilitychange');
settle();
assertHidden();
move(300, 300);
window.emit('pagehide');
assertHidden();
assert.equal(frames.size, 0);
move(300, 300);
assert.equal(frames.size, 0);
window.emit('pageshow');
settle();
assertHidden();
move(300, 300);
ambient.dispose();
assertHidden();
assert.equal(frames.size, 0);
assert.equal(document.count() + window.count() + dialog.count() + reduced.count() + desktop.count(), 0, 'Disposal removes all subscriptions');
ambient.sync();
ambient.dispose();
assert.equal(frames.size, 0, 'Cleanup is repeatable');
assert.equal(pageGlow.style.transform, undefined);
assert.equal(dialogGlow.style.transform, undefined);
assert.equal(dialogAmbience.style.height, undefined);

document.body.dataset.page = 'home';
scenery.rect.top = 0;
const home = initAmbientMotion();
window.emit('scroll');
settle();
assert.equal(scenery.style.values.size, 0, 'Existing homepage parallax is untouched');
home.dispose();
console.log('Ambient motion: surface switching, pointer settling, scroll bounds, static modes and cleanup passed.');
