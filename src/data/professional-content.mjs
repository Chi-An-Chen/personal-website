import { copy, projects, roles, awards } from "./content.mjs";

// Public professional facts shared by Work, Experience, Resume and PDF.
// Publication states and collaboration dates were confirmed on 2026-11-12.
export const sourceLabels = {
  employment: { zh: "公司工作", en: "Employment" },
  collaboration: { zh: "產學合作", en: "Industry–academia" },
  research: { zh: "學術研究", en: "Academic research" },
  mixed: { zh: "跨專案工程經驗", en: "Engineering across projects" },
};

export const projectEvidence = {
  crop: {
    source: "research",
    task: {
      zh: "植物病害與蟲害的多模態影像辨識",
      en: "Multimodal recognition of plant diseases and pests",
    },
    credit: {
      zh: "設計監督資料、調適模型，並進行消融與跨域評估。",
      en: "Design supervision, adapt models, and conduct ablation and cross-domain evaluation.",
    },
    status: { zh: "準備投稿", en: "Manuscript in preparation" },
    experience: [],
  },
  veritool: {
    source: "research",
    task: {
      zh: "小型語言模型的推理格式與驗證效益",
      en: "Reasoning formats and verification in compact language models",
    },
    credit: {
      zh: "參與訓練資料建構與評估，區分答題正確率、格式遵循與錯誤恢復。",
      en: "Contribute data construction and evaluation, distinguishing accuracy, format adherence, and error recovery.",
    },
    status: { zh: "審查中", en: "Under review" },
    experience: [],
  },
  retrieval: {
    source: "collaboration",
    task: {
      zh: "升學諮詢的檢索、SQL 與 API 整合",
      en: "Retrieval, SQL, and API integration for admissions counseling",
    },
    credit: {
      zh: "整理升學資料、串接查詢流程，部署至 Cloud Run 並檢查 API。",
      en: "Prepare admissions data, integrate queries, deploy to Cloud Run, and check APIs.",
    },
    experience: ["unews"],
  },
  vision: {
    source: "research",
    task: {
      zh: "指靜脈辨識與醫學影像分割",
      en: "Finger vein recognition and medical image segmentation",
    },
    credit: {
      zh: "研究競爭式特徵選擇，以及結合 Transformer 與狀態空間模型的分割方法。",
      en: "Study competitive feature selection and segmentation with transformer and state space models.",
    },
    experience: ["medical-imaging", "biometrics"],
  },
  data: {
    source: "mixed",
    task: {
      zh: "資料處理、模型評估與推論整合",
      en: "Data processing, model evaluation, and inference integration",
    },
    credit: {
      zh: "在各自的產學與工作專案中，建置資料流程、檢查模型輸出並整合 API。",
      en: "Build data workflows, check model outputs, and integrate APIs within separate collaboration and employment projects.",
    },
    experience: ["unews", "aleague", "papago"],
  },
};

export const professional = {
  updated: "2026-11-13",
  summary: {
    zh: "專注電腦視覺、多模態模型與 AI 系統整合。從資料與實驗設計，到模型評估及推論介面，讓研究問題形成可以檢查與使用的成果。",
    en: "Working across computer vision, multimodal models, and AI systems. I connect data and experiment design with model evaluation and inference interfaces to turn research questions into inspectable, usable work.",
  },
  skills: [
    {
      title: { zh: "視覺與多模態", en: "Vision & multimodal learning" },
      tools: ["PyTorch", "OpenCV", "Vision transformers", "DoRA"],
      evidence: ["crop", "vision"],
    },
    {
      title: { zh: "資料與模型評估", en: "Data & model evaluation" },
      tools: ["Python", "Pandas", "NumPy", "scikit-learn", "Error analysis"],
      evidence: ["veritool", "data"],
    },
    {
      title: { zh: "檢索與系統整合", en: "Retrieval & system integration" },
      tools: ["RAG", "SQL", "APIs", "GCP Cloud Run", "ONNX Runtime"],
      evidence: ["retrieval", "data"],
    },
  ],
  links: {
    linkedin: "https://www.linkedin.com/in/chi-an-chen-993590315",
    github: "https://github.com/Chi-An-Chen",
  },
};

export function resumeData(locale, records) {
  const t = (value) => (typeof value === "object" ? value[locale] : value);
  const c = copy[locale];
  return {
    locale,
    name: c.name,
    updated: professional.updated,
    summary: t(professional.summary),
    current: `PAPAGO! · ${t(roles[0].title)}`,
    student: c.role,
    links: professional.links,
    experience: roles.map((role) => ({
      id: role.id,
      source: t(sourceLabels[role.kind]),
      org:
        (role.org === "NIU" ? c.niu : role.org) +
        (role.partner ? ` · ${t(role.partner)}` : ""),
      title: t(role.title),
      date: `${role.date}${role.end ? " " + t(role.end) : ""}`,
      bullets: role.bullets ? role.bullets.map(t) : [t(role.body)],
      project: role.project,
    })),
    cases: ["retrieval", "crop"].map((id) => {
      const project = projects.find((item) => item.id === id),
        evidence = projectEvidence[id];
      return {
        id,
        name: project.name,
        source: t(sourceLabels[evidence.source]),
        task: t(evidence.task),
        question: t(project.question),
        contribution: t(evidence.credit),
        context: t(project.context),
        status: evidence.status ? t(evidence.status) : null,
        methods: project.methods,
      };
    }),
    skills: professional.skills.map((skill) => ({
      ...skill,
      title: t(skill.title),
    })),
    education: c.educationItems.map(([date, degree]) => ({
      date,
      degree,
      school: c.niu,
    })),
    researchNote:
      locale === "zh"
        ? "多媒體與智慧技術實驗室（MIT Lab） · 指導教授：夏至賢"
        : "Multimedia & Intelligent Technical Laboratory (MIT Lab) · Advisor: Prof. Chih-Hsien Hsia",
    publications: ["lvit-cb", "transformer-mamba-unet"].map((id) =>
      records.publications.find((item) => item.id === id),
    ),
    researchStates: ["crop", "veritool"].map((id) => ({
      id,
      name: projects.find((p) => p.id === id).name,
      status: t(projectEvidence[id].status),
    })),
    awards: awards
      .filter((item) => ["IS3C 2025", "AVSS 2025"].includes(item.venue))
      .map((item) => ({ ...item, name: t(item.name) })),
    credentials: [
      {
        name: "Microsoft Certified: Azure AI Fundamentals",
        type: locale === "zh" ? "專業認證" : "Professional certification",
      },
      {
        name: "NVIDIA DLI · Building RAG Agents with LLMs",
        type: locale === "zh" ? "課程完成證明" : "Course completion",
      },
    ],
  };
}
