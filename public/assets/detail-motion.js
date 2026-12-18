import { tween, cancelMotion } from './motion.js?v=25';

export function initProjectDetailMotion(dialog, clone) {
  const progress = dialog.querySelector('.reading-progress > span');
  const study = clone.querySelector('.project-study');
  const lifecycle = new AbortController();
  const seen = new Set();
  const active = new Set();
  const drawing = new Set();
  let introSeen = false;
  let lastScene;
  let disposed = false;
  let away = false;
  let stop = () => {};

  function animate(element, frames, duration, delay = 0, group = active) {
    if (!element) return;
    group.add(element);
    tween(element, frames, { duration, delay }, () => group.delete(element));
  }

  function reveal(element, distance, duration, delay) {
    animate(element, [
      { opacity: .32, translate: `0 ${distance}px` },
      { opacity: 1, translate: '0 0' },
    ], duration, delay);
  }

  function revealSection(section, delay) {
    const methods = section.querySelector('.method-list');
    if (!methods) return reveal(section, 16, 550, delay);
    reveal(section.querySelector('h4'), 12, 500, delay);
    methods.querySelectorAll('li').forEach((item, index) => {
      reveal(item, 12, 500, Math.min(120, delay + Math.floor(index / 3) * 60));
    });
  }

  // Paint only the active output. The native radio group determines the
  // actual content, so cancellation and loading failures leave a complete study.
  function cancelDrawing() {
    drawing.forEach(cancelMotion);
    drawing.clear();
  }

  function drawStudy() {
    const value = study.querySelector('input:checked')?.value;
    const scene = study.querySelector(`[data-scene="${value}"]`);
    if (!scene) return;
    // The class label is the common endpoint of both CROP formats. Carry
    // that same line between positions, including a reversal mid-transition.
    const previousLabel = lastScene?.querySelector('.output-label');
    const previousY = previousLabel?.getBoundingClientRect().top;
    const currentLabel = scene.querySelector('.output-label');
    cancelDrawing();
    const revealOutput = (element, delay) => animate(element, [
      { opacity: .35, translate: '0 9px' },
      { opacity: 1, translate: '0 0' },
    ], 430, delay, drawing);
    if (currentLabel && previousY != null) {
      const distance = previousY - currentLabel.getBoundingClientRect().top;
      animate(currentLabel, [
        { translate: `0 ${distance}px` }, { translate: '0 0' },
      ], 530, 0, drawing);
      revealOutput(scene.querySelector('.rationale-lines'), 100);
    } else revealOutput(scene, 0);
    revealOutput(scene.querySelector('.sum strong'), 170);
    revealOutput(scene.querySelector('.sum-check'), 250);
    animate(study.querySelector('.study-capsule'), [
      { scale: '.25 1' }, { scale: '1.18 .9', offset: .6 }, { scale: '1 1' },
    ], 570, 0, drawing);
    scene.querySelectorAll('.study-trace').forEach((path, index) => {
      animate(path, [
        { strokeDasharray: '1 1', strokeDashoffset: '1' },
        { strokeDasharray: '1 1', strokeDashoffset: '0' },
      ], 820, 60 + index * 65, drawing);
    });
    lastScene = scene;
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
      if (!live || disposed || !progress) return;
      const range = dialog.scrollHeight - dialog.clientHeight;
      const value = range > 0 ? Math.max(0, Math.min(1, dialog.scrollTop / range)) : 1;
      progress.style.transform = `scaleX(${value})`;
      progress.style.opacity = range > 1 ? 1 : 0;
    }

    function schedule() {
      if (!frame && live) frame = requestAnimationFrame(drawProgress);
    }

    const passive = { passive: true, signal: events.signal };
    dialog.addEventListener('scroll', schedule, passive);
    window.addEventListener('resize', schedule, passive);
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(dialog);
      resizeObserver.observe(clone);
    }
    drawProgress();

    if (!introSeen) {
      introSeen = true;
      ['.detail-name', '.detail-source', '.detail-question', '.detail-contribution'].forEach((selector, index) => {
        reveal(clone.querySelector(selector), 12 + index * 2, 540 + index * 50, index * 45);
      });
    }
    if (study) {
      study.addEventListener('change', () => {
        seen.add(study);
        drawStudy();
      }, { signal: events.signal });
    }
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (!live || disposed) return;
        let order = 0;
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) {
            if (target === study) cancelDrawing();
            continue;
          }
          if (seen.has(target)) continue;
          seen.add(target);
          if (target === study) drawStudy();
          else {
            observer.unobserve(target);
            revealSection(target, Math.min(order++, 2) * 60);
          }
        }
      }, { root: dialog, threshold: .08 });
      clone.querySelectorAll('.detail-section').forEach(target => {
        if (!seen.has(target)) observer.observe(target);
      });
      if (study) observer.observe(study);
    }

    stop = () => {
      live = false;
      events.abort();
      observer?.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      cancelDrawing();
      active.forEach(cancelMotion);
      active.clear();
    };
  }

  const options = { signal: lifecycle.signal };
  document.addEventListener('visibilitychange', sync, options);
  window.addEventListener('pagehide', () => { away = true; stop(); }, options);
  window.addEventListener('pageshow', event => { if (event.persisted) { away = false; sync(); } }, options);
  sync();
  return () => { disposed = true; lifecycle.abort(); stop(); };
}
