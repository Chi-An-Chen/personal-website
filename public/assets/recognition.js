// Keep the painting and a readable quotation when enhancement is unavailable.
function initPortrait() {
  const control = document.querySelector(".portrait-toggle");
  if (!control) return;
  const sketch = control.querySelector("img");
  const ready = () => { control.hidden = !sketch.naturalWidth; };
  sketch.addEventListener("load", ready);
  sketch.addEventListener("error", ready);
  if (sketch.complete) ready();

  let gesture;
  let dragged = false;
  const isSketch = () => control.getAttribute("aria-pressed") === "true";
  function select(sketchVisible) {
    control.setAttribute("aria-pressed", String(sketchVisible));
    control.removeAttribute("data-dragging");
    control.style.removeProperty("--cut");
  }
  control.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    gesture = { id: event.pointerId, start: event.clientX, box: control.getBoundingClientRect() };
    control.setPointerCapture(event.pointerId);
  });
  control.addEventListener("pointermove", event => {
    if (gesture?.id !== event.pointerId) return;
    if (!dragged && Math.abs(event.clientX - gesture.start) < 5) return;
    dragged = true;
    const { left, width } = gesture.box;
    gesture.cut = Math.min(1, Math.max(0, (event.clientX - left) / width));
    control.toggleAttribute("data-dragging", true);
    control.style.setProperty("--cut", gesture.cut * 100 + "%");
  });
  function finish(event) {
    if (gesture?.id !== event.pointerId) return;
    if (dragged) select(event.type === "pointerup" ? gesture.cut < .5 : isSketch());
    gesture = null;
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    control.addEventListener(type, finish);
  }
  control.addEventListener("click", event => {
    // Pointer release after dragging can also synthesize a click.
    if (!dragged || event.detail === 0) select(!isSketch());
    dragged = false;
  });
  control.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    select(event.key === "ArrowLeft" || event.key === "Home");
  });
}

// Trace the arc from the typeset period to the crest and back. On a stacked
// layout the period enters the hill from the right, clear of the attribution.
function initQuote() {
  const figure = document.querySelector(".quote-bookmark");
  if (!figure || !("ResizeObserver" in window)) return;
  const period = figure.querySelector(".quote-period");
  const dot = figure.querySelector(".ascent-dot");
  const journey = figure.querySelector("#period-journey");
  const svg = dot.ownerSVGElement;
  function measure() {
    const box = period.getBoundingClientRect();
    const screen = svg.getScreenCTM();
    if (!box.width || !screen?.a) return;
    const p = new DOMPoint(box.left + box.width * .53, box.bottom - box.height * .235);
    const { x, y } = p.matrixTransform(screen.inverse());
    const climb = y < 0
      ? `C${x + 42} ${y + 32} 589 131 572 131C434 131 482 27 346 27`
      : `C${x + 42} ${y + 6} -60 134 8 134C156 134 210 27 346 27`;
    journey.setAttribute("d", `M${x} ${y}${climb}`);
    dot.setAttribute("stroke-width", box.height * .109 / screen.a);
    figure.setAttribute("data-rolling", "");
  }
  const observer = new ResizeObserver(measure);
  for (const element of [figure, svg, period]) observer.observe(element);
  document.fonts.ready.then(measure);
}

// Keep continuous motion local to the visible artwork. Entrances and
// disclosure transitions are handled by the shared motion module.
function watchArtwork() {
  const pieces = document.querySelectorAll(".award-symbol, .quote-bookmark");
  if (!pieces.length) return;
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute("data-in-view", entry.isIntersecting);
        }
      })
    : null;
  function update() {
    for (const piece of pieces) {
      if (document.hidden) piece.removeAttribute("data-in-view");
      else if (observer) observer.observe(piece);
      else piece.setAttribute("data-in-view", "");
    }
    if (document.hidden) observer?.disconnect();
  }
  document.addEventListener("visibilitychange", update);
  update();

  const control = document.querySelector(".ascent-control");
  if (control) {
    const arc = control.closest(".quote-arc");
    control.setAttribute("aria-label", control.dataset.pause);
    control.hidden = false;
    control.addEventListener("click", () => {
      const paused = arc.toggleAttribute("data-paused");
      control.setAttribute("aria-label", paused ? control.dataset.play : control.dataset.pause);
    });
  }
}

// A previous year or search selection can hide the paper named by a
// fragment. Clear only conflicting filters, before native fragment scroll.
function linkAwards() {
  const list = document.querySelector(".awards-list");
  if (!list) return;
  const search = document.getElementById("paper-search");
  const year = document.getElementById("paper-year");
  function showPaper(hash) {
    const paper = document.getElementById(hash.slice(1));
    if (!paper?.hidden || !paper.matches(".publication")) return;
    if (!paper.dataset.search.includes(search.value.trim().toLocaleLowerCase())) {
      search.value = "";
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (year.value !== "all" && year.value !== paper.dataset.year) {
      year.value = "all";
      year.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return paper;
  }
  list.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#paper-"]');
    if (link && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      showPaper(link.hash);
    }
  });
  const restore = () => showPaper(location.hash)?.scrollIntoView({ block: "start" });
  window.addEventListener("hashchange", restore);
  restore();
}

export function initRecognition() {
  initPortrait();
  initQuote();
  watchArtwork();
  linkAwards();
}
