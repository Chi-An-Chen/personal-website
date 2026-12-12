import { resumeData } from "../data/professional-content.mjs";

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function renderResume(locale, records, arrow, base) {
  const d = resumeData(locale, records),
    zh = locale === "zh",
    path = base + (zh ? "zh/" : "");
  const sections = [
    ["experience", zh ? "精選經歷" : "Experience"],
    ["selected-work", zh ? "代表案例" : "Selected work"],
    ["skills", zh ? "能力與工具" : "Skills & tools"],
    ["education-research", zh ? "學歷與成果" : "Education & research"],
    ["contact", zh ? "聯絡" : "Contact"],
  ];
  const workLink = (id) => `${path}work/#detail-${id}`;
  const heading = (index, title, caption = "") =>
    `<header class="resume-section-heading"><span class="eyebrow">${index}</span><h2>${title}</h2>${caption ? `<p>${caption}</p>` : ""}</header>`;
  return `<div class="resume-layout section-shell">
    <aside class="resume-profile" aria-label="${zh ? "專業摘要與章節導覽" : "Professional summary and sections"}">
      <p class="eyebrow">RESEARCH & ENGINEERING</p>
      <h2>${esc(d.name)}</h2>
      ${zh ? '<p class="resume-roman-name">Chi-An Chen</p>' : ""}
      <p class="resume-summary">${esc(d.summary)}</p>
      <div class="resume-current"><span class="status-dot" aria-hidden="true"></span><div><strong>${esc(d.current)}</strong><span>${esc(d.student)}</span></div></div>
      <div class="resume-actions"><a class="button button-dark" href="${base}assets/resume/chi-an-chen-${locale}.pdf" download>${zh ? "下載履歷 PDF" : "Download résumé"} ${arrow}</a><a class="text-link" href="${d.links.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a><a class="text-link" href="${d.links.github}" target="_blank" rel="noopener">GitHub ↗</a></div>
      <nav class="resume-sections" aria-label="${zh ? "履歷章節" : "Résumé sections"}">${sections.map(([id, label], i) => `<a href="#${id}"><span>0${i + 1}</span>${label}${arrow}</a>`).join("")}</nav>
      <p class="resume-updated">${zh ? "內容更新" : "Updated"} · ${d.updated}</p>
    </aside>
    <div class="resume-content">
      <section class="resume-section" id="experience" aria-labelledby="resume-experience-title">
        ${heading("01 / EXPERIENCE", `<span id="resume-experience-title">${zh ? "讓問題更具體。" : "Making the questions concrete."}</span>`)}
        <div class="resume-roles">${d.experience.map((r) => `<article class="resume-role" id="resume-${r.id}"><div class="resume-role-meta"><span class="source-label">${esc(r.source)}</span><span>${esc(r.date)}</span></div><h3>${esc(r.title)}</h3><p class="resume-organization">${esc(r.org)}</p><ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>${r.project ? `<a class="text-link" href="${workLink(r.project)}">${zh ? "相關案例" : "Related work"} ${arrow}</a>` : ""}</article>`).join("")}</div>
        <a class="text-link" href="${path}experience/">${zh ? "查看完整經歷" : "Full experience"} ${arrow}</a>
      </section>
      <section class="resume-section" id="selected-work" aria-labelledby="resume-work-title">
        ${heading("02 / SELECTED WORK", `<span id="resume-work-title">${zh ? "從資料，到可用的成果。" : "From data to usable work."}</span>`, zh ? "兩個切面：把資訊連起來，讓模型看得更清楚。" : "Two perspectives: connecting information and grounding models in visual evidence.")}
        ${d.cases.map((p, i) => `<article class="resume-case"><div class="resume-case-meta"><span class="eyebrow">0${i + 1} / ${esc(p.source)}</span>${p.status ? `<span class="research-status">${esc(p.status)}</span>` : ""}</div><h3>${esc(p.name)}</h3><p class="resume-case-task">${esc(p.task)}</p><dl><dt>${zh ? "問題" : "Question"}</dt><dd>${esc(p.question)}</dd><dt>${zh ? "我的貢獻" : "My contribution"}</dt><dd>${esc(p.contribution)}</dd><dt>${zh ? "方法與脈絡" : "Approach & context"}</dt><dd>${esc(p.context)}</dd></dl><ul class="resume-methods" aria-label="${zh ? "方法與工具" : "Methods and tools"}">${p.methods.map((m) => `<li>${esc(m)}</li>`).join("")}</ul><a class="text-link" href="${workLink(p.id)}">${zh ? "閱讀完整案例" : "Read the case study"} ${arrow}</a></article>`).join("")}
        <a class="text-link" href="${path}work/">${zh ? "探索全部研究與實作" : "Explore all research & engineering"} ${arrow}</a>
      </section>
      <section class="resume-section" id="skills" aria-labelledby="resume-skills-title">
        ${heading("03 / SKILLS", `<span id="resume-skills-title">${zh ? "用在實際問題上的能力。" : "Skills put into practice."}</span>`)}
        <div class="resume-skills">${d.skills.map((s) => `<article><h3>${esc(s.title)}</h3><p>${s.tools.map(esc).join(" · ")}</p><div>${s.evidence.map((id) => `<a class="text-link" href="${workLink(id)}">${{ crop: "CROP", vision: "Vision, in detail", veritool: "VeriTool", data: "Behind the model", retrieval: "Connected answers" }[id]} ${arrow}</a>`).join("")}</div></article>`).join("")}</div>
      </section>
      <section class="resume-section" id="education-research" aria-labelledby="resume-education-title">
        ${heading("04 / EDUCATION & RESEARCH", `<span id="resume-education-title">${zh ? "持續研究，留下證據。" : "Research, with a record."}</span>`)}
        <div class="resume-education">${d.education.map((e) => `<article><span>${esc(e.date)}</span><h3>${esc(e.degree)}</h3><p>${esc(e.school)}</p></article>`).join("")}</div>
        <p class="resume-lab">${esc(d.researchNote)}</p>
        <h3 class="resume-subheading">${zh ? "精選發表與團隊肯定" : "Selected publications & team recognition"}</h3>
        <div class="resume-publications">${d.publications
          .map((p) => {
            const award = d.awards.find(
              (a) => a.venue === `${p.venue} ${p.year}`,
            );
            return `<article><p class="eyebrow">${esc(p.venue)} · ${p.year}</p><h4><a href="${path}achievements/#paper-${p.id}">${esc(p.title)}</a></h4><p>${esc(p.authors)}</p>${award ? `<span class="resume-award">✧ ${esc(award.name)} · ${zh ? "團隊獎項" : "Team award"}</span>` : ""}</article>`;
          })
          .join("")}</div>
        <div class="resume-research-states">${d.researchStates.map((s) => `<a href="${workLink(s.id)}"><strong>${s.name}</strong><span>${esc(s.status)}</span>${arrow}</a>`).join("")}</div>
        <h3 class="resume-subheading">${zh ? "認證與持續學習" : "Credentials & continued learning"}</h3>
        <ul class="resume-credentials">${d.credentials.map((c) => `<li><span>${esc(c.type)}</span><strong>${esc(c.name)}</strong></li>`).join("")}</ul>
        <div class="resume-more"><a class="text-link" href="${path}achievements/">${zh ? "全部發表與成果" : "All publications & recognition"} ${arrow}</a><a class="text-link" href="${path}about/">${zh ? "更多背景與學習紀錄" : "Background & learning"} ${arrow}</a></div>
      </section>
    </div>
  </div>`;
}
