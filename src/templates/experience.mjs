import { arrow, plus, esc } from "./shared.mjs";
import { roles } from "../data/content.mjs";
import { sourceLabels } from "../data/professional-content.mjs";

const areas = {
  papago: { en: "PAPAGO!", zh: "PAPAGO!" },
  unews: { en: "Admissions counseling", zh: "升學諮詢" },
  aleague: { en: "Admissions modeling", zh: "錄取預測" },
  "medical-imaging": { en: "Medical imaging", zh: "醫學影像" },
  biometrics: { en: "Biometrics", zh: "生物特徵辨識" },
};

export function experiencePage({ l, c, t, path }) {
  const zh = l === "zh";
  function role(r) {
    const partner = r.partner ? ` <span class="role-partner"><span aria-hidden="true">· </span>${esc(t(r.partner))}</span>` : "";
    return `<li id="role-${r.id}">
      <span class="timeline-event" aria-hidden="true"></span>
      <div class="timeline-info">
        <span class="timeline-date">${esc(r.date)}${r.end ? " " + esc(t(r.end)) : ""}</span>
        <span class="source-label">${esc(t(sourceLabels[r.kind]))}</span>
      </div>
      <details open>
        <summary>
          <h2><span class="role-org">${esc(r.org === "NIU" ? c.niu : r.org)}${partner}</span>
          <span class="role-title">${esc(t(r.title))}</span></h2>
          <span class="detail-plus glass">${plus}</span>
        </summary>
        <div class="disclosure-content">
          <p>${esc(t(r.body))}</p>
          ${r.bullets ? `<ul class="role-bullets">${r.bullets.map(b=>`<li>${esc(t(b))}</li>`).join("")}</ul>` : ""}
          ${r.project ? `<a class="text-link role-project" href="${path}work/#detail-${r.project}">${zh ? "查看相關專案" : "Related project"} ${arrow}</a>` : ""}
        </div>
      </details>
    </li>`;
  }
  return `<section class="experience-layout page-intro section-shell" id="top">
    <div class="experience-index">
      <h1 id="experience">${zh ? "經歷" : "Experience"}</h1>
      <nav class="role-links" aria-label="${zh ? "工作與研究經歷" : "Roles"}">
        ${roles.map(r=>`<a href="#role-${r.id}">${esc(t(areas[r.id] ?? r.title))}</a>`).join("")}
      </nav>
      <a class="text-link experience-resume" href="${path}resume/">${zh ? "閱讀履歷" : "Read the résumé"} ${arrow}</a>
    </div>
    <ol class="timeline">${roles.map(role).join("")}</ol>
  </section>`;
}
