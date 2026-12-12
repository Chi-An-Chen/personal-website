import { createDisplacementMap } from './vendor/liquid-glass/lens.js?v=18';

let controller = null;
let nextID = 0;

function supportsRefraction() {
  if (!globalThis.CSS?.supports('backdrop-filter', 'url("#glass-refraction")')) return false;
  // Some engines parse SVG backdrop URLs without actually applying the referenced filter.
  const { userAgent, userAgentData } = navigator;
  if (userAgentData?.mobile || /Android|iPhone|iPad|iPod|CriOS|EdgiOS|FxiOS/.test(userAgent)) return false;
  if (userAgentData?.brands?.length) return userAgentData.brands.some(({ brand }) => brand === 'Chromium');
  return /\b(?:Chrome|Chromium|Edg)\/\d+/.test(userAgent);
}

// Keep a single header map across ordinary page navigations in this tab.
function headerMap(width, height, radius) {
  const key = 'portfolio-header-lens-v1';
  const geometry = [width, height, radius].join('/');
  try {
    const cached = JSON.parse(sessionStorage.getItem(key));
    if (cached?.geometry === geometry && cached.map?.url?.startsWith('data:image/png;base64,') &&
        cached.map.scale > 0 && cached.map.scale <= 24) return cached.map;
  } catch { /* Storage is optional. */ }
  const map = createDisplacementMap(width, height, radius);
  if (map && map.url.length < 100000) {
    try { sessionStorage.setItem(key, JSON.stringify({ geometry, map })); } catch { /* Use the in-memory copy. */ }
  }
  return map;
}

function svgElement(name, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [attribute, value] of Object.entries(attributes)) element.setAttribute(attribute, value);
  return element;
}

export function initGlassSurfaces() {
  if (controller) return controller;
  const header = document.querySelector('.site-header');
  if (!header || typeof MutationObserver === 'undefined' || !supportsRefraction()) return { dispose() {} };
  const dialog = document.querySelector('#project-dialog');
  const topbar = dialog?.querySelector('.dialog-topbar');
  const desktop = matchMedia('(min-width: 801px) and (hover: hover) and (pointer: fine)');
  const staticMode = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)');
  let id;
  do { id = `portfolio-glass-refraction-${++nextID}`; } while (document.getElementById(id));
  const svg = svgElement('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
  svg.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;overflow:hidden';
  const defs = svgElement('defs', {});
  const filter = svgElement('filter', {
    id, x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'
  });
  const image = svgElement('feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'displacement' });
  const refraction = svgElement('feDisplacementMap', {
    x: 0, y: 0, in: 'SourceGraphic', in2: 'displacement', xChannelSelector: 'R', yChannelSelector: 'G'
  });
  filter.append(image, refraction);
  defs.append(filter);
  svg.append(defs);

  const events = new AbortController();
  const mutation = new MutationObserver(sync);
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  const cache = new Map();
  let surface = null, applied = null, frame = 0;
  let away = false, disposed = false;

  function desiredSurface() {
    if (disposed || away || document.hidden || !desktop.matches || staticMode.matches) return null;
    if (dialog?.open) return topbar;
    return document.documentElement.dataset.intro === 'show' ? null : header;
  }

  function clearSurface() {
    surface?.classList.remove('has-glass-lens');
    surface?.style.removeProperty('--glass-refraction');
    applied = null;
  }

  function move(next) {
    if (surface === next) return;
    cancelAnimationFrame(frame);
    frame = 0;
    resize?.disconnect();
    clearSurface();
    surface = next;
    if (surface) resize?.observe(surface);
    else svg.remove();
  }

  function schedule() {
    if (!frame && surface) frame = requestAnimationFrame(apply);
  }

  function sync() {
    move(desiredSurface());
    schedule();
  }

  function apply() {
    frame = 0;
    if (surface !== desiredSurface()) { sync(); return; }
    if (!surface) return;
    const width = surface.offsetWidth, height = surface.offsetHeight;
    const radius = Number.parseFloat(getComputedStyle(surface).borderTopLeftRadius) || 0;
    let entry = cache.get(surface);
    if (!entry || entry.width !== width || entry.height !== height || entry.radius !== radius) {
      let map = null;
      if (width > 0 && height > 0) {
        try { map = surface === header ? headerMap(width, height, radius) : createDisplacementMap(width, height, radius); } catch { /* Base backdrop blur stays active. */ }
      }
      entry = { width, height, radius, map };
      cache.set(surface, entry);
    }
    if (entry === applied) return;
    clearSurface();
    applied = entry;
    if (!entry.map?.url || !Number.isFinite(entry.map.scale)) { svg.remove(); return; }
    for (const element of [filter, image, refraction]) {
      element.setAttribute('width', width);
      element.setAttribute('height', height);
    }
    image.setAttribute('href', entry.map.url);
    refraction.setAttribute('scale', entry.map.scale);
    if (!svg.isConnected) document.body.append(svg);
    surface.style.setProperty('--glass-refraction', `url("#${id}")`);
    surface.classList.add('has-glass-lens');
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    events.abort();
    mutation.disconnect();
    move(null);
    svg.remove();
    cache.clear();
    controller = null;
  }

  const options = { passive: true, signal: events.signal };
  mutation.observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro'] });
  if (dialog) mutation.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  desktop.addEventListener('change', sync, options);
  staticMode.addEventListener('change', sync, options);
  document.addEventListener('visibilitychange', sync, options);
  window.addEventListener('resize', schedule, options);
  window.addEventListener('pagehide', event => {
    if (!event.persisted) { dispose(); return; }
    away = true;
    sync();
  }, options);
  window.addEventListener('pageshow', () => { away = false; sync(); }, options);
  controller = { dispose };
  sync();
  return controller;
}
