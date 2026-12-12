import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Replace only the PNG generator. The controller still builds the real SVG filter structure.
const hook = registerHooks({ resolve(specifier, context, next) {
  if (specifier === './vendor/liquid-glass/lens.js?v=18') {
    return { url: 'data:text/javascript,export const createDisplacementMap=(...args)=>globalThis.makeMap(...args)', shortCircuit: true };
  }
  return next(specifier, context);
} });
const { initGlassSurfaces } = await import('../dist/assets/glass-surfaces.js');
hook.deregister();

class Element extends EventTarget {
  constructor(tag) {
    super(); this.tag = tag; this.attributes = new Map(); this.children = []; this.parentNode = null;
    this.classList = new Set(); this.classList.remove = this.classList.delete;
    this.style = { setProperty(name,value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
  }
  setAttribute(name,value) { this.attributes.set(name,String(value)); }
  attr(name) { return this.attributes.get(name); }
  append(...nodes) { nodes.forEach(node => { node.remove(); node.parentNode = this; this.children.push(node); }); }
  remove() { if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(node=>node!==this);this.parentNode=null; }
  get isConnected() { return this === document.body || !!this.parentNode?.isConnected; }
}
const header = Object.assign(new Element('header'), { offsetWidth: 1000, offsetHeight: 64, radius: 12 });
const bar = Object.assign(new Element('div'), { offsetWidth: 600, offsetHeight: 46, radius: 0 });
const dialog = Object.assign(new Element('dialog'), { open: true, querySelector: () => bar });
const browser = { userAgent:'desktop Chrome/143.0', userAgentData:{mobile:false,brands:[{brand:'Chromium'}]} };
Object.defineProperty(globalThis,'navigator',{configurable:true,value:browser});
globalThis.CSS = { supports: () => true };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), {
  body:new Element('body'), documentElement:{dataset:{intro:'skip'}}, hidden:false,
  querySelector: selector => ({ '.site-header':header, '#project-dialog':dialog })[selector],
  getElementById: id => id === 'portfolio-glass-refraction-1' ? {} : null,
  createElementNS(ns,tag) { assert.equal(ns,'http://www.w3.org/2000/svg'); return new Element(tag); }
});
globalThis.getComputedStyle = node => ({borderTopLeftRadius:`${node.radius}px`});
const media = new Map();
globalThis.matchMedia = query => {
  if(!media.has(query))media.set(query,Object.assign(new EventTarget(),{matches:query.includes('min-width: 801px')}));
  return media.get(query);
};
const frames = new Map(); let frameID=0;
globalThis.requestAnimationFrame = callback => { frames.set(++frameID,callback); return frameID; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
function paint(){const callbacks=[...frames.values()];frames.clear();callbacks.forEach(callback=>callback());assert.equal(frames.size,0);}
let mutation,resize;
globalThis.MutationObserver=class { constructor(callback){mutation=callback;} observe(){} disconnect(){mutation=null;} };
globalThis.ResizeObserver=class { constructor(callback){resize=callback;} observe(){} disconnect(){} };
const fire=(target,type,properties={})=>target.dispatchEvent(Object.assign(new Event(type),properties));
const storage = new Map();
globalThis.sessionStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
const calls=[];
globalThis.makeMap=(width,height,radius)=>{calls.push([width,height,radius]);return{url:`data:image/png;base64,${calls.length}`,scale:24};};
const active=node=>node.classList.has('has-glass-lens');

const controller=initGlassSurfaces();assert.equal(initGlassSurfaces(),controller);paint();
assert.deepEqual(calls,[[600,46,0]]);assert.ok(active(bar)&&!active(header));
const [svg]=document.body.children,filter=svg.children[0].children[0],[image,displace]=filter.children;
assert.equal(svg.attr('width'),'0');assert.equal(svg.attr('height'),'0');assert.equal(svg.attr('aria-hidden'),'true');
assert.equal(filter.attr('filterUnits'),'userSpaceOnUse');assert.equal(filter.attr('primitiveUnits'),'userSpaceOnUse');
assert.equal(filter.attr('color-interpolation-filters'),'sRGB');assert.equal(filter.attr('width'),'600');assert.equal(displace.attr('height'),'46');
assert.equal(image.attr('preserveAspectRatio'),'none');assert.equal(image.attr('href'),'data:image/png;base64,1');
assert.equal(displace.attr('in'),'SourceGraphic');assert.equal(displace.attr('in2'),image.attr('result'));
assert.equal(displace.attr('xChannelSelector'),'R');assert.equal(displace.attr('yChannelSelector'),'G');assert.equal(displace.attr('scale'),'24');
assert.notEqual(filter.attr('id'),'portfolio-glass-refraction-1');assert.equal(bar.style['--glass-refraction'],`url("#${filter.attr('id')}")`);

fire(window,'scroll');fire(dialog,'scroll');fire(document,'pointermove');assert.equal(frames.size,0,'The browser owns live backdrop updates');
resize();fire(window,'resize');assert.equal(frames.size,1);paint();assert.equal(calls.length,1,'Same geometry needs no new PNG');
dialog.open=false;mutation();assert.ok(!active(bar));paint();assert.ok(active(header));assert.equal(document.body.children[0],svg);
assert.deepEqual(calls.at(-1),[1000,64,12]);assert.equal(bar.style['--glass-refraction'],undefined);
dialog.open=true;mutation();paint();assert.equal(calls.length,2,'Handoff reuses the previous surface map');
bar.offsetWidth=480;resize();paint();assert.deepEqual(calls.at(-1),[480,46,0]);assert.equal(filter.attr('width'),'480');
const staticMode=[...media].find(([query])=>query.includes('forced-colors'))[1];
staticMode.matches=true;fire(staticMode,'change');assert.ok(!active(bar));assert.ok(!svg.isConnected);
staticMode.matches=false;fire(staticMode,'change');paint();assert.ok(active(bar));
fire(window,'pagehide',{persisted:true});assert.ok(!active(bar));fire(window,'pageshow',{persisted:true});paint();assert.ok(active(bar));
document.hidden=true;fire(document,'visibilitychange');assert.ok(!active(bar));document.hidden=false;fire(document,'visibilitychange');paint();
dialog.open=false;document.documentElement.dataset.intro='show';mutation();paint();assert.ok(!active(header)&&!active(bar));
document.documentElement.dataset.intro='skip';mutation();paint();assert.ok(active(header));
fire(window,'pagehide',{persisted:false});assert.ok(!svg.isConnected&&!active(header));assert.equal(mutation,null);controller.dispose();

const countBeforeReturn = calls.length;
const secondPage = initGlassSurfaces(); paint();
assert.ok(active(header));
assert.equal(calls.length, countBeforeReturn, 'A matching header on the next page reuses its PNG');
header.offsetWidth -= 40; resize(); paint();
assert.equal(calls.length, countBeforeReturn + 1, 'A different geometry generates a fresh map');
secondPage.dispose();
browser.userAgentData={mobile:false,brands:[{brand:'Safari'}]};
const fallback=initGlassSurfaces();paint();assert.equal(document.body.children.length,0,'A URL-parsing engine outside the gate keeps CSS backdrop blur');fallback.dispose();
browser.userAgentData={mobile:true,brands:[{brand:'Chromium'}]};initGlassSurfaces().dispose();assert.equal(frames.size,0);
browser.userAgentData={mobile:false,brands:[{brand:'Chromium'}]};
storage.set('portfolio-header-lens-v1', 'invalid cache');
globalThis.makeMap=()=>null;
const unavailable=initGlassSurfaces();paint();assert.ok(!active(header));assert.equal(document.body.children.length,0);unavailable.dispose();
const desktop=[...media].find(([query])=>query.includes('min-width: 801px'))[1];
desktop.matches=false;const coarse=initGlassSurfaces();assert.equal(frames.size,0);coarse.dispose();
console.log('Glass surfaces: live-backdrop filter wiring, shared ownership, geometry-only map reuse, preferences, bfcache, unsupported engines and CSS fallback passed.');
