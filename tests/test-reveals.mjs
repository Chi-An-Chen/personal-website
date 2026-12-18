import assert from 'node:assert/strict';
import { initReveals,initReadingPosition } from '../dist/assets/motion.js';

const animations = [];
function section(id, top, hidden=false, target=false) {
  const attrs = new Map();
  const classes = new Set();
  return {
    id, top, hidden, attrs, classes,
    classList: {add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)},
    getBoundingClientRect(){return {top:this.top};},
    setAttribute(k,v){attrs.set(k,v);},
    removeAttribute(k){attrs.delete(k);},
    matches:()=>target,
    closest(){return this.hidden?this:null;},
    animate(frames,options){
      const entry = {frames,options,cancel(){this.canceled=true;}};
      animations.push(entry);
      return entry;
    },
    style:{setProperty(k,v){this[k]=v;}},
  };
}
const nodes = [section('already',12),section('fold',790),section('off',1200),section('hash',790,false,true),section('filtered',804,true)];
let callback,observers=0;
const observed=new Set();
globalThis.IntersectionObserver=class {
  constructor(cb){callback=cb;observers++;}
  observe(n){observed.add(n);}
  unobserve(n){observed.delete(n);}
  disconnect(){observed.clear();}
};
globalThis.window=Object.assign(new EventTarget(),{innerHeight:900,scrollY:0,IntersectionObserver});
globalThis.document=Object.assign(new EventTarget(),{
  body:section('body',0),hidden:false,documentElement:{scrollHeight:4240},
  querySelectorAll:()=>nodes,
});
const dispose=initReveals();
assert.equal(observers,1);
assert.equal(observed.size,5);
callback(nodes.map(target=>({target,isIntersecting:target.top<910})));
assert.equal(animations.length,1,'No jump on visible content, anchors or filtered papers');
assert.ok(nodes[0].classes.has('is-reached') && nodes[3].classes.has('is-reached'));
assert.equal(observed.size,2,'Offscreen or hidden items are not consumed');
nodes[4].hidden=false;
callback([{target:nodes[4],isIntersecting:true}]);
assert.equal(animations.length,2);
assert.equal(observed.size,1);
document.hidden=true;
document.dispatchEvent(new Event('visibilitychange'));
assert.ok(animations.every(a=>a.canceled));
dispose();
assert.equal(observed.size,0);
delete window.IntersectionObserver;
initReveals();
assert.ok(nodes.every(n=>n.classes.has('is-reached')),'Static reveal if the API is unavailable');

const timeline = section('timeline',145);
const rows=[section('role-1',145),section('role-2',600)];
const links=rows.map(row=>({...section('link-'+row.id,0),hash:'#'+row.id}));
document.hidden=false;
document.querySelectorAll = s=>s==='.role-links a'?links:s==='.timeline > li'?rows:[];
document.querySelector = s=>s==='.timeline'?timeline:null;
let raf;
globalThis.requestAnimationFrame=fn=>{raf=fn;return 1;};
initReadingPosition();
assert.ok(rows[0].classes.has('is-current'));
assert.equal(links[0].attrs.get('aria-current'),'location');
window.scrollY=550;
rows.forEach(r=>r.top-=550);
timeline.top-=550;
window.dispatchEvent(new Event('scroll'));
raf();
assert.ok(!rows[0].classes.has('is-current') && rows[1].classes.has('is-current'));
assert.equal(links[1].attrs.get('aria-current'),'location');
assert.equal(timeline.style['--read'],'455px','The glowing line stops at the last role');
assert.ok(document.body.classes.has('is-scrolled'));
console.log('On-scroll entrances, hidden publications, anchor stability, lifecycle and reading position passed.');
