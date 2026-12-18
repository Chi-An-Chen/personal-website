// Keep the native pointer. A single small trailing light reuses the period
// from the curtain, with a short-lived echo under a fingertip.
export function initAmbientMotion() {
  const page = document.querySelector('.global-glow');
  const dialog = document.getElementById('project-dialog');
  const overlay = dialog?.querySelector('.dialog-glow');
  const lifecycle = new AbortController();
  const options = {passive:true,capture:true,signal:lifecycle.signal};
  let frame = 0, timeout, current, goal, point, previous = 0, away = false;
  function stop() {
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    frame = previous = 0;
    current?.classList.remove('is-lit','is-touch','is-over');
    goal = point = current = null;
  }
  function surface() {
    if (away || document.hidden || document.documentElement.dataset.intro==='show') return null;
    return dialog?.open ? overlay : page;
  }
  function sync() { if (surface()!==current) stop(); }
  function draw(now) {
    frame = 0;
    if (!current || current!==surface()) { stop(); return; }
    const dt = previous ? now-previous : 16;
    const rate = 1-Math.exp(-dt/63);
    point.x += (goal.x-point.x)*rate;
    point.y += (goal.y-point.y)*rate;
    current.style.transform = `translate3d(${point.x-160}px,${point.y-160}px,0)`;
    current.classList.add('is-lit');
    if (Math.hypot(point.x-goal.x,point.y-goal.y)>.27) {
      previous = now;
      frame = requestAnimationFrame(draw);
    } else previous = 0;
  }
  function move(event) {
    const next = surface();
    if (event.target.closest?.('.hyphen')) { stop(); return; }
    if (current !== next) stop();
    if (!next || event.isPrimary===false) return;
    current = next;
    const touch = event.pointerType==='touch';
    current.classList.toggle('is-over',!!event.target.closest?.('button, a, summary, input, select'));
    current.classList.toggle('is-touch',touch);
    goal = {x:event.clientX,y:event.clientY};
    if (!point || touch) point = {...goal};
    if (!frame) frame = requestAnimationFrame(draw);
    clearTimeout(timeout);
    timeout = setTimeout(stop,touch?460:1850);
  }
  document.addEventListener('pointerdown',move,options);
  document.addEventListener('pointermove',move,options);
  document.addEventListener('pointercancel',stop,options);
  document.addEventListener('pointerleave',stop,{signal:lifecycle.signal});
  window.addEventListener('blur',stop,{signal:lifecycle.signal});
  document.addEventListener('visibilitychange',sync,options);
  window.addEventListener('pagehide',()=>{ away = true; stop(); },options);
  window.addEventListener('pageshow',()=>{ away = false; },options);
  return {sync,dispose(){ lifecycle.abort(); stop(); }};
}
