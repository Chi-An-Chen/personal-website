import { arrow, brandMark, esc, external } from "./shared.mjs";
import { projects } from "../data/content.mjs";

const prompts = {
  crop: { en: "How much reasoning does it take to spot a diseased leaf?", zh: "要辨認一片葉子的病徵，需要多少推理？" },
  veritool: { en: "When is it worth checking an answer twice?", zh: "什麼時候，值得再驗證一次答案？" },
  retrieval: { en: "Where should an admissions chatbot look for an answer?", zh: "回答升學問題，系統該從哪裡找依據？" },
  vision: { en: "Which details reveal the boundary of a tumor?", zh: "哪些影像細節能勾勒出腫瘤的邊界？" },
  data: { en: "What happens between raw data and a prediction?", zh: "從原始資料到預測結果，中間有哪些步驟？" },
};

export function curtain(zh) {
  return `<section class="opening" id="opening" aria-label="${zh ? "開場" : "Introduction"}">
    <div class="opening-background" aria-hidden="true">
      <canvas class="curtain-pleats"></canvas>
      <canvas class="curtain-wave"></canvas>
    </div>
    <div class="opening-top">
      <span class="signature">${brandMark}<span>Chi-An Chen</span></span>
      <a class="opening-skip" href="#top">${zh ? "略過開場" : "Skip intro"} ${external}</a>
    </div>
    <p class="question">
      ${zh ? "從一個問題開始" : 'It starts with <em>a question</em>'}<span class="period">${zh ? "。" : "."}</span>
    </p>
    <a class="opening-enter" href="#top">
      <span class="enter-arrow glass">${arrow}</span>
      <span class="wide-copy">${zh ? "點擊或向下捲動進入" : "Click or scroll to enter"}</span>
      <span class="short-copy">${zh ? "輕觸或上滑進入" : "Tap or swipe up"}</span>
    </a>
  </section>
  <canvas class="curtain-edge" aria-hidden="true"></canvas>
  <span class="flying-period" aria-hidden="true"></span>`;
}

export function homePage({l, path, t}) {
  const zh = l === "zh";
  const project = id => `${path}work/#detail-${id}`;
  const modeLabel = zh ? "切換至工程" : "Engineering mode";
  return `<section class="hero" id="top" aria-labelledby="hero-name">
    <div class="hero-light" aria-hidden="true"></div>
    <div class="hero-main">
      <p class="discipline">${zh ? "AI 研究與工程" : "AI Research &amp; Engineering"}</p>
      <h1 id="hero-name" tabindex="-1" class="sr-only">${zh ? "陳麒安 Chi-An Chen" : "Chi-An Chen"}</h1>
      <div class="hero-name">
        ${zh ? '<span class="name-zh" aria-hidden="true">陳麒安</span>' : ""}
        <div class="roman-name" lang="en">
          <span class="given-name"><span aria-hidden="true">Chi</span><button type="button" class="hyphen" role="switch" aria-label="${modeLabel}" aria-checked="false" aria-controls="profiles" disabled><span class="hyphen-glass"><span class="hyphen-knob"></span></span></button><span aria-hidden="true">An</span></span><span class="surname" aria-hidden="true">Chen</span>
        </div>
      </div>
      <div class="modes" role="group" aria-label="${zh ? "工作方向" : "Focus"}">
        <button data-mode="research" type="button" aria-pressed="true" aria-controls="research" disabled>${zh ? "研究" : "Research"}</button>
        <button data-mode="engineering" type="button" aria-pressed="false" aria-controls="engineering" disabled>${zh ? "工程" : "Engineering"}</button>
        <span class="mode-underline" aria-hidden="true"></span>
      </div>
      <div id="profiles" class="profiles" aria-live="polite" aria-atomic="true">
        <div id="research" class="profile">
          <p>${zh ? '我研究小型 AI 模型如何看懂影像，<span class="break-here">以及它們何時能修正推理錯誤。</span>' : 'I study how small AI models read images <wbr>and when they can correct a mistake.'}</p>
          <div class="project-links"><a class="text-link" href="${project("crop")}">CROP ${external}</a><a class="text-link" href="${project("veritool")}">VeriTool ${external}</a></div>
        </div>
        <div id="engineering" class="profile" hidden>
          <p>${zh ? '我把文件檢索和資料庫查詢<span class="break-here">整合進升學問答系統。</span>' : 'I connected search and SQL queries <wbr>in an admissions Q&amp;A service.'}</p>
          <div class="project-links"><a class="text-link" href="${project("retrieval")}">${zh ? "看升學查詢系統" : "Explore Connected answers"} ${arrow}</a></div>
        </div>
      </div>
    </div>
    <canvas class="hero-wave" aria-hidden="true"></canvas>
    <div class="hero-foot">
      <p><a href="${path}about/"><span class="wide-copy">${zh ? "國立宜蘭大學資工碩士生" : "M.S. student at National Ilan University"}</span><span class="short-copy">${zh ? "宜蘭大學資工碩士生" : "M.S. student at NIU"}</span></a><span class="divider">·</span><a href="${path}experience/#role-papago">${zh ? "PAPAGO! 研發實習生" : "R&amp;D intern at PAPAGO!"}</a></p>
      <a class="index-down" href="#exhibition-title">${zh ? `全部 ${projects.length} 個專案` : `All ${projects.length} projects`} ${arrow}</a>
    </div>
  </section>
  <section class="section-shell question-index" aria-labelledby="exhibition-title">
    <header>
      <h2 id="exhibition-title">${zh ? "我在探索的問題" : "Questions I’ve explored"}</h2>
      <a class="text-link" href="${path}work/">${zh ? "瀏覽專案" : "Browse work"} ${arrow}</a>
    </header>
    <ol>${projects.map((p, i) => `<li data-reveal>
      <a href="${project(p.id)}" data-field="${p.category}">
        <span class="item-index" aria-hidden="true">0${i + 1}</span>
        <span class="item-name">${esc(p.name)}</span>
        <span class="item-ask">${esc(t(prompts[p.id]))}</span>
        ${external}
      </a></li>`).join("")}
    </ol>
  </section>`;
}
