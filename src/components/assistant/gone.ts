/**
 * The order on a FINAL 401 / 410 of the window's poll — the server no longer has the conversation (Codex P1-05, re-check 30.11):
 *   1. this tab's texts go AT ONCE — synchronously, before any read of the browser's store (the shown messages, the draft, the files
 *      not sent, the contact fields; the line «no longer available»);
 *   2. only then, in the background, the browser's record is read — solely to resolve the erase race (another tab asked for the erase
 *      and its event was not heard here yet: the window takes that erase over) or to let the record go. A store that does not answer
 *      decides nothing (the next poll asks again); nothing waits for it.
 * A window that follows its own erase is not concerned (a 410 is that erase's own answer).
 *
 * Dependency-free on purpose: scripts/qa-assistant-gone.mjs runs it in Node, outside the browser.
 */
/** the browser's record of its conversation (live-store.ts LiveSession; only these two fields are read here) */
export type GoneRecord = { id: string; erasing?: number | null };

export type GoneSteps<R extends GoneRecord> = {
  /** the conversation the poll asked about */
  id: string;
  /** this window follows its own erase of it */
  erasingHere: () => boolean;
  /** the poll still runs for that conversation (a late answer acts only then) */
  alive: () => boolean;
  /** the tab's texts leave — synchronously */
  drop: () => void;
  /** the browser's record, bounded (rejects on a store that cannot be read or does not answer in time) */
  read: () => Promise<R | null>;
  /** another tab's erase of this conversation: the window takes it over */
  takeOver: (record: R) => void;
  /** let the record go (bounded too) */
  end: () => void;
};

/** Returns at once; the drop has happened when it returns (unless the window follows its own erase). */
export function onFinalGone<R extends GoneRecord>(steps: GoneSteps<R>): void {
  if (steps.erasingHere()) return;
  steps.drop();
  void steps.read().then(
    (record) => {
      if (!steps.alive()) return;
      if (record && record.id === steps.id && record.erasing) return void steps.takeOver(record);
      steps.end();
    },
    () => undefined,
  );
}
