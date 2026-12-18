import { clamp, mix, smooth, curtainArt, ribbon } from './opening-background.js?v=25';

const find = selector => document.querySelector(selector);
const root = document.documentElement;
const body = document.body;
const hero = find('.hero');
const cover = find('#opening');
const flying = find('.flying-period');
const name = find('.hero-name');
const track = find('.hyphen');
const knob = find('.hyphen-knob');
const modes = find('.modes');
const choices = [...modes.querySelectorAll('button')];
const profiles = [...document.querySelectorAll('.profile')];
const backdrop = find('.hero-light');
const outside = ['.site-header','main','.site-footer'].map(find);
const enter = find('.opening-enter');
const replay = find('.replay-intro');
const veil = curtainArt(cover);
const wave = ribbon(find('.hero-wave'),false);
const meta = find('meta[name="theme-color"]');
const active = () => root.dataset.intro === 'show';
const readMode = () => Number(new URLSearchParams(location.search).get('mode') === 'engineering');
const duration = 1120;
let mode = readMode(), phase = mode;
let frame = 0, time = 0, previous = 0, away = false, visible = true;
let lift = null, slide = null, drag = null, touch = null;
let pointerX = 0, pointerY = 0, x = 0, y = 0, pulse = 0;
let panelEntry = null;

function marker() {
  const stretch = Math.sin(Math.PI*phase);
  for (const el of [name,modes]) {
    el.style.setProperty('--phase',phase.toFixed(4));
    el.style.setProperty('--pull',stretch.toFixed(4));
  }
  const blend = (a,b) => `rgb(${a.map((v,i)=>Math.round(mix(v,b[i],phase))).join(' ')})`;
  track.style.setProperty('--hot',blend([110,212,255],[255,190,104]));
  track.style.setProperty('--rim',blend([73,132,255],[255,95,39]));
  track.style.setProperty('--shadow',blend([15,45,161],[175,42,19]));
  track.style.setProperty('--shine',blend([53,111,255],[255,96,38]));
}

function renderMode(animate) {
  body.dataset.focus = choices[mode].dataset.mode;
  track.setAttribute('aria-checked',String(!!mode));
  meta.content = mode ? '#170d0d' : '#070f21';
  for (const [i,button] of choices.entries()) {
    button.setAttribute('aria-pressed',String(i===mode));
    profiles[i].hidden = i!==mode;
  }
  panelEntry?.cancel();
  if (animate) {
    panelEntry = profiles[mode].animate?.([
      {opacity:0, transform:'translateY(10px)'},
      {opacity:1, transform:'translateY(0)'},
    ],{duration:450,easing:'cubic-bezier(.22,1,.36,1)'});
  }
}

function select(value, save=true) {
  const changed = mode !== value;
  mode = value;
  slide = {from:phase,to:value,at:performance.now(),duration:300+275*Math.abs(value-phase)};
  if (changed) renderMode(true);
  pulse = changed ? .82 : .26;
  if (save) {
    const url = new URL(location.href);
    if (mode) url.searchParams.set('mode','engineering');
    else url.searchParams.delete('mode');
    if (url.hash === '#research' || url.hash === '#engineering') url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state,'',url);
    window.dispatchEvent(new Event('focuschange'));
  }
  requestPaint();
}

function initSwitch() {
  renderMode(false);
  marker();
  track.disabled = false;
  choices.forEach((button,i)=>{
    button.disabled = false;
    button.addEventListener('click',()=>select(i));
  });
  const keys = {ArrowLeft:0,ArrowRight:1,Home:0,End:1};
  function keyChoice(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    const i = keys[event.key];
    if (modes.contains(event.target)) choices[i].focus({preventScroll:true});
    select(i);
  }
  modes.addEventListener('keydown',keyChoice);
  track.addEventListener('keydown',keyChoice);
  let dragged = false;
  track.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button !== 0) return;
    track.setPointerCapture(event.pointerId);
    dragged = false;
    drag = {id:event.pointerId,x:event.clientX,start:phase,travel:Math.max(24,track.offsetWidth*.56)};
    slide = null;
  });
  track.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    const delta = event.clientX-drag.x;
    if (!dragged && Math.abs(delta)<4) return;
    dragged = true;
    track.classList.add('is-dragging');
    phase = clamp(drag.start+delta/drag.travel);
    pulse = .6*Math.sin(Math.PI*phase);
    marker();
  });
  function release(event) {
    if (drag?.id!==event.pointerId) return;
    const cancel = event.type!=='pointerup';
    drag = null;
    track.classList.remove('is-dragging');
    if (cancel || dragged) select(cancel ? mode : Math.round(phase));
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) track.addEventListener(event,release);
  track.addEventListener('click',event=>{
    if (!dragged || event.detail===0) select(1-mode);
    dragged = false;
  });
  window.addEventListener('popstate',()=>{ if (readMode()!==mode) select(readMode(),false); });
}

const center = el => {
  const {left,top,width,height} = el.getBoundingClientRect();
  return {x:left+width/2,y:top+height/2,size:height};
};
const fades = [find('.signature span'),enter,find('.question'),find('.curtain-wave'),find('.opening-skip')];
const arrivals = [find('.site-header'),find('.hero-main'),find('.hero-foot'),find('.hero-wave')];
const rail = find('.hyphen-glass');
const resetVisuals = () => {
  for (const el of [...fades,...arrivals,rail,flying]) {
    for (const key of ['opacity','translate','scale','transform-origin','transform']) el.style.removeProperty(key);
  }
};

function present(replaying=false) {
  root.dataset.intro = 'show';
  outside.forEach(el=>{ el.inert = true; });
  window.scrollTo({top:0,behavior:'instant'});
  if (replaying) {
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state,'',url);
    find('.opening-skip').focus({preventScroll:true});
    cover.animate?.([{opacity:0},{opacity:1}],{duration:360});
  }
  veil.start();
  requestPaint();
}

function finish(focus=true) {
  if (!active()) return;
  const playing = lift !== null;
  lift = touch = null;
  root.dataset.intro = 'skip';
  body.classList.remove('is-lifting');
  outside.forEach(el=>{ el.inert = false; });
  resetVisuals();
  veil.dispose();
  try { sessionStorage.setItem('ca-intro-v3','1'); } catch { /* Private browsing. */ }
  if (focus) {
    window.scrollTo({top:0,behavior:'instant'});
    find('#hero-name').focus({preventScroll:true});
    if (!playing) hero.animate?.([{opacity:.6},{opacity:1}],{duration:215});
  }
  pulse = .24;
  requestPaint();
}

function begin() {
  if (lift || !active()) return;
  // Measure before the rail contracts. Both endpoints are in viewport pixels.
  lift = {
    start:performance.now(),
    from:center(find('.period')),
    to:center(knob),
    arc:window.innerWidth<=600 ? 39 : Math.min(innerHeight*.135,124),
  };
  body.classList.add('is-lifting');
  transition(0);
  requestPaint();
}

function transition(p) {
  const {from,to,arc} = lift;
  const step = smooth(p,.09,.872);
  const size = mix(from.size,to.size,step);
  const dx = mix(from.x,to.x,step)-size*.5;
  const dy = mix(from.y,to.y,step)-size*.5-arc*Math.sin(step*Math.PI)**.77;
  flying.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${size})`;
  flying.style.background = `rgb(${mix(135,255,step)} ${mix(198,255,step)} 255)`;
  flying.style.boxShadow = `0 0 1.7em .2em rgba(109,179,255,${.66*(1-step)})`;
  fades.forEach((el,i)=>{ el.style.opacity = 1-smooth(p,0,i===3?.44:.31); });
  fades[2].style.translate = `0 ${-smooth(p,0,.43)*arc}px`;
  arrivals.forEach((el,i)=>{ el.style.opacity = smooth(p,i<2?.32:.18,i<2?.85:.74); });
  const amount = smooth(p,.658,.948);
  rail.style.opacity = amount;
  rail.style.scale = `${.16+.84*amount} ${.41+.59*amount}`;
}

function initCurtain() {
  cover.addEventListener('click',event=>{
    event.preventDefault();
    if (event.target.closest('.opening-skip')) finish();
    else begin();
  });
  find('.skip-link').addEventListener('click',()=>finish(false));
  replay.addEventListener('click',()=>present(true));
  document.addEventListener('keydown',event=>{
    if (!active() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key==='Escape') { event.preventDefault(); finish(); return; }
    if (event.target.closest('a') && event.key==='Enter') return;
    if (['Enter',' ','PageDown','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      begin();
    }
  });
  window.addEventListener('wheel',event=>{
    if (!active() || event.ctrlKey) return;
    event.preventDefault();
    if (event.deltaY>0) begin();
  },{passive:false});
  cover.addEventListener('touchstart',event=>{
    touch = event.touches.length===1 ? event.touches[0].clientY : null;
  },{passive:true});
  cover.addEventListener('touchmove',event=>{
    if (touch === null || event.touches.length!==1) return;
    if (touch-event.touches[0].clientY>16) begin();
  },{passive:true});
  window.addEventListener('hashchange',()=>{
    if (active() && location.hash) finish(false);
  });
  if (active()) present();
  cover.setAttribute('data-ready','');
}

function requestPaint() {
  if (!frame && !away && !document.hidden && (visible || active() || slide)) frame = requestAnimationFrame(paint);
}

function paint(now) {
  frame = 0;
  const dt = previous ? Math.min((now-previous)*.001,.08) : 0;
  previous = now;
  time += dt;
  const speed = 1-Math.exp(-dt*6.4);
  x = mix(x,pointerX,speed);
  y = mix(y,pointerY,speed);
  if (!drag) pulse *= Math.exp(-dt*3.1);
  if (slide) {
    const u = clamp((now-slide.at)/slide.duration);
    phase = mix(slide.from,slide.to,smooth(u));
    if (u===1) slide = null;
    marker();
  }
  const progress = lift ? clamp((now-lift.start)/duration) : 0;
  if (active()) {
    veil.draw(time,x,y,progress,Math.sin(progress*Math.PI)*.68);
    if (lift) transition(progress);
    if (progress >= 1) finish();
  }
  if (!active() || progress>.1) {
    wave.draw(time,x,y,phase,Math.max(pulse,Math.sin(progress*Math.PI)*.47));
    backdrop.style.setProperty('--light-x',`${(Math.sin(time*.33)*2+x*1.9).toFixed(2)}%`);
    backdrop.style.setProperty('--light-y',`${(y*2.7).toFixed(2)}%`);
  }
  requestPaint();
}

function pointer(event) {
  pointerX = 2*event.clientX/innerWidth-1;
  pointerY = 2*event.clientY/innerHeight-1;
}
const neutral = ()=>{ pointerX = pointerY = 0; };
window.addEventListener('pointermove',pointer,{passive:true});
window.addEventListener('pointerdown',event=>{
  pointer(event);
  if (hero.contains(event.target)) pulse = .22;
},{passive:true});
window.addEventListener('pointerup',event=>{ if (event.pointerType==='touch') neutral(); });
document.addEventListener('pointerleave',neutral);
window.addEventListener('resize',()=>{
  wave.resize();
  if (active()) {
    veil.resize();
    if (lift) {
      rail.style.scale = '1';
      lift.to = center(knob);
    }
  }
  requestPaint();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{ visible = entry.isIntersecting; requestPaint(); }).observe(hero);
}
function suspend() { cancelAnimationFrame(frame); frame = previous = 0; }
document.addEventListener('visibilitychange',()=>document.hidden ? suspend() : requestPaint());
window.addEventListener('pagehide',()=>{ away = true; suspend(); });
window.addEventListener('pageshow',event=>{
  away = false;
  if (event.persisted && active()) finish(false);
  requestPaint();
});
initSwitch();
initCurtain();
requestPaint();
