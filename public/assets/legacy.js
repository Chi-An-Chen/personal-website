// Retain shared URLs from the previous GitHub Pages site.
const { page, locale } = document.body.dataset;
const root = new URL("../", import.meta.url);
const base = new URL(locale === "zh" ? "zh/" : "", root);
const papers = [
  "fahu-mamba",
  "ssiu-net",
  "transformer-mamba-unet",
  "lvit-cb",
  "lvit-cb-itaoi",
  "virtual-try-on-itac",
];
const aliases = {
  home: {
    "site-header": "#top",
    "intro-title": "#top",
    "selected-title": "#exhibition-title",
  },
  research: {
    "agricultural-vlm": "work/#project-crop",
    "reasoning-verification": "work/#project-veritool",
    "visual-research": "work/#project-vision",
    publications: "achievements/#publications",
    "publications-title": "achievements/#publications",
    ...Object.fromEntries(
      papers.map((id, i) => [
        "publication-" + (i + 1),
        "achievements/#paper-" + id,
      ]),
    ),
  },
  experience: {
    roles: "#experience",
    papago: "#role-papago",
    "ai-engineering": "#role-unews",
    "medical-imaging": "#role-medical-imaging",
    biometrics: "#role-biometrics",
    capabilities: "resume/#skills",
    "engineering-work": "work/?category=engineering",
    "retrieval-applications": "work/#project-retrieval",
    "predictive-modeling": "#role-aleague",
    "data-pipelines": "work/#project-data",
    "perception-inference": "work/#project-vision",
  },
  about: {
    recognition: "achievements/#recognition",
    courses: "#nvidia-dli",
    "paper-awards": "achievements/#recognition",
    "competition-awards": "achievements/#recognition",
  },
  certifications: { courses: "about/#nvidia-dli" },
};
const id = location.hash.slice(1);
const map = aliases[page] ?? {};
const target = Object.hasOwn(map, id)
  ? map[id]
  : document.body.dataset.destination;
if (target) {
  const url = new URL(
    target.startsWith("#") ? location.pathname + target : target,
    base,
  );
  if (!url.search) url.search = location.search;
  location.replace(url);
}
