import assert from 'node:assert/strict';

const preferences = new Map();
globalThis.matchMedia = query => {
  if (!preferences.has(query)) preferences.set(query, {
    matches: false, listeners: [],
    addEventListener(_, listener) { this.listeners.push(listener); },
    change(matches) { this.matches = matches; this.listeners.forEach(listener => listener({ matches })); }
  });
  return preferences.get(query);
};
const { tween, cancelMotion, reduced } = await import('../dist/assets/motion.js');
const calls = [];
const element = { animate(frames, options) {
  const animation = { frames, options, canceled: false, cancel() { this.canceled = true; } };
  calls.push(animation); return animation;
} };
let completed = 0;
const frames = [{ opacity: 0 }, { opacity: 1 }];
tween(element, frames, {}, () => completed++);
const first = calls.at(-1);
tween(element, frames, {}, () => completed++);
assert.ok(first.canceled, 'Retargeting cancels the previous animation');
first.onfinish();
assert.equal(completed, 0, 'A stale close callback must never hide a reopened element');
calls.at(-1).onfinish();
assert.equal(completed, 1);
assert.ok(calls.at(-1).canceled, 'Finished fills must release CSS ownership for hover');
tween(element, frames, {}, () => completed++);
cancelMotion(element);
calls.at(-1).onfinish();
assert.equal(completed, 1);
tween(element, frames, {}, () => completed++);
reduced.change(true);
assert.equal(completed, 2, 'Changing the preference must finish an in-flight state change');
const count = calls.length;
tween(element, frames, {}, () => completed++);
assert.equal(calls.length, count, 'Reduced motion must bypass JS animation');
assert.equal(completed, 3);
reduced.change(false);
tween({}, frames, {}, () => completed++);
assert.equal(completed, 4, 'Browsers without WAAPI must still complete the action');
console.log('Motion lifecycle: retarget, stale callbacks, fill cleanup, live reduced motion, and native fallback passed.');
