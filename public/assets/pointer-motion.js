import { reduced } from './motion.js?v=20';
import { springValue } from './vendor/motion-spring.js';

const finePointer = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 801px)');

export function initPointerMotion() {
  const portrait = document.querySelector('.portrait-frame');
  const cta = document.querySelector('.hero-actions .button-dark');
  const targets = [];
  if (portrait) targets.push({ element: portrait, kind: 'portrait' });
  if (cta) {
    const inner = document.createElement('span');
    inner.className = 'button-content';
    inner.append(...cta.childNodes);
    cta.append(inner);
    targets.push({ element: cta, kind: 'magnet', inner });
  }
  let cleanup = () => {};
  function sync() {
    cleanup();
    cleanup = () => {};
    if (reduced.matches || !finePointer.matches || document.hidden) return;
    const events = new AbortController();
    const disposers = [];
    const resets = [];
    targets.forEach(({ element, kind, inner }) => {
      const settings = kind === 'portrait' ? { stiffness: 180, damping: 24, mass: .8 } : { stiffness: 400, damping: 36, mass: .8 };
      const x = springValue(0, settings), y = springValue(0, settings);
      const surface = kind === 'portrait' ? element.querySelector('.portrait-surface') : null;
      const photo = surface?.querySelector('img');
      let rect;
      const draw = () => {
        const dx = x.get(), dy = y.get();
        if (surface) {
          surface.style.transform = `rotateX(${-dy * 7}deg) rotateY(${dx * 7}deg)`;
          photo.style.transform = `translate3d(${-dx * 2}px,${-dy * 2}px,0) scale(${1 + Math.max(Math.abs(dx), Math.abs(dy)) * .015})`;
        }
        if (inner) inner.style.transform = `translate3d(${dx * 3}px,${dy * 3}px,0)`;
      };
      const offX = x.on('change', draw), offY = y.on('change', draw);
      const reset = (snap = false) => {
        element.classList.remove('pointer-active');
        x[snap ? 'jump' : 'set'](0); y[snap ? 'jump' : 'set'](0);
        rect = null;
      };
      const move = event => {
        if (event.pointerType !== 'mouse') { reset(true); return; }
        rect = element.getBoundingClientRect();
        element.classList.add('pointer-active');
        x.set(Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1)));
        y.set(Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1)));
      };
      element.addEventListener('pointerenter', move, { signal: events.signal });
      element.addEventListener('pointermove', move, { signal: events.signal, passive: true });
      element.addEventListener('pointerleave', () => reset(), { signal: events.signal });
      element.addEventListener('pointercancel', () => reset(true), { signal: events.signal });
      resets.push(() => reset(true));
      disposers.push(() => {
        reset(true); offX(); offY(); x.destroy(); y.destroy();
        [surface, photo, inner].forEach(el => el?.style.removeProperty('transform'));
      });
    });
    const resetAll = () => resets.forEach(reset => reset());
    window.addEventListener('scroll', resetAll, { passive: true, signal: events.signal });
    window.addEventListener('resize', resetAll, { passive: true, signal: events.signal });
    window.addEventListener('blur', resetAll, { signal: events.signal });
    document.querySelector('.work-filters')?.addEventListener('click', resetAll, { signal: events.signal });
    cleanup = () => { events.abort(); disposers.forEach(dispose => dispose()); };
  }
  reduced.addEventListener('change', sync);
  finePointer.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => cleanup());
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  sync();
}
