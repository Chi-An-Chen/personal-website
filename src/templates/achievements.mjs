import { arrow, external, esc } from "./shared.mjs";
import { projects, awards } from "../data/content.mjs";
import { projectEvidence } from "../data/professional-content.mjs";
import records from "../data/records.json";

// Each venue has a different ribbon. Rotate copies of one continuous thread
// about its centre to make the contour change as the threads fan out.
const ribbons = {
  AVSS: {
    path: "M-47 2C-43-33-14-44 7-43C38-42 56-16 29 7C3 29-42 50-47 2Z",
    step: 9,
    color: "#669aff",
    light: "#bdfaff",
  },
  IS3C: {
    path: "M-43-18C-44-44-13-50 0-30C13-9 47 9 40 29C32 52 8 44-11 27C-32 9-43 0-43-18Z",
    step: 5,
    color: "#9383ff",
    light: "#ffd8fb",
  },
  ITAOI: {
    path: "M-43-10C-36-17-9-49-5-48C5-47 30-20 42-9Q48-3 41 4L4 42Q0 48-5 42L-44 0Q-48-5-43-10Z",
    step: 3.5,
    color: "#4f9deb",
    light: "#aaffdb",
  },
  ICT: {
    path: "M-24-34C-12-56 10-43 11-13C12 10 54 23 37 35C10 52-21 37-35 25C-60 0-40-6-24-34Z",
    step: 6,
    color: "#fc8c74",
    light: "#ffe9ac",
  },
};

function awardMark(venue) {
  const key = venue.split(" ")[0];
  const { path, step, color, light } = ribbons[key] ?? ribbons.AVSS;
  const stem = `ribbon-${esc(venue.replaceAll(" ", "-"))}`;
  const strands = Array.from({ length: 13 }, (_, i) =>
    `<use href="#${stem}" style="--turn:${((i - 6) * step).toFixed(1)}deg" opacity="${i === 0 || i === 12 ? 1 : 0.67}"/>`,
  ).join("");
  return `<svg class="award-symbol" aria-hidden="true" focusable="false" viewBox="-56 -56 112 112" fill="none">
    <defs>
      <path id="${stem}" d="${path}" pathLength="100"/>
      <linearGradient id="${stem}-ink" x1=".05" x2=".88" y2="1">
        <stop stop-color="${light}"/><stop offset=".4" stop-color="${color}"/>
        <stop offset=".7" stop-color="${light}"/><stop offset="1" stop-color="${color}"/>
      </linearGradient>
    </defs>
    <g class="ribbon-drift"><g class="ribbon-fold" stroke="url(#${stem}-ink)" stroke-width="1.3">${strands}</g>
    <use href="#${stem}" class="ribbon-light" stroke="${light}" stroke-width="1.8"/></g>
  </svg>`;
}

function awardRow(award, t, zh) {
  const paper = records.publications.find(
    (p) => p.award && `${p.venue} ${p.year}` === award.venue,
  );
  const title = esc(t(award.name)).replace(/ · (.+)$/, ' <span class="award-place">· $1</span>');
  return `<div>
    ${awardMark(award.venue)}
    <p class="award-venue">${esc(award.venue)}</p>
    <h2>${paper ? `<a href="#paper-${paper.id}">${title}<span class="sr-only"> · ${zh ? "前往論文" : "View publication"}</span></a>` : title}</h2>
    <span class="award-work">${esc(award.work)}</span>
    ${paper ? arrow : ""}
  </div>`;
}

const copyIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg>`;

function publication(p, c, t, zh) {
  const award = p.award && awards.find((a) => a.venue === `${p.venue} ${p.year}`);
  const terms = [p.title, p.authors, p.venue, p.year, award?.work, award && t(award.name)];
  const citation = `${p.authors} (${p.year}). ${p.title}. ${p.venue}.`;
  return `<article class="publication" id="paper-${p.id}" tabindex="-1" aria-labelledby="title-${p.id}"
    data-year="${p.year}" data-search="${esc(terms.filter(Boolean).join(" ").toLowerCase())}">
    <div class="pub-index">
      <span>${esc(p.venue)}</span> <span>${p.year}</span>
      <svg class="pub-trace" aria-hidden="true" viewBox="0 0 100 22" fill="none" stroke="currentColor">
        <path id="thread-${p.id}" d="M1 15C20 15 26 3 43 9S62 21 77 12Q87 6 99 7" pathLength="100"/>
        <path d="M1 15C23 15 26 20 44 12S74 4 99 7" pathLength="100"/>
        <use class="pub-light" href="#thread-${p.id}" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    </div>
    <div class="pub-main">
      <h3 id="title-${p.id}" lang="${p.lang}">${esc(p.title)}</h3>
      <p class="pub-authors" lang="${p.lang}">${esc(p.authors)}</p>
      ${award ? `<p class="award-mark">${zh ? "團隊獎項" : "Team award"} · ${esc(t(award.name))}</p>` : ""}
    </div>
    <div class="pub-actions">
      ${p.officialUrl ? `<a href="${esc(p.officialUrl)}" target="_blank" rel="noopener">${esc(c.official)} ${external}</a>` : ""}
      <button class="copy-citation glass" type="button" data-citation="${esc(citation)}">${esc(c.citation)} ${copyIcon}</button>
    </div>
  </article>`;
}

export function achievementsPage({ l, c, t, path }) {
  const zh = l === "zh";
  const papers = records.publications;
  const years = [...new Set(papers.map((p) => p.year))].sort().reverse();
  const publicationsTitle = zh ? "論文發表" : "Publications";
  const recognition = `<div class="page-intro section-shell awards-intro" id="top">
      <h1 id="recognition">${zh ? "團隊獎項" : "Team awards"}</h1>
      <div class="recognition-jumps">
        <a class="text-link" href="#publications">${publicationsTitle} ${arrow}</a>
        <a class="text-link" href="${path}about/#credentials">${zh ? "專業認證" : "Credentials"} ${arrow}</a>
      </div>
    </div>
    <section class="recognition-section section-shell" aria-labelledby="recognition">
      <div class="awards-list">${awards.map((a) => awardRow(a, t, zh)).join("")}</div>
    </section>`;
  const publications = `<section id="publications" class="publications-section section-shell" aria-labelledby="publications-title">
    <div class="publications-heading">
      <h2 id="publications-title">${publicationsTitle}</h2>
      <a class="text-link ieee-profile" href="https://ieeexplore.ieee.org/author/325765059341820" target="_blank" rel="noopener">${zh ? "IEEE 作者頁" : "IEEE Author Profile"} ${external}</a>
    </div>
    <p class="publications-intro">${esc(c.publicationIntro)}</p>
    <div class="publication-toolbar">
      <label class="search-field glass">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg>
        <span class="sr-only">${esc(c.search)}</span>
        <input type="search" id="paper-search" placeholder="${zh ? "搜尋論文、作者或會議" : "Search papers, authors or venues"}" autocomplete="off">
      </label>
      <label class="year-field glass">
        <span class="sr-only">${zh ? "發表年份" : "Publication year"}</span>
        <select id="paper-year">
          <option value="all">${esc(c.allYears)}</option>
          ${years.map((year) => `<option value="${year}">${year}</option>`).join("")}
        </select>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </label>
      <span id="paper-count" aria-live="polite" aria-atomic="true">${papers.length} ${esc(c.papers)}</span>
    </div>
    <div class="publications">${papers.map((p) => publication(p, c, t, zh)).join("")}</div>
    <div class="empty-state" hidden>
      <p>${esc(c.noPapers)}</p>
      <button type="button" id="reset-papers" class="button glass">${esc(c.reset)}</button>
    </div>
  </section>`;
  const manuscripts = `<section class="section-shell research-records" aria-labelledby="manuscripts-title">
    <h2 id="manuscripts-title">${zh ? "研究稿件" : "Manuscripts"}</h2>
    ${["crop", "veritool"].map((id) => `<a href="${path}work/#detail-${id}">
      <strong>${esc(projects.find((p) => p.id === id).name)}</strong>
      <span class="research-status">${esc(t(projectEvidence[id].status))}</span>${arrow}
    </a>`).join("")}
  </section>`;
  return recognition + publications + manuscripts;
}
