export const brandMark =
  '<svg class="brand-mark" viewBox="0 0 51 30" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"><path d="M23.4 5.2C16.5-1.6 2.5 1.4 2.5 14.7C2.5 26 13.6 30 21.8 25.6C28.3 22.2 29.2 10.6 35.8 2.1L48.3 27.1"/><path class="brand-crossbar" d="M24 16.4h15" stroke="#8cbbff"/></g></svg>';
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const lines = (s) => esc(s).replaceAll("\n", "<br>");
export const arrow =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const external =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const plus =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
