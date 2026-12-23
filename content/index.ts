import fr from "./fr.json";
import en from "./en.json";
import mg from "./mg.json";
import ar from "./ar-AE.json";
export const dictionaries = { fr, en, mg, "ar-AE": ar };
export type Lang = keyof typeof dictionaries;
export type Copy = typeof fr;
export const languages = Object.keys(dictionaries) as Lang[];
export const routes = [
  "",
  "services",
  "work",
  "about",
  "team",
  "contact",
  "faq",
  "privacy",
  "legal",
  "work/vigilyro",
  "work/diago",
];
export const projects = ["Vigilyro", "Diago"];
export const tech = [
  "React",
  "Next.js",
  "Node.js",
  "NestJS",
  "TypeScript",
  "Laravel",
  "PostgreSQL",
  "React Native",
  "Tailwind CSS",
  "Playwright",
];
export const fields = [
  "name",
  "email",
  "company",
  "country",
  "project",
  "budget",
  "deadline",
  "message",
] as const;
export function answers(d: Copy) {
  return [
    d.services.join(" "),
    tech.join(" · "),
    ...projects.map((p, i) => p + " — " + d.projects[i]),
    d.steps.join(" "),
    d.cost,
    d.contact,
    d.team,
    d.features,
    d.security,
    d.mobile,
    d.shop,
    d.greeting,
    ...projects.map((p, i) => p + " — " + d.details[i]),
  ];
}
export const origin = process.env.SITE_URL || "http://127.0.0.1:3000";
