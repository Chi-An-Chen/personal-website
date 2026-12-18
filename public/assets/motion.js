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
  if (!element.animate) { complete(); return; }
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
        { duration: expanded ? 320 : 180 }, () => {
          details.open = expanded;
          details.classList.remove('disclosure-moving');
        });
      if (expanded) {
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

// Observe once. The unenhanced HTML is always visible and searchable.
// On a direct fragment or history return we keep the landing target still.
export function initReveals() {
  const targets = document.querySelectorAll(
    '.awards-list > div,.publication,.credentials,.quote-bookmark,.education-list > div,'+
    '.timeline > li,.resume-section > article,.resume-role,.page-onward,[data-reveal]'
  );
  const moves = new Set();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    let order = 0;
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting || target.closest('[hidden]')) continue;
      observer.unobserve(target);
      target.classList.add('is-reached');
      // Don't translate an element which has already settled in the viewport.
      // Disclosures, awards and line drawings animate their own details.
      if (target.getBoundingClientRect().top < window.innerHeight*.77 ||
        target.matches(':target,.credentials,.awards-list > div,.quote-bookmark')) continue;
      moves.add(target);
      tween(target,[{opacity:.34,translate:'0 16px'},{opacity:1,translate:'0 0'}],
        {duration:570,delay:Math.min(3,order++)*45},()=>moves.delete(target));
    }
  },{rootMargin:'0px 0px 25px'}) : null;
  for (const node of targets) {
    if (observer) observer.observe(node);
    else node.classList.add('is-reached');
  }
  const settle = () => { for (const target of moves) cancelMotion(target); moves.clear(); };
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) settle(); });
  window.addEventListener('pagehide',settle);
  return () => { observer?.disconnect(); settle(); };
}

// Only read geometry while the page is changing. The timeline and résumé
// point to the item at the reader's eye level rather than a scroll percentage.
export function initReadingPosition() {
  const rows = [...document.querySelectorAll('.timeline > li')];
  const timeline = document.querySelector('.timeline');
  const roles = [...document.querySelectorAll('.role-links a')];
  const links = [...document.querySelectorAll('.resume-sections a')];
  const sections = links.map(a=>document.getElementById(a.hash.slice(1)));
  let current,frame;
  function sync() {
    frame = 0;
    const line = window.innerHeight*.34;
    document.body.classList.toggle('is-scrolled',window.scrollY>32);
    if (rows.length) {
      const top = timeline.getBoundingClientRect().top;
      const bottom = rows.at(-1).getBoundingClientRect().top;
      const point = Math.max(0,Math.min(bottom-top,line-top-15));
      timeline.style.setProperty('--read',point+'px');
      let last = rows[0];
      for (const row of rows) if (row.getBoundingClientRect().top <= line) last = row;
      if (current!==last) {
        current?.classList.remove('is-current');
        last.classList.add('is-current');
        current = last;
        for (const a of roles) {
          if (a.hash==='#'+last.id) a.setAttribute('aria-current','location');
          else a.removeAttribute('aria-current');
        }
      }
    }
    if (links.length) {
      let index = 0;
      sections.forEach((el,i)=>{ if (el.getBoundingClientRect().top<=line) index=i; });
      if (window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-5) index=links.length-1;
      const next = links[index];
      if (current!==next) {
        current?.removeAttribute('aria-current');
        next.setAttribute('aria-current','location');
        current = next;
      }
    }
  }
  const profile = document.querySelector('.resume-profile');
  if (profile && 'ResizeObserver' in window) {
    new ResizeObserver(([entry])=>{
      profile.style.setProperty('--profile-height',entry.contentRect.height+'px');
    }).observe(profile);
  }
  const schedule = ()=>{ if (!frame) frame = requestAnimationFrame(sync); };
  for (const type of ['scroll','resize','pageshow']) window.addEventListener(type,schedule,{passive:true});
  if (timeline && 'ResizeObserver' in window) new ResizeObserver(schedule).observe(timeline);
  sync();
}
