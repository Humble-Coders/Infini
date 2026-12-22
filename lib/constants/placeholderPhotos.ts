/**
 * Every stand-in photo on the public site, and what the admin sees for it in
 * Site Content. An uploaded photo replaces its stand-in everywhere it appears
 * (components/site/SitePhoto.tsx); until then the stand-in shows.
 *
 * `id` is the storage key in settings/sitePhotos, so never rename one.
 */
export interface PlaceholderPhoto {
  id: string;
  src: string;
  label: string;
  usedOn: string;
}

const local = (file: string, label: string, usedOn: string): PlaceholderPhoto => ({
  id: file.replace(/\.\w+$/, ""),
  src: `/images/placeholders/${file}`,
  label,
  usedOn,
});

const stock = (id: string, label: string, usedOn: string): PlaceholderPhoto => ({
  id,
  src: `https://images.unsplash.com/${id}?q=80&w=800&auto=format&fit=crop`,
  label,
  usedOn,
});

export const PLACEHOLDER_PHOTOS: PlaceholderPhoto[] = [
  local("gallery-01-turbine-ring.jpg", "Turbine ring", "Home, Components, Aerospace, Deburring, Mirror-Like Finish, Events"),
  local("gallery-02-spur-gear.jpg", "Spur gear", "Home, Benefits, Gears & Transmission, Deburring, Mirror-Like Finish"),
  local("gallery-03-knee-implant.jpg", "Knee implant", "Home, Medical Implants, Technology, Deburring, Mirror-Like Finish"),
  local("gallery-04-die-halves.jpg", "Die halves", "Home, Plastic Injection Molds, Technology, Deburring, Mirror-Like Finish"),
  local("gallery-05-carbide-drills.jpg", "Carbide drills", "Home, Cutting Tools, Technology, Deburring, Mirror-Like Finish"),
  local("gallery-06-additive-ring.jpg", "Additive ring", "Home, Additive Manufacturing, Technology, Deburring, Mirror-Like Finish"),
  local("process-01-bevel-pinion.jpg", "Bevel pinion", "Home, Technology, Validation, News, case studies"),
  local("process-02-turbo-wheels-before-after.jpg", "Turbo wheels, before and after", "Home, Deburring, Gears & Transmission, Case Studies"),
  { id: "cutting-tool-1", src: "/images/cutting-tool-1.jpg", label: "Cutting tool, wide", usedOn: "News, Cutting Tools, case studies" },
  { id: "cutting-tool-2", src: "/images/cutting-tool-2.webp", label: "End mill", usedOn: "Cutting Tools, Additive Manufacturing, case studies" },
  { id: "cutting-tool-3", src: "/images/cutting-tool-3.webp", label: "Polished drill", usedOn: "Cutting Tools, Aerospace, case studies" },
  stock("photo-1504328345606-18bbc8c9d7d1", "Shop floor", "Company, Deburring, Forge & Stamping, industry pages"),
  stock("photo-1530124566582-a618bc2615dc", "Machined parts", "Industry pages"),
  stock("photo-1533090368676-1fd25485db88", "Tooling", "Cutting Tools, Forge & Stamping"),
  stock("photo-1581091226825-a6a2a5aee158", "Engineering work", "Industry pages"),
  stock("photo-1581092335397-9583eb92d232", "Tool making", "Cutting Tools"),
  stock("photo-1611117775350-ac3950990985", "Build chamber", "Certifications, Powder Metallurgy, industry pages"),
  stock("photo-1486262715619-67b85e0b08d3", "Finished gear", "Capabilities"),
  stock("photo-1537462715879-360eeb61a0ad", "Machining centre", "Capabilities, News"),
  stock("photo-1576091160399-112ba8d25d1d", "Inspection lab", "Validation"),
  stock("photo-1436491865332-7a61a109cc05", "Aircraft in flight", "Industries"),
  stock("photo-1581092160607-ee22621dd758", "Trade exhibition", "Events"),
];

const IDS = new Set(PLACEHOLDER_PHOTOS.map((photo) => photo.id));

/** The stand-in's id for an image address, or null when the image isn't one. */
export function placeholderPhotoId(src: string): string | null {
  const file = src.split(/[?#]/)[0].split("/").pop() ?? "";
  const id = file.replace(/\.(jpe?g|png|webp)$/i, "");
  const isOurs = src.startsWith("/images/") || src.startsWith("https://images.unsplash.com/");
  return isOurs && IDS.has(id) ? id : null;
}
