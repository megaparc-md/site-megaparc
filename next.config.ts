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
  // the land calculator: Development Calculator 3.0.1 is public since the Codex re-audit remediation (c59fe6db) — no longer stubbed here
  // OWNER «VISIT PLANNER & COMMERCIAL DESK V1» (stage 1, 2026-11-27): the planner and the employees' cabinet are an OWNER preview on test data —
  // their code and wording never reach the production artifact (the routes are removed by scripts/package-production.mjs as well)
  // the demonstration's content never ships in the production edition, with or without the booking server
  "@/components/visit-planner/seed": "./src/editions/production/visit-seed.ts",
  "@/components/commercial-desk/demo-band": "./src/editions/production/desk-demo-band.tsx",
  "@/components/commercial-desk/ads-demo": "./src/editions/production/desk-ads-demo.ts",
  // OWNER «FINAL DESIGN & CORE FUNCTIONALITY» (10.12.2026): the media library and the commercial-offer builder are prototypes of the demonstration cabinet
  "@/components/commercial-desk/prototypes": "./src/editions/production/desk-prototypes.tsx",
  "@/components/commercial-desk/partners-demo": "./src/editions/production/desk-partners-demo.ts",
  // «Главная» руководителя (10.12.2026): the demonstration's executive answer (test figures) never ships — the working cabinet reads /v1/desk/executive
  "@/components/commercial-desk/executive-demo": "./src/editions/production/desk-executive-demo.ts",
  // «Маркетинг и финансы» in the demonstration (R2, 10.12.2026): its test campaigns, operations and budgets never ship — the working cabinet reads /v1/desk/marketing
  "@/components/commercial-desk/marketing-demo": "./src/editions/production/desk-marketing-demo.ts",
  // «Аналитика» R2 (6f, 10.12.2026): the demonstration answer of /v1/desk/leasing/analytics (test figures) never ships
  "@/components/commercial-desk/leasing-analytics-demo": "./src/editions/production/desk-leasing-analytics-demo.ts",
  ...(m9Approved ? {} : { "@/components/moscova-9/m9-page": "./src/editions/production/moscova-9-page.tsx" }),
  ...(visitsLive ? {} : { "@/components/visit-planner/planner": "./src/editions/production/visit-planner.tsx", "@/components/commercial-desk/desk": "./src/editions/production/commercial-desk.tsx" }),
};

const nextConfig: NextConfig = {
  ...(productionEdition ? { turbopack: { resolveAlias: productionStubs } } : {}),
  // Three locale root layouts (RO / RU / EN) need a global 404 for unmatched URLs.
  experimental: {
    globalNotFound: true,
    // Release work is performed on the OWNER's 16 GB workstation. Next 16 otherwise used every logical CPU (19 static workers here),
    // which exhausted memory during export after a successful compile. Four workers keep the build deterministic and within the limit.
    cpus: 4,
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
