import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import config from "../astro.config.mjs";
const base = config.base.replace(/\/?$/, "/");
const root = new URL(base, config.site);
const read = (path) => readFileSync("dist/" + path, "utf8");
const routes = ["", "zh/"].flatMap((prefix) =>
  ["", "work/", "experience/", "achievements/", "about/", "resume/"].map(
    (page) => prefix + page,
  ),
);
const legacy = [
  "research/",
  "zh/research/",
  "education/",
  "honors/",
  "certifications/",
  "skills/",
];
const files = readdirSync("dist", { recursive: true }).sort();
assert.deepEqual(
  files.filter((f) => f.endsWith(".html")),
  [...routes, ...legacy]
    .map((r) => r + "index.html")
    .concat("404.html")
    .sort(),
);
assert.deepEqual(
  files.filter((f) => /\.pdf$/i.test(f)),
  ["assets/resume/chi-an-chen-en.pdf", "assets/resume/chi-an-chen-zh.pdf"],
);
const sitemap = read("sitemap.xml");
for (const file of files.filter((f) => f.endsWith(".html"))) {
  const html = read(file);
  const route = file.replace(/index\.html$/, "");
  const url = new URL(route, root);
  assert(
    !/chatgpt\.site|reference_data|\/Users\/|\.openai\/|cdn-cgi|\bundefined\b/.test(
      html,
    ),
    file,
  );
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, file);
  if (routes.includes(route)) {
    assert.equal((html.match(/<h1(?: |>|\n)/g) ?? []).length, 1, file);
    for (const id of ["top", "main", "contact"])
      assert(ids.includes(id), file + " #" + id);
    for (const [, refs] of html.matchAll(/\saria-(?:labelledby|controls|describedby)="([^"]+)"/g)) {
      for (const id of refs.split(" ")) {
        // Dialog headings are instantiated from a selected project at open.
        if (id !== "dialog-title") assert(ids.includes(id), file + " " + id);
      }
    }
    assert(sitemap.includes("<loc>" + url.href + "</loc>"));
    assert(html.includes('rel="canonical" href="' + url.href + '"'));
    assert(
      html.includes(
        'lang="' + (route.startsWith("zh/") ? "zh-Hant" : "en") + '"',
      ),
    );
    assert.equal((html.match(/rel="alternate"/g) || []).length, 2);
    assert.equal(html.includes('id="opening"'), ["", "zh/"].includes(route));
    if (route.endsWith("about/")) {
      const quote = html.match(/<blockquote>(.+?)<\/blockquote>/)?.[1] ?? "";
      assert.equal(quote.replace(/<[^>]*>/g, ""), "One must imagine Sisyphus happy.", file);
      assert(quote.includes('<em>happy<span class="quote-period">.</span></em>'), file);
      for (const art of ["painted", "sketch"]) {
        assert(html.includes(`chi-an-chen-${art}-small.webp 396w`), file);
        assert(html.includes(`chi-an-chen-${art}.webp 720w`), file);
      }
      assert(html.includes("Albert Camus, <cite>The Myth of Sisyphus</cite>"), file);
      for (const id of ["education", "credentials", "nvidia-dli"])
        assert(ids.includes(id), file + " #" + id);
    }
    if (route.endsWith("work/"))
      assert.equal(
        ids.filter((id) =>
          /^detail-(crop|data|vision|retrieval|veritool)$/.test(id),
        ).length,
        5,
      );
    if (route.endsWith("achievements/"))
      assert.equal((html.match(/class="publication"/g) || []).length, 6);
  } else if (legacy.includes(route)) assert(html.includes("noindex"));
  for (const [, key, value] of html.matchAll(
    /\s(href|src|srcset)="([^"]*)"/g,
  )) {
    for (const target of key === "srcset"
      ? value.split(",").map((x) => x.trim().split(" ")[0])
      : [value]) {
      const link = new URL(target, url);
      if (link.origin !== root.origin) {
        assert(
          ["github.com", "www.linkedin.com", "ieeexplore.ieee.org"].includes(
            link.hostname,
          ) && link.protocol === "https:",
          target,
        );
        continue;
      }
      assert(link.pathname.startsWith(base), target);
      const local =
        link.pathname.slice(base.length) +
        (link.pathname.endsWith("/") ? "index.html" : "");
      assert(existsSync("dist/" + local), local);
      if (link.hash)
        assert(
          read(local).includes('id="' + link.hash.slice(1) + '"'),
          file + " " + target,
        );
    }
  }
}
execFileSync(
  process.execPath,
  [
    "--test",
    ...readdirSync("tests")
      .filter((f) => f.endsWith(".mjs"))
      .map((f) => "tests/" + f),
  ],
  { stdio: "inherit" },
);
