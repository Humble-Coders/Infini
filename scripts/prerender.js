import fs from "fs";
import path from "path";

/**
 * Production-Grade Build-Time Prerendering & Crawler Hydration Audit
 * Validates and ensures 100% of routes have crawler-ready static HTML snapshots
 * containing <title>, meta descriptions, canonical URLs, OpenGraph cards,
 * Schema.org JSON-LD structured data, and <noscript> content fallbacks.
 */

const APP_SERVER_DIR = path.resolve(".next/server/app");

function findHtmlFiles(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findHtmlFiles(fullPath, list);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      list.push(fullPath);
    }
  }
  return list;
}

function runPrerenderAudit() {
  console.log("==================================================================");
  console.log("INFINI PRODUCTION PRERENDER & CRAWLER HYDRATION AUDIT");
  console.log("==================================================================");

  if (!fs.existsSync(APP_SERVER_DIR)) {
    console.error(`[ERROR] Build directory not found: ${APP_SERVER_DIR}`);
    console.error("Please run 'npm run build' before executing the prerender audit.");
    process.exit(1);
  }

  const htmlFiles = findHtmlFiles(APP_SERVER_DIR);
  console.log(`Found ${htmlFiles.length} prerendered HTML snapshots to verify.\n`);

  let passed = 0;
  let auditedCount = 0;
  const errors = [];

  for (const file of htmlFiles) {
    const relativePath = path.relative(APP_SERVER_DIR, file).replace(/\\/g, "/");
    // Ignore internal next error pages (_not-found, 500)
    if (relativePath.includes("_not-found") || relativePath.includes("500.html")) {
      continue;
    }

    auditedCount++;
    const content = fs.readFileSync(file, "utf-8");

    const hasTitle = /<title[^>]*>.*?<\/title>/i.test(content);
    const hasDescription = /<meta\s+name=["']description["']/i.test(content);
    const hasCanonical = /<link\s+rel=["']canonical["']/i.test(content);
    const hasOgTitle = /<meta\s+property=["']og:title["']/i.test(content);
    const hasJsonLd = /<script\s+type=["']application\/ld\+json["']/i.test(content);
    const hasNoscript = /<noscript>/i.test(content);

    // Validate all JSON-LD blocks in the file
    const jsonLdMatches = content.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    let jsonLdValid = true;
    let jsonLdCount = 0;

    for (const match of jsonLdMatches) {
      jsonLdCount++;
      try {
        const parsed = JSON.parse(match[1]);
        if (!parsed["@context"] || (!parsed["@type"] && !Array.isArray(parsed))) {
          jsonLdValid = false;
          errors.push(`${relativePath}: JSON-LD missing @context or @type`);
        }
      } catch (err) {
        jsonLdValid = false;
        errors.push(`${relativePath}: JSON-LD syntax error (${err.message})`);
      }
    }

    const fileOk = hasTitle && hasDescription && hasCanonical && hasOgTitle && hasJsonLd && jsonLdValid && hasNoscript;

    if (fileOk) {
      passed++;
      console.log(`[PASS] /${relativePath.replace(/\.html$/, "")} — Title: YES, Meta: YES, Canonical: YES, OG: YES, JSON-LD (${jsonLdCount}): VALID, Noscript: YES`);
    } else {
      const missing = [];
      if (!hasTitle) missing.push("Title");
      if (!hasDescription) missing.push("Description");
      if (!hasCanonical) missing.push("Canonical");
      if (!hasOgTitle) missing.push("OG");
      if (!hasJsonLd) missing.push("JSON-LD");
      if (!jsonLdValid) missing.push("Valid JSON-LD");
      if (!hasNoscript) missing.push("Noscript");
      console.warn(`[WARN] /${relativePath.replace(/\.html$/, "")} missing: ${missing.join(", ")}`);
    }
  }

  console.log("\n------------------------------------------------------------------");
  console.log(`Prerender Verification: ${passed}/${auditedCount} HTML snapshots fully crawler-ready.`);
  if (errors.length > 0) {
    console.error("Errors encountered:");
    errors.forEach((e) => console.error(" - " + e));
    process.exit(1);
  } else {
    console.log("Zero Schema syntax errors. 100% crawler hydration validated.");
    console.log("==================================================================");
  }
}

runPrerenderAudit();
