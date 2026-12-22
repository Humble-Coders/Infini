/** Industries a case study can belong to. `id` is the industry page's slug, which is also its document id. */
export const CASE_STUDY_INDUSTRIES = [
  { id: "aerospace", name: "Aerospace" },
  { id: "cutting-tools", name: "Cutting Tools" },
  { id: "medical-implants", name: "Medical Implants" },
  { id: "gears-transmission", name: "Gears & Transmission" },
  { id: "additive-manufacturing", name: "Additive Manufacturing" },
  { id: "plastic-injection-molds", name: "Plastic Injection Molds" },
  { id: "forge-stamping-die", name: "Forge, Stamping & Die" },
  { id: "powder-metallurgy", name: "Powder Metallurgy" },
];

/*
 * The admin screen used to store "Medical" for the option labelled "Medical Implants".
 * "Automotive" and "Precision Engineering" are left alone: they name no industry page,
 * so an editor has to choose where those studies belong.
 */
const RENAMED: Record<string, string> = { medical: "medical-implants" };

/** The industry id for a stored id or a typed name. A value that matches no industry page keeps its own id. */
export function caseStudyIndustryId(idOrName: string | undefined): string {
  const id = (idOrName ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return RENAMED[id] ?? id;
}

/** The industry's display name, or undefined when the id has no industry page. */
export function caseStudyIndustryName(id: string): string | undefined {
  return CASE_STUDY_INDUSTRIES.find((industry) => industry.id === id)?.name;
}
