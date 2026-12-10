import snapshot from "@/data/cms/snapshot.json";
import { snapshotProblems } from "@/lib/visits/cms-schema";

/**
 * The approved website-content snapshot is checked before any page is built (RM review of CMS v1: «the build checks the schema and
 * fails on an unknown field»): its schema, every object known, every slot known and complete in RO / RU / EN, plain text only, photos
 * from the approved set, the fingerprint true. Server-only (src/components/root-document.tsx) — the schema never reaches a public bundle.
 */
let checked = false;

export function assertCmsSnapshot() {
  if (checked) return;
  const problems = snapshotProblems(snapshot);
  if (problems.length) throw new Error(`src/data/cms/snapshot.json is not a valid approved snapshot — ${problems.join("; ")}`);
  checked = true;
}
