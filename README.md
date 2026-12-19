# Chi-An Chen — AI Research & Engineering

[English](https://chi-an-chen.github.io/personal-website/) · [繁體中文](https://chi-an-chen.github.io/personal-website/zh/)

This repository maintains the bilingual Astro portfolio published on GitHub Pages. English is the root language. The previous Sites project is independent. See [PRODUCT.md](PRODUCT.md) for the audience and scope and [DESIGN.md](DESIGN.md) for the current visual system. The older plans under `docs/` describe previous releases.

## Development

Use Node 22.19.0 and the committed lockfile. Run from the repository root.

```sh
npm ci
npm run check
npm run build
node scripts/check-build.mjs
npm run preview -- --host 127.0.0.1 --port 4321
```

Open [the preview](http://127.0.0.1:4321/personal-website/). The GitHub Actions workflow checks `main` and publishes only `dist/`. The build check covers routes, language metadata, fragments, local assets, public PDFs and browser-independent motion tests.

With Python Playwright and Chrome installed, run the browser checks against the preview.

```sh
python3 tests/test-navigation-browser.py http://127.0.0.1:4321/personal-website
python3 tests/test-poster-browser.py http://127.0.0.1:4321/personal-website
```

The second script also accepts `--engine webkit` or `--engine firefox` if those Playwright browsers are available. Chrome exercises the swipe and drag paths with emulated touch events. Check the native interactions on phones when available.

## Editing the site

- `src/routes.ts` defines Home, Work, Experience, Achievements, About and Résumé in both languages. Keep the project base, alternate locale, section IDs, filters and project hashes intact. `public/assets/legacy.js` maps older URLs. The six compatibility pages have plain fallback links.
- Maintain shared copy, projects, roles and awards in `src/data/content.mjs`, contribution and résumé data in `professional-content.mjs`, and publication and credential records in `records.json`. Page-specific copy lives in `src/templates`. Escape text before interpolating it into HTML. Project illustrations are examples. Keep publication status, actual work and research results tied to the underlying records.
- On a fresh visit the curtain waits for a gesture. A direct fragment link bypasses it. Replay is in the footer. The control between “Chi” and “An” accepts a click, tap, arrow keys or drag. `?mode=engineering` selects the amber state.
- `public/assets/home.js` coordinates the handoff to the hyphen. `opening-glass.js` draws the curtain with an animated CSS fallback. `opening-background.js` draws 53 strokes from a fixed public contribution snapshot. Animation is enabled on all screen sizes and under either OS motion setting. Expensive continuous drawing stops when the scene is out of view or the tab is hidden. Keep the skip and replay affordances, keyboard access and native no-script content.
- Keep module and stylesheet query versions consistent when replacing files. The Latin regular and italic fallback faces under `public/assets/vendor/baskervville` are from `@fontsource/baskervville` 5.3.1 with the included OFL. The displacement map license and source notes accompany `vendor/liquid-glass`.
- About pairs a painted portrait with a blue pencil illustration. Each drawing has 396px and 720px WebP variants. Only the illustrations belong in the site. Keep the reference photograph, raw documents, private records and local review captures out of version control.
- The two curated public résumé PDFs are under `public/assets/resume/`. To regenerate them after a content change, use `scripts/build-resume-pdf.py --help` for fonts and dependencies. Verify both pages and links in both languages. Normal site builds require none of those source materials.
