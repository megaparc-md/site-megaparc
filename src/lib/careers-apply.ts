import data from "@/data/careers-apply.json";
import { privacyReady } from "@/lib/candidate-privacy";
import { isProductionEdition } from "@/lib/site-data";

/**
 * APPLYING THROUGH THE SITE (OWNER «FINAL OWNER DIRECTIVE — CLOSE THREE P1», 2026-11-26, P1-02 + P1-03).
 * Careers is published as an information section: the vacancies and their descriptions. Every way of sending a CV that the site
 * offers — the apply buttons, the HR address with its copy button, the phone bar, the «how to apply» scenes — renders in production
 * only when BOTH hold:
 * · the candidate privacy notice is approved by the lawyer and complete (`privacyReady`, src/data/candidate-privacy.json — never
 *   set by an OWNER decision in place of the legal approval);
 * · the HR mailbox passed the control test (docs/careers/HR_MAILBOX_TEST_PROCEDURE.md): src/data/careers-apply.json records the
 *   date and the evidence; `verified` alone is not enough.
 * The OWNER preview keeps the whole path, so HR can run the control test there.
 */
const hr = data.hrMailbox as { verified: boolean; verifiedAt: string | null; evidence: string | null };

export const hrMailboxVerified = hr.verified === true && Boolean(hr.verifiedAt) && Boolean(hr.evidence);
export const applyOpen = !isProductionEdition || (privacyReady && hrMailboxVerified);
