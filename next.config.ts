import type { NextConfig } from "next";
import { readFileSync } from "node:fs";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Production edition (release/2026-11-09-production-v1 default; OWNER "PRODUCTION V1"): preview-only client modules
 * are replaced by empty stubs at build time so their code and copy never reach the artifact — the enquiry and
 * viewing forms (no form backend yet; production pages render DirectContact). The tenant economics tool ships in both
 * editions since OWNER «R3.3» §2 (2026-11-10).
 */
const productionEdition = (process.env.NEXT_PUBLIC_SITE_EDITION ?? "production") === "production";
// the working mode of the Visit Planner and the Commercial Desk: with the endpoint in the build their code ships; without it, never
const visitsLive = (process.env.NEXT_PUBLIC_VISITS_ENDPOINT ?? "").trim().length > 0;
// OWNER «MOSCOVA 9 · DIRECTIVE R2» (2026-12-03): GO preview, NO-GO production — until m9Campaign.publicApproved the leasing page's code and copy never ship
const m9Approved = /publicApproved:\s*true/.test(readFileSync("./src/data/moscova-9-campaign.ts", "utf8"));
const productionStubs = {
  "@/components/enquiry-form": "./src/editions/production/enquiry-form.tsx",
  "@/components/leasing-experience/viewing-form": "./src/editions/production/viewing-form.tsx",
  // Digital Leasing Toolkit (OWNER 2026-11-11): the pre-check and viewing-request forms follow the same rule
  "@/components/leasing-toolkit/pre-check-form": "./src/editions/production/pre-check-form.tsx",
  "@/components/leasing-toolkit/viewing-request": "./src/editions/production/viewing-request.tsx",
  // OWNER «PRODUCTION CONSISTENCY HOTFIX» (2026-11-12): the wording that describes the pre-check — production has no form, so it says «direct contact»
  "@/components/leasing-toolkit/precheck-copy": "./src/editions/production/precheck-copy.ts",
  // OWNER R10 §04 (2026-11-13): the CFO-model prototype is OWNER preview only until its methodology is verified
  "@/components/producer-economics": "./src/editions/production/producer-economics.tsx",
  // OWNER «DROCHIA R3 · DESIGN PRODUCTION RELEASE» (2026-11-24): the land calculator (2.1 or 3.0) never reaches the artifact until the Codex
  // re-audit of Calculator 3.0 — the public land page shows the consultation block instead
  "@/components/land-experience/model": "./src/editions/production/land-model.tsx",
  // OWNER «VISIT PLANNER & COMMERCIAL DESK V1» (stage 1, 2026-11-27): the planner and the employees' cabinet are an OWNER preview on test data —
  // their code and wording never reach the production artifact (the routes are removed by scripts/package-production.mjs as well)
  // the demonstration's content never ships in the production edition, with or without the booking server
  "@/components/visit-planner/seed": "./src/editions/production/visit-seed.ts",
  "@/components/commercial-desk/demo-band": "./src/editions/production/desk-demo-band.tsx",
  ...(m9Approved ? {} : { "@/components/moscova-9/m9-page": "./src/editions/production/moscova-9-page.tsx" }),
  ...(visitsLive ? {} : { "@/components/visit-planner/planner": "./src/editions/production/visit-planner.tsx", "@/components/commercial-desk/desk": "./src/editions/production/commercial-desk.tsx" }),
};

const nextConfig: NextConfig = {
  ...(productionEdition ? { turbopack: { resolveAlias: productionStubs } } : {}),
  // Three locale root layouts (RO / RU / EN) need a global 404 for unmatched URLs.
  experimental: {
    globalNotFound: true,
  },
  ...(isGitHubPages
    ? {
        output: "export" as const,
        trailingSlash: true,
        basePath,
        images: {
          unoptimized: true,
        },
      }
    : {}),
};

export default nextConfig;
