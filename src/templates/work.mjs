import { arrow, external, esc, lines } from "./shared.mjs";
import { projects, roles } from "../data/content.mjs";
import { projectEvidence, sourceLabels } from "../data/professional-content.mjs";
import { projectStudy } from "./project-studies.mjs";

// The index describes the task in one line. The open project starts with the
// question and the author's contribution. Publication states come from the CV.
const stories = {
  crop: {
    topic: { zh: "植物病蟲害辨識", en: "Plant disease and pest recognition" },
    summary: {
      zh: "設計視覺監督資料，調適小型模型，\n做消融與跨域評估。",
      en: "I fine-tune small models and test them across domains.",
    },
    source: { zh: "碩士研究", en: "Master’s research" },
    question: {
      zh: "辨識葉片病徵，\n需要長篇推理嗎？",
      en: "How much reasoning does a model need to spot leaf disease?",
    },
    lead: {
      zh: "我設計視覺監督資料，調適小型視覺語言模型，再用消融與跨域評估，檢查推理長度和辨識表現之間的關係。",
      en: "I fine-tune a small vision-language model on examples I design, then test how the length of its explanation affects plant disease and pest recognition.",
    },
    note: {
      zh: "CROP 在單階段監督式微調中結合三種訊號。視覺描述只記錄影像中的線索，簡短推理以可見病徵為依據，類別標籤則指定辨識目標。",
      en: "One round of supervised fine-tuning combines three signals. A description records visible features without naming a diagnosis. A short rationale ties the decision to those features. A class label gives the recognition target.",
    },
  },
  veritool: {
    topic: { zh: "語言模型的驗證效益", en: "Verification in small language models" },
    summary: {
      zh: "參與訓練資料建構與評估，\n區分答題正確與錯誤恢復。",
      en: "I help build training data and test when a model can fix an error.",
    },
    source: { zh: "合作研究", en: "Collaborative research" },
    question: {
      zh: "多檢查一次，\n模型就能改正錯誤嗎？",
      en: "When does a second check fix a wrong answer?",
    },
    lead: {
      zh: "我參與訓練資料建構與評估，研究小模型在有限的推論預算下，如何解數學題。我們分開評估答題正確率、格式遵循與錯誤恢復能力。",
      en: "I help build training data and test how small models solve math problems on a limited inference budget. We track accuracy, format adherence and error recovery separately.",
    },
  },
  retrieval: {
    topic: { zh: "升學問答系統", en: "Admissions Q&A" },
    summary: {
      zh: "整合檢索、SQL 與 API，\n將服務部署到 Cloud Run。",
      en: "I connected document search, SQL and APIs on Cloud Run.",
    },
    question: {
      zh: "回答升學問題，\n該查簡章還是資料庫？",
      en: "Which source can answer an admissions question?",
    },
    lead: {
      zh: "我整理學校與升學資料，把文件檢索、SQL 查詢、領域提示和 API 串進問答流程，再將服務部署到 GCP Cloud Run，測試 API 功能，協助合作端串接。",
      en: "I prepared admissions data and integrated document search, SQL and domain-specific prompts. I deployed the service to GCP Cloud Run and tested its APIs for our partner.",
    },
    context: {
      zh: "這是與大學問的產學合作（2025.09–2026.06）。系統依問題選擇資料來源，可以單獨檢索文件、查詢結構化資料，或搭配 API 提供的資訊。",
      en: "I worked with 大學問 from September 2025 to June 2026. Each question determines which sources to consult. A single document, a structured query or a combination of sources can supply the evidence for an answer.",
    },
  },
  vision: {
    topic: {
      zh: "指靜脈辨識與醫學影像分割",
      en: "Finger vein recognition and medical image segmentation",
    },
    summary: {
      zh: "研究特徵選擇與影像分割方法。",
      en: "I study how models select features and trace boundaries.",
    },
    question: {
      zh: "辨識紋理與描出邊界，\n模型各要看哪裡？",
      en: "Which details identify a pattern or define a boundary?",
    },
    lead: {
      zh: "我研究如何用競爭式特徵選擇辨識指靜脈，也研究用 Transformer、狀態空間模型、線性注意力與頻域建模來分割乳房腫瘤影像。",
      en: "I study how competitive feature selection helps distinguish finger vein patterns. For breast tumor segmentation, I explore transformers, state space models, linear attention and frequency modeling.",
    },
  },
  data: {
    topic: { zh: "資料處理與推論整合", en: "Data pipelines and inference APIs" },
    summary: {
      zh: "建置資料流程，檢查模型輸出，並整合 API。",
      en: "I prepare data and compare model outputs across runtimes.",
    },
    source: { zh: "工程實作", en: "Engineering" },
    question: {
      zh: "換了執行環境，\n模型輸出還一致嗎？",
      en: "Does the same model give the same answer in another runtime?",
    },
    lead: {
      zh: "在產學合作中，我建立學校與升學資料的蒐集、清理和正規化流程。在 PAPAGO!，我建置模型評估流程、整合推論 API，並比較不同執行環境的輸出。",
      en: "I built workflows to collect, clean and normalize admissions data for university partners. At PAPAGO!, I build evaluation tools, integrate inference APIs and compare model outputs across runtimes.",
    },
    context: {
      zh: "在大學問的專案中，我串接升學資料與查詢流程。在方向教育，我整理美國大學資料，結合學生背景與學校特徵建立錄取機率模型。在 PAPAGO!，我也進行模型轉換，比較不同執行環境的延遲、資源使用與輸出一致性。",
      en: "For 大學問, I integrated admissions data with the query system. For A. LEAGUE, I modeled admission probabilities using student profiles and U.S. college features. At PAPAGO!, I compare latency, resource use and output consistency across runtime environments.",
    },
  },
};

const methodsZh = {
  "Vision-language models": "視覺語言模型",
  "Visual grounding": "視覺證據對齊",
  "Fine-grained recognition": "細粒度辨識",
  "Matched-data ablation": "配對資料消融實驗",
  "Structured supervision": "結構化監督",
  "Error injection": "錯誤注入",
  Evaluation: "模型評估",
  "Document retrieval": "文件檢索",
  "API integration": "API 整合",
  "Vision transformers": "視覺變壓器",
  "State space models": "狀態空間模型",
  "Linear attention": "線性注意力",
  "Frequency modeling": "頻域建模",
  "Spatial processing": "空間資料處理",
};

function projectRow(project, { t }) {
  const { id, name, category } = project;
  const story = stories[id];
  const evidence = projectEvidence[id];
  const status = t(evidence.status ?? story.source ?? sourceLabels[evidence.source]);
  return `<article class="project" id="project-${id}" data-category="${category}">
    <a class="project-open" href="#detail-${id}" data-project="${id}">
      <h2 class="project-name" lang="en">${esc(name)}</h2>
      <div class="project-copy">
        <p class="project-task">${esc(t(story.topic))}</p>
        <p class="project-credit">${lines(t(story.summary))}</p>
      </div>
      <p class="project-source">${esc(status)}</p>
      <span class="project-arrow">${external}</span>
    </a>
  </article>`;
}

function projectNotes(project, { c, l, path, t }) {
  const zh = l === "zh";
  const story = stories[project.id];
  const research = project.category === "research";
  const title = research
    ? zh ? "研究方法" : "Research methods"
    : zh ? "實作細節" : "Implementation";
  const links = projectEvidence[project.id].experience.map((id) => {
    const role = roles.find((r) => r.id === id);
    const label = role.partner ? t(role.partner) : role.org === "NIU" ? t(role.title) : role.org;
    return [`experience/#role-${id}`, label];
  });
  if (project.related) links.unshift(["achievements/#publications", c.related]);
  const resumeSection = ["crop", "retrieval"].includes(project.id) ? "selected-work" : "experience";
  links.push([`resume/#${resumeSection}`, zh ? "查看履歷" : "View résumé"]);
  return `<details class="project-notes">
    <summary>${title} ${arrow}</summary>
    <div class="detail-body">
      ${story.note ? `<p class="detail-section">${esc(t(story.note))}</p>` : ""}
      <p class="detail-section">${esc(t(story.context ?? project.context).trim())}</p>
      <section class="detail-section">
        <h4>${esc(c.methods)}</h4>
        <ul class="method-list">${project.methods.map((method) =>
          `<li>${esc(zh ? methodsZh[method] ?? method : method)}</li>`).join("")}</ul>
      </section>
      <div class="detail-evidence">${links.map(([href, label]) =>
        `<a class="text-link" href="${path}${href}">${esc(label)} ${arrow}</a>`).join("")}</div>
    </div>
  </details>`;
}

function projectDetail(project, index, context) {
  const { l, t } = context;
  const { id, name } = project;
  const zh = l === "zh";
  const next = projects[(index + 1) % projects.length];
  const story = stories[id];
  const evidence = projectEvidence[id];
  const source = t(story.source ?? sourceLabels[evidence.source]);
  return `<article class="project-detail" id="detail-${id}" data-category="${project.category}">
    <a class="detail-back" href="#project-${id}">${arrow} ${zh ? "全部專案" : "All projects"}</a>
    <header class="detail-intro">
      <h2 class="detail-name" lang="en">${esc(name)}</h2>
      <p class="detail-source">${esc(source)}${evidence.status
        ? `<span class="research-status"> · ${esc(t(evidence.status))}</span>` : ""}</p>
    </header>
    <div class="detail-layout">
      <div class="detail-inquiry">
        <h3 class="detail-question">${lines(t(story.question))}</h3>
        <p class="detail-contribution">${esc(t(story.lead))}</p>
      </div>
      ${projectStudy(id, zh)}
      ${projectNotes(project, context)}
    </div>
    <a class="detail-next" href="#detail-${next.id}" data-next-project="${next.id}">
      <span>${zh ? "下一個專案" : "Next project"}</span>
      <strong lang="en">${esc(next.name)}</strong>${arrow}
    </a>
  </article>`;
}

export function workPage(context) {
  const zh = context.l === "zh";
  const labels = zh ? ["全部", "研究", "工程"] : ["All", "Research", "Engineering"];
  return `<section class="work-section section-shell" id="work">
    <header class="page-intro work-intro" id="top">
      <h1>${zh ? "研究與實作" : "Selected work"}</h1>
      <div class="work-toolbar">
        <div class="work-filters glass" role="group" aria-label="${zh ? "專案分類" : "Filter projects"}">
          ${["all", "research", "engineering"].map((id, i) =>
            `<button type="button" data-filter="${id}" aria-pressed="${i === 0}">${labels[i]}</button>`).join("")}
        </div>
        <span class="work-count" role="status">${projects.length} ${zh ? "個專案" : "projects"}</span>
      </div>
    </header>
    <div class="projects">${projects.map((p) => projectRow(p, context)).join("")}</div>
  </section>
  <div class="project-details-fallback section-shell">${projects.map((p, i) => projectDetail(p, i, context)).join("")}</div>`;
}
