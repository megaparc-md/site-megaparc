/**
 * MEGAPARC · the OWNER-confirmed public contacts (2026-10-09) for CLIENT code that must never carry the content register.
 *
 * The register (src/data/demo-content.ts) keeps its own `company.email / mobile / landline` and `contactLinks`: it has no runtime imports
 * (the generator loads it with Node's type stripping), and any client import of it ships the whole register — every DEMO entry included
 * (scripts/qa-production.mjs fails on that). So the same three contacts are written here too, and `npm run gate:production`
 * (scripts/demo-register.mjs --check) fails the moment the two differ. No import, no side effect.
 */
export const publicContacts = { email: "receptie@imc.md", mobile: "+373 78 803 010", landline: "+373 22 882 035" } as const;
export const contactLinks = { email: "mailto:receptie@imc.md", mobile: "tel:+37378803010", landline: "tel:+37322882035" } as const;
