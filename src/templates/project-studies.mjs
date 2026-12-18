import { arrow, esc } from "./shared.mjs";

// Native radio groups also drive the static, no-script versions of these
// examples. Each SVG complements the adjacent text and is never a data plot.
function controls(id, title, options, initial) {
  const crop = id === "crop";
  const prefix = crop ? "format" : id;
  const name = crop ? "inference-format" : `${id}-mode`;
  const switches = options.map(([value, label]) => {
    const key = `${prefix}-${value}`;
    return `<input type="radio" name="${name}" id="${key}" value="${value}"${value === initial ? " checked" : ""}>
      <label for="${key}">${esc(label)}</label>`;
  });
  return `<fieldset class="study-controls${crop ? " inference-formats" : ""}">
    <legend>${esc(title)}</legend>
    <div class="study-switch glass">${switches.join("")}<span class="switch-highlight" aria-hidden="true"></span></div>
  </fieldset>`;
}

function trace(d, className = "") {
  return `<path class="study-trace ${className}" pathLength="1" d="${d}"/>`;
}

function crop(zh) {
  const label = `<p class="output-label">[ ${zh ? "預測類別" : "Predicted class"} ]</p>`;
  return {
    title: zh ? "比較輸出格式" : "Compare output formats",
    initial: "rationale",
    caption: zh ? "格式示意，非模型實測結果。" : "Example output format with a generic class label.",
    scenes: [
      ["label", zh ? "只看標籤" : "Label only", label],
      ["rationale", zh ? "簡短理由＋標籤" : "Short rationale + label",
        `<div class="rationale-lines"><p>${zh ? "褐色斑點的邊緣偏黃" : "Brown spots with yellow edges"}</p>${arrow}</div>${label}`],
    ],
  };
}

function veritool(zh) {
  const answer = `<span class="wrong-answer">24<svg viewBox="0 0 50 30" fill="none" aria-hidden="true">${trace("M2 21L48 9")}</svg></span>`;
  return {
    title: zh ? "檢查一道算術題" : "Check a sum",
    initial: "check",
    caption: zh ? "算術示例。模型能否修正錯誤，取決於實驗條件。" : "Arithmetic example. A model’s ability to recover varies by setting.",
    scenes: [
      ["first", zh ? "第一次作答" : "First answer",
        `<p class="sum">17 + 8 = <span>24</span></p>
        <p class="sum-note">${zh ? "第一次作答出錯。" : "The first answer is incorrect."}</p>`],
      ["check", zh ? "驗算" : "Verify",
        `<p class="sum">17 + 8 = ${answer} <span class="sr-only">${zh ? "修正為" : "corrected to"}</span><strong>25</strong></p>
        <p class="sum-note">${zh ? "用減法驗算" : "Check by subtraction"}</p>
        <p class="sum-check">25 − 8 = 17</p>`],
    ],
  };
}

function retrieval(zh) {
  const sources = zh ? ["簡章文件", "資料庫", "API"] : ["Guide", "Database", "API"];
  const prompts = zh
    ? ["申請要準備哪些文件？", "各系有多少名額？", "哪些科系有新公告？"]
    : ["Which documents do I need?", "How many places are available?", "Which programs have new notices?"];
  const labels = zh ? ["文件檢索", "SQL", "SQL + API"] : ["Search", "SQL", "SQL + API"];
  const selected = [[0], [1], [1, 2]];
  const routes = ["M6 54 C86 54 96 14 193 14", "M6 54 H193", "M6 54 C86 54 96 94 193 94"];
  return {
    title: zh ? "切換查詢路徑" : "Explore lookup routes",
    initial: "documents",
    caption: zh ? "查詢路徑示意。一個問題可以搭配多個來源。" : "Example routes. One question can draw on several sources.",
    scenes: ["documents", "sql", "api"].map((value, i) => [
      value, labels[i],
      `<p class="route-question">${prompts[i]}</p>
      <span class="sr-only">${selected[i].map(j => sources[j]).join(", ")}</span>
      <div class="source-map" aria-hidden="true">
        <svg viewBox="0 0 200 108" preserveAspectRatio="none" fill="none">
          ${routes.map(d => `<path class="route-guide" d="${d}"/>`).join("")}
          <circle cx="6" cy="54" r="4"/>
          ${selected[i].map(j => `${trace(routes[j])}<circle cx="193" cy="${14 + j * 40}" r="4"/>`).join("")}
        </svg>
        <ul>${sources.map((source, j) => `<li${selected[i].includes(j) ? ' class="selected-source"' : ""}>${source}</li>`).join("")}</ul>
      </div>`,
    ]),
  };
}

function vision(zh) {
  const pattern = "M6 94 C65 94 76 18 137 32 S235 120 334 42";
  const region = "M171 10 C213 5 217 28 239 46 S236 95 192 104 S143 123 102 91 S91 43 120 36 S147 14 171 10 Z";
  return {
    title: zh ? "比較視覺任務" : "Compare visual tasks",
    initial: "recognition",
    caption: zh ? "以抽象線條示意兩種視覺任務。" : "Abstract examples of two vision tasks.",
    scenes: [
      ["recognition", zh ? "辨識" : "Recognition",
        `<svg class="vision-sample" viewBox="0 0 340 126" fill="none" aria-hidden="true">
          <g class="vision-guides">
            <path d="M6 62C74 80 78 1 154 21S226 94 334 18"/>
            <path d="M6 78C74 97 81 2 161 30S213 100 334 31"/>
            <path d="M6 107C79 101 76 51 130 43S235 123 334 64"/>
            <path d="M6 115C75 116 88 67 135 57S229 131 334 83"/>
          </g>
          ${trace(pattern)}
          <circle cx="137" cy="32" r="4.5"/>
        </svg>
        <p>${zh ? "找出有辨識力的紋理。" : "Find a distinctive pattern."}</p>`],
      ["segmentation", zh ? "分割" : "Segmentation",
        `<svg class="vision-sample" viewBox="0 0 340 126" fill="none" aria-hidden="true">
          <g class="vision-guides">
            <path d="M6 65 C72 90 77 32 114 17 M231 109 C277 38 289 91 334 28"/>
            <path d="M6 82 C72 107 60 65 73 52 M249 114 C290 62 293 102 334 57"/>
            <path d="M6 49 C40 58 68 32 89 21 M235 8 C268 32 284 61 334 9"/>
            <path d="M114 64 C124 37 181 17 206 40 S223 77 191 83 S108 98 114 64Z"/>
          </g>
          <path class="vision-mask" d="${region}"/>${trace(region)}
        </svg>
        <p>${zh ? "沿著邊緣，圈出一個區域。" : "Trace the edge of a region."}</p>`],
    ],
  };
}

function data(zh) {
  const row = (name, middle, mismatch) =>
    `<div class="runtime-row"><span>${zh ? "環境" : "Runtime"} ${name}</span>
      <span>A</span><span${mismatch ? ' class="different-label"' : ""}>${middle}</span><span>C</span></div>`;
  return {
    title: zh ? "比較兩個環境的輸出" : "Compare runtime outputs",
    initial: "mismatch",
    caption: zh ? "以虛構的類別標籤示意一致性檢查。" : "Illustrative class labels for the same three inputs.",
    scenes: ["match", "mismatch"].map((value, i) => [
      value, zh ? ["一致", "有差異"][i] : ["Match", "Mismatch"][i],
      `${row("1", "B", false)}
      <svg class="runtime-lines" viewBox="0 0 300 38" preserveAspectRatio="none" fill="none" aria-hidden="true">
        ${trace("M50 2V36")}${trace(i ? "M150 2V10l5 5-10 8 5 5V36" : "M150 2V36", i ? "different-label" : "")}${trace("M250 2V36")}
      </svg>
      ${row("2", i ? "D" : "B", i === 1)}
      <p class="runtime-verdict">${zh
        ? ["三筆輸出的類別都相同。", "第二筆輸出的類別不同。"][i]
        : ["All three labels agree.", "The second label differs."][i]}</p>`,
    ]),
  };
}

const studies = { crop, veritool, retrieval, vision, data };

export function projectStudy(id, zh) {
  const { title, initial, caption, scenes } = studies[id](zh);
  const isCrop = id === "crop";
  return `<figure class="project-study study-${id}${isCrop ? " crop-method" : ""}">
    ${controls(id, title, scenes, initial)}
    <div class="study-output${isCrop ? " inference-output" : ""}" role="status" aria-atomic="true">
      ${isCrop ? '<div class="study-capsule" aria-hidden="true"></div>' : ""}
      <div class="study-frames">${scenes.map(([value, , markup]) =>
        `<div class="study-scene" data-scene="${value}">${markup}</div>`).join("")}</div>
    </div>
    <figcaption class="concept-caption">${esc(caption)}</figcaption>
  </figure>`;
}
