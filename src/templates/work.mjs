import { arrow, plus, esc, lines, mini, cropDiagram } from "./shared.mjs";
import { projects, roles } from "../data/content.mjs";
import {
  projectEvidence,
  sourceLabels,
} from "../data/professional-content.mjs";
export function workPage({ l, c, t, path }) {
  const projectList = projects
    .map((p) => {
      const evidence = projectEvidence[p.id];
      return `<article class="project ${p.color}" id="project-${p.id}" data-category="${p.category}">
     <div class="project-lead">
       <a class="project-open project-bottom" href="#detail-${p.id}" data-project="${p.id}">
         <span class="project-name">${esc(p.name)}</span>
         <span class="project-action">${c.detail}<span class="circle-link">${plus}</span></span>
       </a>
       <p class="project-task">${esc(t(evidence.task))}</p>
     </div>
     <div class="project-visual">${mini(p, l)}<span class="visual-note">${c.conceptual}</span></div>
     <div class="project-copy">
       <p class="eyebrow">${p.code} / ${t(p.tag)}</p>
       <div class="project-source"><span class="source-label">${t(sourceLabels[evidence.source])}</span>${evidence.status ? `<span class="research-status">${t(evidence.status)}</span>` : ""}</div>
       <h3>${lines(t(p.title))}</h3>
       <p class="project-credit"><strong>${c.approach}</strong>${esc(t(evidence.credit))}</p>
     </div>
   </article>`;
    })
    .join("");
  const details = projects
    .map(
      (p) =>
        `<article class="project-detail" id="detail-${p.id}"><div class="detail-intro ${p.color}"><div class="detail-art" aria-hidden="true">${mini(p, l, "detail")}</div><p class="eyebrow">${t(p.tag)}</p><p class="detail-name">${p.name}</p><h2>${lines(t(p.title))}</h2>${projectEvidence[p.id].status ? `<p class="research-status">${t(projectEvidence[p.id].status)}</p>` : ""}</div><div class="detail-body"><section class="detail-section"><h3><span aria-hidden="true">01</span>${c.question}</h3><p class="detail-question">${esc(t(p.question))}</p></section><section class="detail-section"><h3><span aria-hidden="true">02</span>${c.approach}</h3><p>${esc(t(p.contribution))}</p></section><section class="detail-section"><h3><span aria-hidden="true">03</span>${c.context}</h3><p>${esc(t(p.context))}</p></section><section class="detail-section"><h3><span aria-hidden="true">04</span>${c.methods}</h3><ul class="method-list">${p.methods.map((m) => `<li>${m}</li>`).join("")}</ul></section>${p.id === "crop" ? cropDiagram(l) : ""}${p.related ? `<a class="text-link detail-publications" href="${path}achievements/#publications">${c.related} ${arrow}</a>` : ""}<div class="detail-evidence">${projectEvidence[
          p.id
        ].experience
          .map((id) => {
            const role = roles.find((r) => r.id === id);
            return `<a class="text-link" href="${path}experience/#role-${id}">${role.partner ? t(role.partner) : role.org === "NIU" ? t(role.title) : role.org} ${arrow}</a>`;
          })
          .join(
            "",
          )}<a class="text-link" href="${path}resume/#${["crop", "retrieval"].includes(p.id) ? "selected-work" : "experience"}">${l === "zh" ? "查看履歷" : "View résumé"} ${arrow}</a></div><a class="detail-back text-link" href="#project-${p.id}">${c.nav[0]} ${arrow}</a></div></article>`,
    )
    .join("");
  const work = `<section id="work" class="work-section section-shell"><div class="section-heading"><p class="eyebrow">${c.workLabel}</p><div class="heading-row"><h2>${lines(c.workTitle)}</h2><p>${c.workIntro}</p></div></div><div class="work-toolbar"><div class="segmented work-filters" role="group" aria-label="${l === "zh" ? "作品分類" : "Filter work"}">${["all", "research", "engineering"].map((id, i) => `<button type="button" data-filter="${id}" aria-pressed="${i === 0}">${c.filters[i]}</button>`).join("")}</div><span class="work-count" aria-live="polite">05 ${c.resultLabel}</span></div><div class="projects">${projectList}</div></section>
`;
  return work + `<div class="project-details-fallback">${details}</div>`;
}
