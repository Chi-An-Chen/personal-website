import { arrow, plus, esc } from "./shared.mjs";
import records from "../data/records.json";

// Keep official course titles intact. Only the descriptions are translated.
const courseFocusZh = {
  "course-2": "大型語言模型的應用開發流程",
  "course-3": "以深度學習分析衛星影像",
  "course-4": "檢索增強生成",
  "course-5": "在 Jetson Nano 上開發 AI 應用",
  "course-6": "深度學習基礎",
};

function credentialDate(date, zh) {
  if (!zh) return date.replaceAll("; ", ", ");
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  return date.split("; ").map((part) => {
    const [month, year] = part.split(" ");
    return year ? `${year}.${String(months.indexOf(month) + 1).padStart(2, "0")}` : part;
  }).join("、");
}

function credentialFold(courses) {
  const leaf = courses
    ? "M4 34Q22 5 42 15T85 14"
    : "M5 35L38 12Q42 9 47 11L85 24";
  return `<svg class="credential-fold" aria-hidden="true" viewBox="0 0 90 66" fill="none" stroke="currentColor">
    ${Array.from({ length: 8 }, (_, i) =>
      `<path d="${leaf}" pathLength="100" style="--leaf:${i}" opacity="${(1 - i * 0.088).toFixed(2)}"/>`,
    ).join("")}
  </svg>`;
}

function credentialRow(record, zh) {
  const focus = zh && courseFocusZh[record.id];
  const detail = zh && record.id === "course-5"
    ? "「透過 Jetson Nano 開發人工智慧應用」（2023 年 4 月）與「Getting Started with AI on Jetson Nano」（2025 年 4 月）。"
    : record.detail;
  return `<li>
    <span class="credential-date">${esc(credentialDate(record.date, zh))}</span>
    <div>
      <strong lang="${record.lang ?? "en"}">${esc(record.name)}</strong>
      <p lang="${focus ? "zh-Hant" : "en"}">${esc(record.kind === "course" ? focus || record.focus : record.issuer)}</p>
      ${detail ? `<p class="course-detail">${esc(detail)}</p>` : ""}
    </div>
  </li>`;
}

function credentialList(c, courses, zh) {
  const items = courses ? records.nvidia : records.credentials;
  const heading = courses
    ? `NVIDIA DLI <span class="course-kind">${zh ? "課程完成證書" : "course completions"}</span>`
    : esc(c.credentialSub);
  return `<details class="credentials${courses ? " nvidia-learning" : ""}" id="${courses ? "nvidia-dli" : "credentials"}" open>
    <summary>
      ${credentialFold(courses)}
      <strong>${heading}</strong>
      <span class="detail-plus glass">${plus}</span>
    </summary>
    <div class="disclosure-content">
      <ul>${items.map((record) => credentialRow(record, zh)).join("")}</ul>
    </div>
  </details>`;
}

function camusQuote(zh) {
  return `<figure class="quote-bookmark" lang="en">
    <blockquote>One must imagine <br>Sisyphus <em>happy<span class="quote-period">.</span></em></blockquote>
    <div class="quote-arc">
      <svg viewBox="0 0 580 160" aria-hidden="true" fill="none">
        <defs>
          <linearGradient id="ascent-light">
            <stop stop-color="#367aff" stop-opacity="0"/><stop offset=".3" stop-color="#67bfff"/>
            <stop offset=".57" stop-color="#d7efff"/><stop offset=".8" stop-color="currentColor"/>
            <stop offset="1" stop-color="#a78bff" stop-opacity="0"/>
          </linearGradient>
          <path id="ascent" d="M8 134C156 134 210 27 346 27S434 131 572 131"/>
          <path id="period-journey" pathLength="100"/>
        </defs>
        <g stroke="url(#ascent-light)">
          ${Array.from({ length: 7 }, (_, i) => `<path opacity=".27" d="M8 ${86 + i * 7}C169 154 ${225 + i * 3} ${27 + i * 4} 346 27S457 ${79 + i * 9} 572 ${144 - i * 5}"/>`).join("")}
          <use href="#ascent" stroke-width="1.8"/>
        </g>
        <use class="ascent-trace" href="#period-journey" stroke="currentColor" stroke-opacity=".32"/>
        <use class="ascent-dot" href="#period-journey" stroke="#fcfdff" stroke-linecap="round"/>
      </svg>
      <button hidden type="button" class="ascent-control glass" lang="${zh ? "zh-Hant" : "en"}"
        data-pause="${zh ? "暫停引言動畫" : "Pause quote animation"}"
        data-play="${zh ? "播放引言動畫" : "Play quote animation"}">
        <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
          <path class="pause-arc" d="M5 4h3v12H5zm7 0h3v12h-3z"/>
          <path class="play-arc" d="M6 3 17 10 6 17Z"/>
        </svg>
      </button>
    </div>
    <figcaption>— Albert Camus, <cite>The Myth of Sisyphus</cite></figcaption>
  </figure>`;
}

function portrait({ asset, c, l }) {
  const zh = l === "zh";
  const image = (art, alt, priority) => `<img src="${asset}chi-an-chen-${art}.webp"
    srcset="${asset}chi-an-chen-${art}-small.webp 396w, ${asset}chi-an-chen-${art}.webp 720w"
    sizes="(max-width: 720px) 36vw, (max-width: 1440px) 30vw, 412px"
    width="720" height="960" draggable="false" alt="${esc(alt)}" fetchpriority="${priority}">`;
  return `<div class="about-portrait" data-reveal>
    ${image("painted", c.portrait, "high")}
    <button class="portrait-toggle" type="button" hidden aria-pressed="false"
      aria-label="${zh ? "手繪素描" : "Pencil sketch"}" aria-describedby="portrait-hint">
      ${image("sketch", "", "low")}
      <span class="portrait-handle glass" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="m9 7-5 5 5 5m6-10 5 5-5 5"/>
        </svg>
      </span>
    </button>
    <span hidden id="portrait-hint">${zh ? "輕點或左右拖曳，在彩繪與手繪素描之間切換。" : "Tap or drag horizontally to switch between the painting and the pencil sketch."}</span>
  </div>`;
}

export function aboutPage({ l, c, path, asset }) {
  const zh = l === "zh";
  return `<section id="about" class="about-section" aria-labelledby="profile-name">
    <div class="about-layout page-intro section-shell" id="top">
      <h1 id="profile-name">${esc(c.name)}${zh ? '<span lang="en">Chi-An Chen</span>' : ""}</h1>
      ${portrait({ asset, c, l })}
      <div class="about-copy">
        <p>${esc(c.aboutText)}</p>
        <p>${esc(c.aboutText2)}</p>
        <div class="recognition-jumps">
          <a class="text-link" href="#credentials">${zh ? "專業認證" : "Credentials"} ${arrow}</a>
          <a class="text-link about-resume" href="${path}resume/">${zh ? "查看履歷" : "View résumé"} ${arrow}</a>
        </div>
      </div>
    </div>
    <div class="section-shell">
      ${camusQuote(zh)}
      <section id="education" class="education-section" aria-labelledby="education-title">
        <div>
          <h2 id="education-title">${esc(c.education)}</h2>
          <p>${esc(c.niu)}</p>
        </div>
        <div class="education-list">
          ${c.educationItems.map(([dates, degree]) => `<div>
            <span>${esc(dates)}</span>
            <strong>${esc(degree)}</strong>
          </div>`).join("")}
        </div>
      </section>
      ${credentialList(c, false, zh)}
      ${credentialList(c, true, zh)}
    </div>
  </section>`;
}
