import records from "../data/records.json";
import { renderResume } from "./resume.mjs";
import { arrow, external, esc, lines, brandMark } from "./shared.mjs";
import { copy } from "../data/content.mjs";
import { professional } from "../data/professional-content.mjs";
import { aboutPage } from "./about.mjs";
import { experiencePage } from "./experience.mjs";
import { achievementsPage } from "./achievements.mjs";
import { workPage } from "./work.mjs";
import { homePage } from "./home.mjs";
export function renderPage(l, key, base, origin) {
  const c = copy[l],
    t = (x) => (typeof x === "object" ? x[l] : x),
    path = base + (l === "en" ? "" : "zh/"),
    asset = base + "assets/";
  const contact = `<section id="contact" class="contact-section section-shell"><p class="eyebrow">LET’S CONNECT</p><h2>${lines(c.footerTitle)}</h2><p>${c.footerText}</p><div class="contact-links"><a class="button button-dark" href="https://www.linkedin.com/in/chi-an-chen-993590315" target="_blank" rel="noopener">LinkedIn ${external}</a><a class="button button-light" href="https://github.com/Chi-An-Chen" target="_blank" rel="noopener">GitHub ${external}</a></div><div class="contact-orbit" aria-hidden="true"><div></div><div></div><span>c·a</span></div></section>
`;
  const opening = `<section class="opening" id="opening" aria-label="${l === "zh" ? "開場：從好奇、理解，到創造" : "Opening: from curiosity, to understanding, to creation"}"><div class="opening-background" aria-hidden="true"></div><div class="opening-top"><span class="opening-monogram" aria-hidden="true">${brandMark}</span><span>CHI-AN CHEN<span class="opening-separator">/</span>RESEARCH & ENGINEERING</span><a class="opening-skip" href="#top">${l === "zh" ? "略過開場" : "Skip intro"} ${external}</a></div><div class="opening-focus" aria-hidden="true"><svg viewBox="0 0 500 500" fill="none"><path class="opening-frame" d="M340 80H170Q80 80 80 170V330Q80 420 170 420H340" pathLength="1"/><circle cx="367" cy="250" r="36"/></svg><span>OBSERVE / UNDERSTAND / CREATE</span></div><div class="opening-center"><div class="opening-track" aria-hidden="true"><i></i><i></i><i></i><span></span></div><div class="opening-lines" lang="en"><p><span class="opening-line-number" aria-hidden="true">01</span><span class="opening-phrase">From <em>curiosity,</em></span></p><p><span class="opening-line-number" aria-hidden="true">02</span><span class="opening-phrase">to <em>understanding,</em></span></p><p><span class="opening-line-number" aria-hidden="true">03</span><span class="opening-phrase">to <em>creation.</em></span></p></div><p class="opening-subtitle">${l === "zh" ? "從好奇、理解，到創造。" : "A way of seeing. A way of making."}</p></div><div class="opening-bottom"><span>PERSONAL PORTFOLIO<span class="opening-year">2026</span></span><a class="opening-enter" href="#top"><span>${l === "zh" ? "進入網站" : "Enter portfolio"}</span><span class="enter-arrow">↓</span></a><span class="opening-place">BASED IN TAIWAN</span></div></section>`;

  const nav =
    l === "zh"
      ? [
          ["home", "首頁"],
          ["work", "專案"],
          ["experience", "經歷"],
          ["achievements", "成果"],
          ["about", "關於"],
          ["resume", "履歷"],
        ]
      : [
          ["home", "Home"],
          ["work", "Work"],
          ["experience", "Experience"],
          ["achievements", "Achievements"],
          ["about", "About"],
          ["resume", "Resume"],
        ];
  const pagePath = (key, locale = l) =>
    base + (locale === "zh" ? "zh/" : "") + (key === "home" ? "" : `${key}/`);
  const titles = {
    experience: l === "zh" ? "經歷" : "Experience",
    achievements: l === "zh" ? "成果與肯定" : "Achievements",
    work: l === "zh" ? "研究與實作" : "Selected work",
    about: l === "zh" ? "關於我" : "About me",
    resume: l === "zh" ? "履歷" : "Résumé",
  };
  const context = { l, c, t, path, asset };
  const bodies = {
    home: () => homePage(context),
    work: () => workPage(context),
    achievements: () => achievementsPage(context),
    experience: () => experiencePage(context),
    about: () => aboutPage(context),
    resume: () => renderResume(l, records, arrow, base),
  };
  const route = pagePath(key),
    title = key === "home" ? c.title : `${titles[key]} — ${c.name}`,
    description = key === "resume" ? t(professional.summary) : c.description;
  const scenery = `<div class="page-scenery" aria-hidden="true"><svg viewBox="0 0 500 500" fill="none"><circle cx="250" cy="250" r="180"/><circle cx="250" cy="250" r="130"/><path d="M250 20v80m0 300v80M20 250h80m300 0h80M85 85l45 45m240 240 45 45"/><rect x="160" y="160" width="180" height="180" rx="30"/></svg></div><span class="page-ordinal" aria-hidden="true">0${nav.findIndex((n) => n[0] === key) + 1}</span>`;
  const pageIntro =
    key === "home"
      ? ""
      : `<div class="page-intro section-shell" id="top">${scenery}<a class="text-link" href="${path}">${l === "zh" ? "首頁" : "Home"}</a><span aria-hidden="true">/</span><h1>${titles[key]}</h1><span class="page-position">0${nav.findIndex((n) => n[0] === key) + 1} / 06</span></div>`;
  const next = {
    home: "work",
    work: "experience",
    experience: "achievements",
    achievements: "about",
    about: "resume",
    resume: "work",
  }[key];
  const onward = `<div class="page-onward section-shell"><span class="eyebrow">${l === "zh" ? "繼續認識我" : "KEEP EXPLORING"}</span><a href="${pagePath(next)}">${nav.find((n) => n[0] === next)[1]} ${arrow}</a></div>`;

  return {
    c,
    nav,
    pagePath,
    path,
    arrow,
    external,
    brandMark,
    contact,
    opening,
    pageIntro,
    onward,
    content: bodies[key](),
    head: `<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">${key === "home" ? `<script data-intro-bootstrap>try{if(!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&sessionStorage.getItem('ca-intro-v2')!=='1')document.documentElement.dataset.intro='show';}catch{}</script>` : ""}<script>if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') { document.documentElement.dataset.entry = 'pending'; window.addEventListener('load', () => { if (!document.body.classList.contains('interactive')) delete document.documentElement.dataset.entry; }, {once:true}); }</script><meta name="color-scheme" content="dark"><meta name="theme-color" content="#0B0F14"><title>${title}</title><meta name="description" content="${esc(description)}"><meta property="og:title" content="${title}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${origin}${route}"><link rel="canonical" href="${origin}${route}"><link rel="alternate" hreflang="zh-Hant" href="${origin}${pagePath(key, "zh")}"><link rel="alternate" hreflang="en" href="${origin}${pagePath(key, "en")}"><link rel="icon" href="${asset}favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${asset}style.css?v=21"><link rel="stylesheet" href="${asset}liquid-glass.css?v=19"><link rel="stylesheet" href="${asset}professional.css?v=24"><link rel="modulepreload" href="${asset}motion.js?v=20"><link rel="modulepreload" href="${asset}ambient-motion.js?v=19">${key === "home" ? `<link rel="stylesheet" href="${asset}opening-background.css"><script type="module" src="${asset}opening-background.js"></script>` : ""}<script type="module" src="${asset}app.js?v=24"></script>`,
    ui: JSON.stringify({
      projects: c.resultLabel,
      papers: c.papers,
      paper: c.paper,
      close: c.close,
      menu: c.menu,
    }).replaceAll("<", "\\u003c"),
  };
}
