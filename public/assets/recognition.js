// Keep continuous motion local to the visible artwork. Entrances and
// disclosure transitions are handled by the shared motion module.
function watchArtwork() {
  const pieces = document.querySelectorAll(".award-symbol, .quote-arc");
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
  watchArtwork();
  linkAwards();
}
