const host = document.querySelector('.opening-background');
const page = document.documentElement;
let root = null;
let loading = false;
let onPage = true;

// The existing intro controls own this attribute, including on manual replay.
function showing() {
  return onPage && page.dataset.intro === 'show';
}

async function syncBackground() {
  if (!showing()) {
    root?.unmount();
    root = null;
    return;
  }
  if (root || loading || document.hidden) return;
  loading = true;
  try {
    const { mountBackground } = await import('./opening-glass.js');
    if (showing() && !document.hidden) root = mountBackground(host);
  } catch {
    // The host already paints the site's solid paper color.
  } finally {
    loading = false;
  }
}

new MutationObserver(syncBackground).observe(page, {
  attributes: true,
  attributeFilter: ['data-intro'],
});
document.addEventListener('visibilitychange', syncBackground);
window.addEventListener('pagehide', () => { onPage = false; syncBackground(); });
window.addEventListener('pageshow', () => { onPage = true; syncBackground(); });
syncBackground();
