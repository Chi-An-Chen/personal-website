import assert from 'node:assert/strict';
import { initAmbientMotion } from '../dist/assets/ambient-motion.js';

const events = new EventTarget();
globalThis.window = events;
function glow() {
  const style = {}, set = new Set();
  return {
    style, set,
    classList: {
      add: key=>set.add(key),
      remove: (...keys)=>keys.forEach(key=>set.delete(key)),
      toggle: (key,on)=>on?set.add(key):set.delete(key),
    },
  };
}
const page = glow(), overlay = glow();
const dialog = {open:false,querySelector:()=>overlay};
globalThis.document = Object.assign(new EventTarget(),{
  hidden:false,documentElement:{dataset:{intro:'show'}},
  querySelector:s=>s==='.global-glow'?page:null,
  getElementById:id=>id==='project-dialog'?dialog:null,
  closest:()=>null,
});
let id=0,time=0;
const frames = new Map(), timers = new Map();
globalThis.requestAnimationFrame = f=>{ frames.set(++id,f); return id; };
globalThis.cancelAnimationFrame = i=>frames.delete(i);
globalThis.setTimeout = (f,ms)=>{ timers.set(++id,{f,ms}); return id; };
globalThis.clearTimeout = i=>timers.delete(i);
function paint() {
  const queue=[...frames.values()];
  frames.clear();
  time+=16;
  queue.forEach(f=>f(time));
}
function pointer(x,y,type='mouse') {
  document.dispatchEvent(Object.assign(new Event('pointermove'),{pointerType:type,clientX:x,clientY:y}));
}
const motion = initAmbientMotion();
pointer(200,210);
assert.equal(frames.size,0,'Only the ribbon responds during the opening');
document.documentElement.dataset.intro='skip';
pointer(200,210);
assert.equal(frames.size,1);
paint();
assert.equal(page.style.transform,'translate3d(40px,50px,0)');
assert.ok(page.set.has('is-lit'));
pointer(210,270);
pointer(230,320);
assert.equal(frames.size,1,'Rapid events are coalesced');
paint();
assert.notEqual(page.style.transform,'translate3d(70px,160px,0)','The small light lags the real pointer');
for (let i=0;i<80;i++) paint();
assert.equal(frames.size,0,'A stationary pointer releases the frame loop');
assert.equal(timers.size,1);
dialog.open=true;
motion.sync();
assert.ok(!page.set.has('is-lit'));
assert.equal(timers.size,0);
pointer(50,100,'touch');
paint();
assert.ok(overlay.set.has('is-lit') && overlay.set.has('is-touch'));
assert.equal(overlay.style.transform,'translate3d(-110px,-60px,0)');
const timer=[...timers.values()][0];
assert.ok(timer.ms < 600,'Finger light is transient');
timer.f();
assert.ok(!overlay.set.size);
pointer(200,150);
paint();
document.hidden=true;
document.dispatchEvent(new Event('visibilitychange'));
assert.ok(!overlay.set.size);
document.hidden=false;
window.dispatchEvent(new Event('pagehide'));
pointer(260,230);
assert.equal(frames.size,0);
window.dispatchEvent(new Event('pageshow'));
pointer(260,230);
paint();
assert.ok(overlay.set.has('is-lit'));
dialog.open=false;
motion.sync();
assert.equal(overlay.set.size,0);
pointer(240,310);
paint();
window.dispatchEvent(new Event('blur'));
assert.equal(page.set.size,0);
motion.dispose();
pointer(120,290);
assert.equal(frames.size,0);
assert.equal(timers.size,0);
console.log('Cursor and touch: motion, settling, page/dialog handoff, visibility, history and disposal passed.');
