import { copy } from "./data/content.mjs";
import { renderPage } from "./templates/render.mjs";

export const pages = [
  "home",
  "work",
  "experience",
  "achievements",
  "about",
  "resume",
] as const;
export type Locale = "en" | "zh";
export type Page = (typeof pages)[number];
export type Props = { locale: Locale; page: Page };
export const routes = (["en", "zh"] as const).flatMap((locale) =>
  pages.map((page) => ({
    params: {
      slug:
        [locale === "zh" ? "zh" : "", page === "home" ? "" : page]
          .filter(Boolean)
          .join("/") || undefined,
    },
    props: { locale, page },
  })),
);
const translations: Record<Locale, typeof copy.en> = copy;
export function model({ locale, page }: Props, site: URL) {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  for (const k of Object.keys(translations.en) as Array<keyof typeof copy.en>)
    if (!translations[locale][k])
      throw Error("Missing copy " + locale + " " + k);
  return renderPage(locale, page, base, site.origin);
}
export type Model = ReturnType<typeof model>;

import { projects, roles, awards } from "./data/content.mjs";
import { projectEvidence } from "./data/professional-content.mjs";
import records from "./data/records.json";

type Bilingual = Record<Locale, string>;
type Project = {
  id: string;
  name: string;
  title: Bilingual;
  summary: Bilingual;
  methods: string[];
};
type Role = { id: string; title: Bilingual; body: Bilingual; date: string };
type Paper = {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: string;
};
const portfolio: {
  projects: Project[];
  roles: Role[];
  awards: { venue: string; name: string | Bilingual }[];
  papers: Paper[];
  evidence: Record<string, { task: Bilingual; credit: Bilingual }>;
} = {
  projects,
  roles,
  awards,
  papers: records.publications,
  evidence: projectEvidence,
};
for (const project of portfolio.projects) {
  if (!portfolio.evidence[project.id])
    throw Error("Missing evidence for " + project.id);
}
