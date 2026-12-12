import { arrow, external, esc } from "./shared.mjs";
import { projects, awards } from "../data/content.mjs";
import { projectEvidence } from "../data/professional-content.mjs";
import records from "../data/records.json";
export function achievementsPage({ l, c, t, path }) {
  const publications = records.publications
    .map((p, i) => {
      const award = p.award
        ? awards.find((a) => a.venue === `${p.venue} ${p.year}`)
        : null;
      return `<article class="publication" id="paper-${p.id}" data-year="${p.year}" data-search="${esc([p.title, p.authors, p.venue, p.year, award?.work].filter(Boolean).join(" ").toLowerCase())}"><div class="pub-index">0${i + 1}</div><div class="pub-main"><div class="pub-meta"><span>${p.venue}</span><span>${p.year}</span>${award ? `<span class="award-mark" title="${c.teamAward}">✧ ${esc(t(award.name))}</span>` : ""}</div><h3>${esc(p.title)}</h3><p class="pub-authors">${esc(p.authors)}</p><div class="pub-actions">${p.officialUrl ? `<a href="${p.officialUrl}" target="_blank" rel="noopener">${c.official} ${external}</a>` : ""}<button class="copy-citation" type="button" data-citation="${esc(`${p.authors} (${p.year}). ${p.title}. ${p.venue}.`)}">${c.citation}<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg></button></div></div></article>`;
    })
    .join("");
  const publicationsSection = `<section id="publications" class="publications-section section-shell"><div class="section-heading"><p class="eyebrow">${c.publicationLabel}</p><h2>${c.publicationTitle}</h2><p>${c.publicationIntro}</p></div><div class="publication-toolbar"><label class="search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><span class="sr-only">${c.search}</span><input type="search" id="paper-search" placeholder="${c.search}" autocomplete="off"></label><label class="year-field"><span class="sr-only">${c.allYears}</span><select id="paper-year"><option value="all">${c.allYears}</option><option value="2025">2025</option><option value="2024">2024</option></select></label><span id="paper-count" aria-live="polite">6 ${c.papers}</span></div><div class="publications">${publications}</div><div class="empty-state" hidden><p>${c.noPapers}</p><button type="button" id="reset-papers" class="button button-dark">${c.reset}</button></div><a class="text-link ieee-profile" href="https://ieeexplore.ieee.org/author/325765059341820" target="_blank" rel="noopener">IEEE Author Profile ${external}</a></section>
`;
  const recognition = `<section id="recognition" class="recognition-section section-shell"><div class="recognition-heading"><div><p class="eyebrow">${c.recognitionSub}</p><h2>${c.recognition}</h2></div><span class="recognition-year">2025</span></div><div class="awards-list">${awards.map((a) => `<div><span class="award-symbol" aria-hidden="true">✧</span><p>${a.venue}</p><h3>${t(a.name)}</h3><span>${a.work}</span></div>`).join("")}</div></section>`;
  const researchRecords = `<section class="section-shell research-records" aria-label="${l === "zh" ? "研究稿件狀態" : "Research manuscript status"}">${["crop", "veritool"].map((id) => `<a href="${path}work/#detail-${id}"><strong>${projects.find((p) => p.id === id).name}</strong><span class="research-status">${t(projectEvidence[id].status)}</span>${arrow}</a>`).join("")}</section>`;
  return recognition + publicationsSection + researchRecords;
}
