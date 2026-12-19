import records from "../data/records.json";
import { renderResume } from "./resume.mjs";
import { arrow, external, esc, brandMark } from "./shared.mjs";
import { copy } from "../data/content.mjs";
import { professional } from "../data/professional-content.mjs";
import { aboutPage } from "./about.mjs";
import { experiencePage } from "./experience.mjs";
import { achievementsPage } from "./achievements.mjs";
import { workPage } from "./work.mjs";
import { homePage, curtain } from "./home.mjs";

const styles = {
  home: ["home", "opening-background"],
  experience: ["professional"],
  resume: ["professional"],
  work: ["work"],
  about: ["recognition"],
  achievements: ["recognition"],
};
const styleVersions = { home: 26, recognition: 27 };

export function renderPage(l, key, base, origin) {
  const c = copy[l];
  const zh = l === "zh";
  const t = (x) => (typeof x === "object" ? x[l] : x);
  const pagePath = (page, locale = l) =>
    base + (locale === "zh" ? "zh/" : "") + (page === "home" ? "" : `${page}/`);
  const path = pagePath("home");
  const asset = base + "assets/";
  const nav = [
    ["work", zh ? "專案" : "Work"],
    ["experience", zh ? "經歷" : "Experience"],
    ["achievements", zh ? "成果" : "Achievements"],
    ["about", zh ? "關於我" : "About"],
  ];
  const titles = {
    experience: zh ? "經歷" : "Experience",
    achievements: zh ? "成果與肯定" : "Achievements",
    work: zh ? "研究與實作" : "Selected work",
    about: zh ? "關於我" : "About me",
    resume: zh ? "履歷" : "Résumé",
  };
  const context = {l, c, t, path, asset};
  const bodies = {
    home: () => homePage(context),
    work: () => workPage(context),
    achievements: () => achievementsPage(context),
    experience: () => experiencePage(context),
    about: () => aboutPage(context),
    resume: () => renderResume(l, records, arrow, base),
  };
  const route = pagePath(key);
  const title = key === "home" ? c.title : `${titles[key]} — ${c.name}`;
  const description = key === "resume" ? t(professional.summary) : c.description;
  const next = {work: "experience", experience: "achievements", achievements: "about", about: "resume", resume: "work"}[key];

  const onward = next ? `<nav class="page-onward section-shell" aria-label="${zh ? "下一頁" : "Next page"}">
    <a href="${pagePath(next)}"><span>${zh ? "下一頁" : "Next"}</span>${titles[next]} ${arrow}</a>
  </nav>` : "";
  const contact = `<section id="contact" class="contact-section section-shell" aria-labelledby="contact-title">
    <h2 id="contact-title">${zh ? "有個問題想聊聊？" : "Have a <em>question?</em>"}</h2>
    <div class="contact-links">
      <a class="text-link" href="https://www.linkedin.com/in/chi-an-chen-993590315" target="_blank" rel="noopener">LinkedIn ${external}</a>
      <a class="text-link" href="https://github.com/Chi-An-Chen" target="_blank" rel="noopener">GitHub ${external}</a>
    </div>
  </section>`;
  const css = ["style", "liquid-glass", ...styles[key]];
  const modules = ["motion", "ambient-motion", ...(key === "home" ? ["home", "opening-background"] : [])];
  // Keep a direct link and a history restoration out of the first-visit curtain.
  const bootstrap = `<script data-intro-bootstrap>
    if(!location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward'){
      let seen=false;
      try{seen=sessionStorage.getItem('ca-intro-v3')==='1'}catch{}
      if(!seen)document.documentElement.dataset.intro='show';
    }
    window.addEventListener('load',()=>{
      if(!document.getElementById('opening')?.hasAttribute('data-ready')) document.documentElement.dataset.intro='skip';
    },{once:true});
  </script>`;

  return {
    c, nav, pagePath, path, arrow, external, brandMark, contact, onward,
    opening: key === "home" ? curtain(zh) : "",
    content: bodies[key](),
    head: `<meta charset="UTF-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <meta name="color-scheme" content="dark">
      <meta name="theme-color" content="#070f21">
      <title>${esc(title)}</title>
      <meta name="description" content="${esc(description)}">
      <meta property="og:title" content="${esc(title)}">
      <meta property="og:description" content="${esc(description)}">
      <meta property="og:type" content="website">
      <meta property="og:url" content="${origin}${route}">
      <link rel="canonical" href="${origin}${route}">
      <link rel="alternate" hreflang="zh-Hant" href="${origin}${pagePath(key, "zh")}">
      <link rel="alternate" hreflang="en" href="${origin}${pagePath(key, "en")}">
      <link rel="icon" href="${asset}favicon.svg?v=25" type="image/svg+xml">
      ${key === "home" ? bootstrap : ""}
      ${css.map(name => `<link rel="stylesheet" href="${asset}${name}.css?v=${styleVersions[name] ?? 25}">`).join("")}
      ${modules.map(name => `<link rel="modulepreload" href="${asset}${name}.js?v=25">`).join("")}
      <script type="module" src="${asset}app.js?v=27"></script>
      ${key === "home" ? `<script type="module" src="${asset}home.js?v=25"></script>` : ""}`,
    ui: JSON.stringify({
      projects: zh ? "個專案" : "projects",
      papers: c.papers,
      paper: c.paper,
      close: c.close,
      menu: c.menu,
    }).replaceAll("<", "\\u003c"),
  };
}
