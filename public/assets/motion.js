export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const running = new Map();
const ease = 'cubic-bezier(.22,1,.36,1)';

// A visible frame may arrive before pageshow on a cold load, or after it on a cached navigation.
export function afterPagePresentation() {
  return new Promise(resolve => {
    const events = new AbortController();
    const options = { signal: events.signal };
    let shown = document.readyState === 'complete', away = false, painted = false;
    let frame = 0, timer = 0;

    function sync() {
      if (away || document.hidden || document.prerendering) {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        frame = timer = 0;
        painted = false;
        return;
      }
      if (!painted && !frame) {
        frame = requestAnimationFrame(() => { frame = 0; painted = true; sync(); });
      }
      if (painted && shown && !timer) {
        // Yield beyond paint so the opening does not run under the outgoing snapshot.
        timer = setTimeout(() => {
          timer = 0;
          if (away || document.hidden || document.prerendering) { sync(); return; }
          events.abort();
          resolve();
        }, 100);
      }
    }
    window.addEventListener('pageshow', () => { shown = true; away = false; sync(); }, options);
    window.addEventListener('pagehide', () => { shown = false; away = true; sync(); }, options);
    document.addEventListener('visibilitychange', sync, options);
    document.addEventListener('prerenderingchange', sync, options);
    sync();
  });
}

export function cancelMotion(element) {
  const current = running.get(element);
  if (!current) return;
  running.delete(element);
  current.animation.cancel();
}

export function presentation(element) {
  const style = getComputedStyle(element);
  return { opacity: style.opacity, transform: style.transform };
}

export function tween(element, frames, options = {}, complete = () => {}) {
  cancelMotion(element);
  if (reduced.matches || !element.animate) { complete(); return; }
  const animation = element.animate(frames, { duration: 220, easing: ease, fill: 'both', ...options });
  const finish = () => {
    if (running.get(element)?.animation !== animation) return;
    running.delete(element);
    animation.cancel();
    complete();
  };
  running.set(element, { animation, finish });
  animation.onfinish = finish;
}

reduced.addEventListener('change', () => {
  if (reduced.matches) [...running.values()].forEach(item => item.finish());
});

function ownedTween(animations, element, frames, options) {
  if (!element) return;
  let animation;
  tween(element, frames, options, () => {
    if (animations.get(element) === animation) animations.delete(element);
  });
  animation = running.get(element)?.animation;
  if (animation) animations.set(element, animation);
}

function cancelOwned(animations) {
  animations.forEach((animation, element) => {
    if (running.get(element)?.animation === animation) cancelMotion(element);
  });
  animations.clear();
}

export function initDisclosures() {
  const disclosures = [...document.querySelectorAll('.timeline details,.credentials')];
  const compact = matchMedia('(max-width: 800px), (pointer: coarse)');
  const home = document.body.dataset.page === 'home';
  const children = new Map();
  const lifecycle = new AbortController();
  const options = { signal: lifecycle.signal };
  disclosures.forEach(details => {
    const summary = details.querySelector('summary');
    const content = details.querySelector('.disclosure-content');
    let expanded = details.open;
    summary.setAttribute('aria-expanded', String(expanded));
    content.inert = !expanded;
    summary.addEventListener('click', event => {
      event.preventDefault();
      const from = details.getBoundingClientRect().height;
      cancelMotion(details);
      content.querySelectorAll(':scope > p,:scope > a,:scope > ul > li').forEach(element => {
        if (running.get(element)?.animation === children.get(element)) cancelMotion(element);
        children.delete(element);
      });
      expanded = !expanded;
      if (!expanded && content.contains(document.activeElement)) summary.focus({ preventScroll: true });
      content.inert = !expanded;
      summary.setAttribute('aria-expanded', String(expanded));
      details.dataset.expanded = String(expanded);
      details.open = expanded;
      const to = details.getBoundingClientRect().height;
      // Keep native details semantics at rest; height changes only during a deliberate disclosure.
      details.open = true;
      details.classList.add('disclosure-moving');
      tween(details, [{ height: `${from}px` }, { height: `${to}px` }],
        { duration: expanded ? (home ? 240 : 320) : 180 }, () => {
          details.open = expanded;
          details.classList.remove('disclosure-moving');
        });
      if (expanded && !home) {
        content.querySelectorAll(':scope > p,:scope > a,:scope > ul > li').forEach((element, index) => {
          ownedTween(children, element,
            [{ opacity: 0, translate: `0 ${compact.matches ? 6 : 12}px` }, { opacity: 1, translate: '0 0' }],
            { duration: compact.matches ? 220 : 320, delay: Math.min(index, 3) * 50 });
        });
      }
    }, options);
  });
  const settle = () => {
    disclosures.forEach(element => running.get(element)?.finish());
    cancelOwned(children);
  };
  window.addEventListener('resize', settle, options);
  window.addEventListener('pagehide', settle, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); }, options);
  return () => { lifecycle.abort(); settle(); };
}

export function initReveals() {
  const home = document.body.dataset.page === 'home';
  const targets = new Map();
  const specs = home ? [
    ['.hero h1,.page-intro h1', 'title', 40, 700],
    ['.exhibit-copy', 'plain', 40, 700],
    ['.exhibit-mobile-art', 'exhibitArt', 28, 560],
    ['.home-highlights>a,.home-work,.project,.timeline>li', 'plain', 32, 650],
    ['.awards-list>div,.publication,.education-list>div,.credentials>summary,.contact-section>h2,.contact-section>p:not(.eyebrow),.contact-links', 'plain', 24, 600],
    ['.quote-bookmark blockquote', 'quote', 28, 700]
  ] : [
    ['.page-intro h1', 'title', 56, 800],
    ['.page-scenery,.page-ordinal', 'decoration', 0, 900],
    ['.project', 'project', 48, 800],
    ['.timeline>li', 'timeline', 32, 700],
    ['.awards-list>div', 'award', 28, 700],
    ['.publication', 'publication', 28, 700],
    ['.education-list>div', 'education', 28, 650],
    ['.credentials', 'credentials', 24, 600],
    ['.contact-section>h2,.contact-section>p:not(.eyebrow),.contact-links', 'plain', 24, 600],
    ['.quote-bookmark blockquote', 'quote', 28, 700]
  ];
  specs.forEach(([selector, kind, distance, duration]) => {
    document.querySelectorAll(selector).forEach(element => targets.set(element, { kind, distance, duration }));
  });
  if (!targets.size || !('IntersectionObserver' in window)) return () => {};
  const compact = matchMedia('(max-width: 800px), (pointer: coarse)');
  const seen = new Set();
  const active = new Map();
  const lifecycle = new AbortController();
  let disconnect = () => {};
  let away = false;

  function animate(element, frames, duration, delay = 0) {
    if (!element) return;
    const wait = compact.matches ? Math.min(delay, 200) : delay;
    ownedTween(active, element, frames, { duration: compact.matches ? Math.min(duration, 500 - wait) : duration, delay: wait });
  }

  function rise(element, x, y, duration, delay) {
    const factor = compact.matches ? .5 : 1;
    animate(element, [{ opacity: .12, translate: `${x ? x * factor + 'px' : '0'} ${y * factor}px` }, { opacity: 1, translate: '0 0' }], duration, delay);
  }

  function drawLines(target, delay) {
    target.querySelectorAll('.focus-orbit path,.focus-orbit circle,.specimen-focus path,.map-path,.vision-art path').forEach((path, index) => {
      if (!path.getTotalLength) return;
      let length;
      try { length = path.getTotalLength(); } catch { return; }
      if (!Number.isFinite(length) || length <= 0) return;
      const style = getComputedStyle(path);
      animate(path, [
        { strokeDasharray: `${length} ${length}`, strokeDashoffset: String(length), offset: 0 },
        { strokeDasharray: `${length} ${length}`, strokeDashoffset: '0', offset: .85 },
        { strokeDasharray: style.strokeDasharray, strokeDashoffset: style.strokeDashoffset, offset: 1 }
      ], 800, delay + Math.min(index, 3) * 45);
    });
  }

  function reveal(target, spec, delay) {
    const { kind, distance, duration } = spec;
    if (kind === 'title') {
      const y = compact.matches ? distance / 2 : distance;
      ownedTween(active, target, [{ opacity: .55, translate: `0 ${y}px` }, { opacity: 1, translate: '0 0' }],
        { duration: compact.matches ? 680 : duration, delay, easing: 'cubic-bezier(.2,.65,.3,1)' });
    } else if (kind === 'exhibitArt') {
      rise(target, 0, distance, duration, delay);
      drawLines(target, delay);
    } else if (home || kind === 'plain' || kind === 'quote') {
      const elements = target.matches('.project') ? target.querySelectorAll(':scope > .project-visual,:scope > .project-copy') : [target];
      elements.forEach(element => rise(element, 0, distance, duration, delay));
    } else if (kind === 'decoration') {
      const style = getComputedStyle(target);
      const rotation = style.rotate === 'none' ? '0deg' : style.rotate;
      const angle = Number.parseFloat(rotation) || 0;
      animate(target, [{ opacity: 0, scale: '.8', rotate: `${angle - 12}deg` }, { opacity: style.opacity, scale: '1', rotate: rotation }], duration, delay);
    } else if (kind === 'project') {
      const direction = target.matches('.project:nth-child(even)') ? -1 : 1;
      rise(target.querySelector('.project-visual'), -48 * direction, 0, duration, delay);
      rise(target.querySelector('.project-copy'), 32 * direction, 0, duration, delay + 120);
      drawLines(target, delay + 120);
    } else if (kind === 'timeline') {
      rise(target.querySelector('.timeline-date'), -24, 0, 600, delay);
      rise(target.querySelector('summary'), 0, 32, duration, delay + 100);
      target.querySelectorAll('details[open] .disclosure-content > p,details[open] .disclosure-content > a').forEach((element, index) => rise(element, 0, 24, 650, delay + 180 + Math.min(index, 2) * 60));
    } else if (kind === 'award') {
      const symbol = target.querySelector('.award-symbol');
      if (symbol) animate(symbol, [{ opacity: 0, scale: '.65', rotate: '-30deg' }, { opacity: getComputedStyle(symbol).opacity, scale: '1', rotate: '0deg' }], 750, delay);
      target.querySelectorAll(':scope > :not(.award-symbol)').forEach((element, index) => rise(element, 0, distance, duration, delay + 100 + Math.min(index, 2) * 70));
    } else if (kind === 'publication') {
      rise(target.querySelector('.pub-index'), -24, 0, 550, delay);
      rise(target.querySelector('.pub-main'), 0, distance, duration, delay + 100);
    } else if (kind === 'education') {
      [...target.children].forEach((element, index) => rise(element, 0, distance, duration, delay + Math.min(index, 2) * 70));
    } else if (kind === 'credentials') {
      rise(target.querySelector('summary'), 0, distance, duration, delay);
      if (target.open) target.querySelectorAll('.disclosure-content > ul > li').forEach((element, index) => rise(element, 0, 24, 600, delay + 100 + Math.min(index, 3) * 60));
    }
    if (kind === 'quote') {
      const quote = target.closest('.quote-bookmark');
      const mark = quote.querySelector('.quote-mark');
      if (mark) animate(mark, [{ opacity: 0, scale: '.75' }, { opacity: getComputedStyle(mark).opacity, scale: '1' }], duration, delay);
      animate(quote.querySelector('.bookmark-rule'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], compact.matches ? 300 : 500, compact.matches ? 200 : delay + 350);
      if (!home) quote.querySelectorAll('.quote-orbits span').forEach((orbit, index) => {
        const offset = (index ? 24 : -24) / (compact.matches ? 2 : 1);
        animate(orbit, [{ opacity: 0, translate: `${offset}px 0`, scale: '.8', rotate: `${index ? 18 : -18}deg` }, { opacity: getComputedStyle(orbit).opacity, translate: '0 0', scale: '1', rotate: '0deg' }], 850, delay + index * 80);
      });
    }
  }

  function suspend() {
    disconnect();
    cancelOwned(active);
  }

  function sync() {
    suspend();
    if (away || document.hidden || reduced.matches) return;
    let observing = true;
    const observer = new IntersectionObserver(entries => {
      if (!observing) return;
      entries.filter(entry => entry.isIntersecting && !seen.has(entry.target) && !entry.target.closest('[hidden]')).forEach(({ target }, index) => {
        seen.add(target);
        if (!home) target.classList.add('is-reached');
        observer.unobserve(target);
        reveal(target, targets.get(target), Math.min(index, 2) * (compact.matches ? 40 : 80));
      });
    }, { threshold: .08 });
    // Start an on-screen title at presentation without waiting for a separate observer delivery.
    for (const [target, spec] of targets) {
      if (spec.kind === 'title' && !seen.has(target)) {
        const { top, bottom } = target.getBoundingClientRect();
        if (bottom > 0 && top < window.innerHeight) {
          seen.add(target);
          reveal(target, spec, 0);
        }
      }
      if (!seen.has(target)) observer.observe(target);
    }
    disconnect = () => { observing = false; observer.disconnect(); };
  }

  const options = { signal: lifecycle.signal };
  reduced.addEventListener('change', sync, options);
  compact.addEventListener('change', sync, options);
  document.addEventListener('visibilitychange', sync, options);
  window.addEventListener('pagehide', () => { away = true; suspend(); }, options);
  window.addEventListener('pageshow', event => { if (event.persisted) { away = false; sync(); } }, options);
  sync();
  return () => { lifecycle.abort(); suspend(); };
}

export function stageProgress(top, height, viewport) {
  return Math.max(0, Math.min(1, -top / Math.max(1, height - viewport)));
}

export function initExhibition() {
  const exhibition = document.querySelector('.exhibition');
  const depth = document.querySelector('.hero-depth');
  const hero = depth?.closest('.hero') || depth;
  if (!exhibition && !hero) return () => {};
  const desktop = matchMedia('(min-width: 1000px) and (min-height: 600px) and (hover: hover) and (pointer: fine)');
  const lifecycle = new AbortController();
  let stop = () => {};

  function reset() {
    exhibition?.classList.remove('is-enhanced');
    exhibition?.style.removeProperty('--exhibit-progress');
    if (exhibition) delete exhibition.dataset.scene;
    depth?.style.removeProperty('--hero-shift');
  }

  function sync() {
    stop();
    stop = () => {};
    if (reduced.matches || !('IntersectionObserver' in window)) { reset(); return; }
    if (!desktop.matches) reset();
    // Suspending a hidden page must preserve layout and its restored scroll position.
    if (document.hidden) return;
    const visible = new Set();
    let frame = 0;
    let listening = false;
    let active = true;
    const stage = desktop.matches ? exhibition : null;
    stage?.classList.add('is-enhanced');
    if (stage && !exhibition.dataset.scene) {
      exhibition.dataset.scene = 'crop';
      exhibition.style.setProperty('--exhibit-progress', '0');
    }

    function draw() {
      frame = 0;
      if (!active) return;
      if (stage && visible.has(stage)) {
        const { top, height } = exhibition.getBoundingClientRect();
        const progress = stageProgress(top, height, innerHeight);
        exhibition.style.setProperty('--exhibit-progress', String(progress));
        exhibition.dataset.scene = progress < .5 ? 'crop' : 'retrieval';
      }
      if (hero && visible.has(hero)) {
        const { top, height } = hero.getBoundingClientRect();
        depth.style.setProperty('--hero-shift', `${Math.max(0, Math.min(1, -top / Math.max(1, height))) * (desktop.matches ? 48 : 24)}px`);
      }
    }

    function schedule() {
      if (!frame && active) frame = requestAnimationFrame(draw);
    }

    function trackScroll() {
      if (visible.size && !listening) {
        window.addEventListener('scroll', schedule, { passive: true });
        listening = true;
      } else if (!visible.size && listening) {
        window.removeEventListener('scroll', schedule);
        listening = false;
      }
      if (visible.size) schedule();
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }

    const observer = new IntersectionObserver(entries => {
      if (!active) return;
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      });
      trackScroll();
    });
    [stage, hero].filter(Boolean).forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0) visible.add(element);
      observer.observe(element);
    });
    // Paint restored scroll positions immediately; the observer controls scroll subscriptions.
    draw();
    stop = () => {
      active = false;
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }

  const options = { signal: lifecycle.signal };
  reduced.addEventListener('change', sync, options);
  desktop.addEventListener('change', sync, options);
  document.addEventListener('visibilitychange', sync, options);
  window.addEventListener('resize', sync, { ...options, passive: true });
  window.addEventListener('pagehide', () => stop(), options);
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); }, options);
  sync();
  return () => { lifecycle.abort(); stop(); reset(); };
}
