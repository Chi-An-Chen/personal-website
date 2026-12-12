import { reduced, tween, cancelMotion } from './motion.js?v=20';

export function initProjectDetailMotion(dialog, clone) {
  const progress = dialog.querySelector('.reading-progress > span');
  const compact = matchMedia('(max-width: 800px), (pointer: coarse)');
  const lifecycle = new AbortController();
  const seen = new Set();
  const active = new Set();
  let introSeen = false;
  let disposed = false;
  let away = false;
  let stop = () => {};

  function animate(element, frames, duration, delay = 0) {
    if (!element) return;
    if (compact.matches) {
      delay = Math.min(delay, 120);
      duration = Math.min(duration, 500 - delay);
    }
    active.add(element);
    tween(element, frames, { duration, delay }, () => active.delete(element));
  }

  function reveal(element, distance, duration, delay = 0) {
    animate(element, [
      { opacity: .12, translate: `0 ${distance / (compact.matches ? 2 : 1)}px` },
      { opacity: 1, translate: '0 0' }
    ], duration, delay);
  }

  function revealSection(section, delay) {
    const methods = section.querySelector('.method-list');
    if (methods) {
      reveal(section.querySelector('h3'), 24, 600, delay);
      methods.querySelectorAll('li').forEach((item, index) => {
        reveal(item, 24, 550, Math.min(120, delay + Math.floor(index / 3) * 60));
      });
    } else reveal(section, 32, 650, delay);
  }

  function revealCrop(figure) {
    figure.querySelectorAll('.supervision-signals > div').forEach((node, index) => reveal(node, 24, 550, Math.min(index, 2) * 60));
    animate(figure.querySelector('.signal-merge'), [{ opacity: 0, scale: '1 0' }, { opacity: 1, scale: '1 1' }], 400, 180);
    reveal(figure.querySelector('.crop-model'), 24, 600, 280);
    animate(figure.querySelector('.model-stem'), [{ opacity: 0, scale: '1 0' }, { opacity: 1, scale: '1 1' }], 350, 400);
  }

  function sync() {
    stop();
    stop = () => {};
    if (disposed || away || document.hidden || !dialog.open || !clone.isConnected) return;
    const events = new AbortController();
    let live = true;
    let frame = 0;
    let observer;
    let resizeObserver;
    function drawProgress() {
      frame = 0;
      if (!live || disposed) return;
      const range = dialog.scrollHeight - dialog.clientHeight;
      const value = range > 0 ? Math.max(0, Math.min(1, dialog.scrollTop / range)) : 1;
      if (progress) progress.style.transform = `scaleX(${value})`;
    }
    function schedule() {
      if (!frame && live) frame = requestAnimationFrame(drawProgress);
    }
    dialog.addEventListener('scroll', schedule, { passive: true, signal: events.signal });
    window.addEventListener('resize', schedule, { passive: true, signal: events.signal });
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(dialog);
      resizeObserver.observe(clone);
    }
    drawProgress();
    if (!reduced.matches) {
      if (!introSeen) {
        introSeen = true;
        ['.detail-intro .eyebrow', '.detail-intro .detail-name', '.detail-intro h2'].forEach((selector, index) => {
          reveal(clone.querySelector(selector), 24 + index * 4, 600 + index * 75, index * 60);
        });
        const distance = compact.matches ? 12 : 24;
        const art = clone.querySelector('.detail-art');
        if (art) animate(art, [
          { opacity: 0, translate: `0 ${distance}px`, scale: '.94' },
          { opacity: getComputedStyle(art).opacity, translate: '0 0', scale: '1' }
        ], 800, 120);
      }
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(entries => {
          if (!live || disposed) return;
          entries.filter(entry => entry.isIntersecting && !seen.has(entry.target)).forEach(({ target }, index) => {
            seen.add(target);
            observer.unobserve(target);
            if (target.matches('.crop-method')) revealCrop(target);
            else revealSection(target, Math.min(index, 2) * 60);
          });
        }, { root: dialog, threshold: .08 });
        clone.querySelectorAll('.detail-section,.crop-method').forEach(target => { if (!seen.has(target)) observer.observe(target); });
      }
    }
    stop = () => {
      live = false;
      events.abort();
      observer?.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      active.forEach(cancelMotion);
      active.clear();
    };
  }

  const options = { signal: lifecycle.signal };
  reduced.addEventListener('change', sync, options);
  compact.addEventListener('change', sync, options);
  document.addEventListener('visibilitychange', sync, options);
  window.addEventListener('pagehide', () => { away = true; stop(); }, options);
  window.addEventListener('pageshow', event => { if (event.persisted) { away = false; sync(); } }, options);
  sync();
  return () => { disposed = true; lifecycle.abort(); stop(); };
}
