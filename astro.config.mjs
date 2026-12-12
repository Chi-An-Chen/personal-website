// @ts-check
import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://chi-an-chen.github.io',
  base: '/personal-website',
  output: 'static',
  devToolbar: { enabled: false },
  i18n: { defaultLocale: 'en', locales: ['en', { path: 'zh', codes: ['zh-Hant'] }], routing: { prefixDefaultLocale: false } },
  trailingSlash: 'always',
});
