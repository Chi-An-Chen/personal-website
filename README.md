# Chi-An Chen — Research & Engineering

[English](https://chi-an-chen.github.io/personal-website/) · [繁體中文](https://chi-an-chen.github.io/personal-website/zh/)

GitHub is the maintained source for the bilingual portfolio. This Astro static site follows the published Sites v25 design and content. The original Sites project is independent. The earlier four-page design documents in docs/ describe the previous release.

## Development

Use Node 22.19.0 and the committed lockfile. Run from the repository root.

```sh
npm ci
npm run check
npm run build
node scripts/check-build.mjs
npm run preview -- --host 127.0.0.1 --port 4321
```

Open http://127.0.0.1:4321/personal-website/ . The existing GitHub Actions workflow checks main and publishes only dist/. The build check covers routes, links, fragments, metadata, PDF allowlist and eight motion suites. For optional navigation QA with Python Playwright and Chrome, run `python3 tests/test-navigation-browser.py http://127.0.0.1:4321/personal-website` against the preview.

## Editing

- Edit bilingual copy, projects, roles and awards in src/data/content.mjs. Maintain professional contributions and résumé data in professional-content.mjs and publication and credential records in records.json. Treat template inputs as trusted editorial content. Escape plain text before interpolating it into HTML.
- src/routes.ts defines the six English routes and their zh counterparts. src/components owns layout, navigation, footer and dialog. src/templates contains build-time page fragments that preserve the original DOM and SVG identifiers.
- Public URLs include the project base. Keep the language switch, query filters and detail hashes intact. public/assets/legacy.js maps historical research, publication and role links. Compatibility pages include a normal link for readers without JavaScript.
- Edit original styles and ES modules under public/assets. Preserve the module query versions consistently when changing assets. The introductory WebGL scene loads its React runtime only while the intro is shown. Keep vendor licenses together with their files.
- The only tracked PDFs are the two published résumés. To update them after changing facts, install reportlab and pypdf and run `python3 scripts/build-resume-pdf.py` with Unicode fonts (see --help). Check both pages and links per language. Normal builds need no Python, local fonts, private documents or Sites access.
