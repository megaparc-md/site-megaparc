import { T } from "@/data/leasing-experience-model";
import { isProductionEdition } from "@/lib/site-data";

/**
 * MOSCOVA 9 · the campaign switch (OWNER «DIRECTIVE R1 / R2»: GO preview, NO-GO production). A module of its own so that the
 * assistant and the project page read the flag without pulling the campaign's data into their chunks; next.config.ts and
 * scripts/package-production.mjs read `publicApproved` from this file's text — while it is false the production edition aliases the
 * page to an empty stub and the artifact carries none of its code, copy, plans, maps or Leasing Pack PDFs.
 */
export const m9Campaign = {
  slug: "moscova-9",
  /** OWNER GO for the public edition — OWNER «MOSCOVA 9 · FINAL OWNER GO» (03.12.2026): the final release candidate is prepared with the
   *  page public; production itself is published only by the single Release Manager within MASTER RELEASE (R3). */
  publicApproved: true,
  /** OWNER directive R1 / R2: the ground floor's scheduled vacancy (not a guaranteed hand-over or opening date). */
  releaseDate: "2027-01-15",
  address: T("Bd. Moscova 9, Chișinău, sectorul Rîșcani", "бул. Москова, 9, Кишинэу, сектор Рышкань", "9 Moscova Blvd, Chișinău, Rîșcani district"),
  coordinates: { lat: 47.0485473, lon: 28.8624073 },
  /** the drawing the plans are built from */
  drawing: "019/20c-SA · Plan cota ±0.000 · Propunere de proiect · Sc. 1:100 · sheet 11",
};
export const m9CampaignVisible = !isProductionEdition || m9Campaign.publicApproved;
