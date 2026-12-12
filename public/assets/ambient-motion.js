export function initAmbientMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 801px)');
  const atmosphere = document.querySelector('body > .site-atmosphere');
  const pageGlow = document.querySelector('body > .global-glow');
  const dialog = document.querySelector('#project-dialog');
  const dialogAmbience = dialog?.querySelector(':scope > .dialog-ambience');
  const dialogGlow = dialogAmbience?.querySelector('.dialog-glow');
  const scenery = document.body.dataset.page === 'home' ? null : document.querySelector('.page-scenery');
  const cleanups = [];
  let frame = 0, pointer = null, surface = null, position = null, lastTime = 0;
  let backgroundDirty = true, dialogDirty = true, away = false, unfocused = false, disposed = false;
  const enabled = () => !disposed && !reduced.matches && !document.hidden && !away && !unfocused;
  const clamp = value => Math.max(0, Math.min(1, value));

  function listen(target, type, callback, options) {
    if (!target) return;
    target.addEventListener(type, callback, options);
    cleanups.push(() => target.removeEventListener(type, callback, options));
  }
  function hideGlows() {
    pageGlow?.classList.remove('is-visible');
    dialogGlow?.classList.remove('is-visible');
    surface = position = null;
    lastTime = 0;
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = null;
    hideGlows();
  }
  function schedule() {
    if (!frame && enabled()) frame = requestAnimationFrame(draw);
  }
  function paintBackground() {
    backgroundDirty = false;
    const viewport = window.innerHeight;
    const range = Math.max(1, document.documentElement.scrollHeight - viewport);
    atmosphere?.style.setProperty('--ambient-shift', `${(clamp(window.scrollY / range) * (desktop.matches ? 24 : 14)).toFixed(2)}px`);
    if (!scenery) return;
    const rect = scenery.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < viewport) {
      const progress = clamp((viewport - rect.top) / (viewport + rect.height));
      scenery.style.setProperty('--ambient-shift', `${(progress * (desktop.matches ? 32 : 20)).toFixed(2)}px`);
    }
  }
  function sizeDialogAmbience() {
    dialogDirty = false;
    if (!dialog?.open || !dialogAmbience) return;
    const topbar = dialog.querySelector('.dialog-topbar');
    const content = dialog.querySelector('.dialog-content');
    // Measuring content, not scrollHeight, lets a shorter replacement shrink the clip.
    dialogAmbience.style.height = `${Math.max(dialog.clientHeight, (topbar?.offsetHeight || 0) + (content?.offsetHeight || 0))}px`;
  }
  function glowTarget() {
    if (!pointer) return null;
    if (dialog?.open) {
      if (!dialogGlow || dialog.classList.contains('is-closing') ||
          dialog.getAnimations?.().some(animation => animation.playState === 'running' || animation.pending)) return null;
      const rect = dialog.getBoundingClientRect();
      if (pointer.x < rect.left || pointer.x > rect.right || pointer.y < rect.top || pointer.y > rect.bottom) return null;
      return {
        element: dialogGlow,
        x: pointer.x - rect.left - dialog.clientLeft + dialog.scrollLeft - 280,
        y: pointer.y - rect.top - dialog.clientTop + dialog.scrollTop - 280
      };
    }
    return pageGlow ? { element: pageGlow, x: pointer.x - 280, y: pointer.y - 280 } : null;
  }
  function draw(time) {
    frame = 0;
    if (!enabled()) { stop(); return; }
    if (backgroundDirty) paintBackground();
    if (!desktop.matches) return;
    if (dialogDirty) sizeDialogAmbience();
    const target = glowTarget();
    if (!target) { hideGlows(); return; }
    if (surface !== target.element) {
      hideGlows();
      surface = target.element;
      position = { x: target.x, y: target.y };
    }
    const distance = Math.hypot(target.x - position.x, target.y - position.y);
    if (distance < .15) {
      position.x = target.x;
      position.y = target.y;
    } else {
      const elapsed = lastTime ? Math.min(32, time - lastTime) : 16;
      const follow = 1 - Math.exp(-elapsed / 65);
      position.x += (target.x - position.x) * follow;
      position.y += (target.y - position.y) * follow;
    }
    surface.style.transform = `translate3d(${position.x.toFixed(2)}px, ${position.y.toFixed(2)}px, 0)`;
    surface.classList.add('is-visible');
    lastTime = time;
    if (distance >= .15) schedule();
  }
  function sync() {
    stop();
    if (disposed) return;
    if (reduced.matches) {
      atmosphere?.style.removeProperty('--ambient-shift');
      scenery?.style.removeProperty('--ambient-shift');
    }
    backgroundDirty = dialogDirty = true;
    schedule();
  }
  function onPointer(event) {
    if (!desktop.matches || !enabled()) return;
    if (event.pointerType === 'touch') { pointer = null; hideGlows(); return; }
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }
  function onScroll() { backgroundDirty = true; schedule(); }
  function onDialogScroll() { if (desktop.matches) { dialogDirty = true; schedule(); } }

  listen(document, 'pointermove', onPointer, { capture: true, passive: true });
  listen(document, 'pointerleave', stop);
  listen(document, 'keydown', event => { if (event.key === 'Tab') stop(); }, true);
  listen(document, 'visibilitychange', sync);
  listen(window, 'blur', () => { unfocused = true; stop(); });
  listen(window, 'focus', () => { unfocused = false; sync(); });
  listen(window, 'pagehide', () => { away = true; stop(); });
  listen(window, 'pageshow', () => { away = false; sync(); });
  listen(window, 'scroll', onScroll, { passive: true });
  listen(dialog, 'scroll', onDialogScroll, { passive: true });
  listen(dialog, 'close', sync);
  listen(window, 'resize', sync);
  listen(reduced, 'change', sync);
  listen(desktop, 'change', sync);
  sync();

  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      cleanups.forEach(cleanup => cleanup());
      atmosphere?.style.removeProperty('--ambient-shift');
      scenery?.style.removeProperty('--ambient-shift');
      pageGlow?.style.removeProperty('transform');
      dialogGlow?.style.removeProperty('transform');
      dialogAmbience?.style.removeProperty('height');
    }
  };
}
