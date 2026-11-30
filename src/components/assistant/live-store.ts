import type { LiveSession } from "@/components/assistant/live";

/**
 * MEGAPARC COMMERCIAL ASSISTANT — the browser's record of its conversation (the Codex checks of the window, 30.11).
 *
 * One record per browser, shared by every tab of the site, kept in IndexedDB — the ONE store of the live state (localStorage is
 * read once, to move the record of an earlier build in, and holds only two small keys of its own: a hint and the ids of confirmed
 * erases still to be closed). Where IndexedDB cannot be used (no API, or its open request fails) the live chat is not offered on
 * the page: the window stays the guided assistant, with a line saying how to reach the managers.
 *
 *   IndexedDB «mca-live» — the object store «state» holds the keys below and «orphans» the conversations the browser does not
 *   hold. A read is one consistent snapshot; a change is ONE readwrite transaction — the browser runs them one after another
 *   across all tabs, and a transaction that starts after another has committed sees its writes:
 *     record    { id, token }       written only while no conversation is held (opening one); removed only while it is that id
 *     erase     { id, token, at }   the erase request: added once — never replaced while one exists (another tab adopts it) —
 *                                   and removed ONLY by the transaction that closes the erase after the server's 200 for that id
 *     seen      { id, seen }        the newest message read (the launcher's badge)
 *     migrated  true                the earlier localStorage record has been moved here (once)
 *     orphans   { id, token, at }   a conversation the server opened that the browser does not hold (two tabs opened one in the
 *                                   same instant — possible only without Web Locks): erased with the next erase
 *
 *   Every operation a visitor's action waits for is bounded end to end (`withStore`, `readWithin`, `within`: the open, the
 *   wait for the browser-wide lock and the transaction — 4 s). Past it the operation's AbortSignal fires: a transaction not yet
 *   started is never started, a running one is aborted (an aborted IndexedDB transaction never commits) — so when the window says
 *   «the chat is temporarily unavailable — try again», nothing of that action happens, then or later. A conversation the server
 *   has just opened but the database refused (or did not manage) to keep is erased again at once.
 *
 * Opening the database is deferred until there is something to keep: a visitor who never writes to the managers gets no
 * database (it is opened only on positive evidence — the hint, or a record of an earlier build — or to keep a first message). A
 * change is announced to the other tabs (BroadcastChannel «mca-live»; a localStorage ping where there is no channel).
 */

type Held = { id: string; token: string };
type Erase = Held & { at: number };
type Seen = { id: string; seen: number };
export type Orphan = Held & { at: number };

export interface LiveStore {
  // `signal`: fired when the action's time is up — the transaction is then never started, or aborted (it never commits)
  /** the conversation this browser holds — an erase request wins */
  read(signal?: AbortSignal): Promise<LiveSession | null>;
  /** a conversation the server opened: held when the browser holds none, else kept as an orphan (erased with the next erase) */
  open(session: Held, signal?: AbortSignal): Promise<{ kept: boolean; value: LiveSession | null }>;
  /** the erase request — added once; while one exists that one is returned (`created: false`) and never replaced */
  markErase(target: Held, at: number, signal?: AbortSignal): Promise<{ created: boolean; value: LiveSession }>;
  /** after the server's 200 for `id`: its erase request, record and mark leave; what remains (a newer conversation) is returned */
  finish(id: string, signal?: AbortSignal): Promise<LiveSession | null>;
  /** the browser lets `expect` go (null: none is held) — refused while an erase is recorded or the record holds another one */
  forget(expect: string | null, signal?: AbortSignal): Promise<{ ok: boolean; value: LiveSession | null }>;
  /** the newest message read in `id` (only moves forward) */
  markSeen(id: string, seen: number): Promise<void>;
  orphans(): Promise<Orphan[]>;
  dropOrphan(id: string): Promise<void>;
}

/** IndexedDB cannot be used in this browser: the live chat is not offered on the page */
export class StoreUnavailable extends Error {
  constructor() {
    super("store_unavailable");
  }
}
/** the store did not answer within the bound: the chat is temporarily unavailable for this action — the visitor tries again */
export class StoreTimeout extends Error {
  constructor() {
    super("store_timeout");
  }
}
/** how long an action waits for the store — the open, the lock and the transaction together */
export const STORE_WAIT_MS = 4_000;

const DB_NAME = "mca-live";
const LEGACY = { record: "mca:live:v1", erase: "mca:live:erase:v1", seen: "mca:live:seen:v1" } as const;
/** set while the database holds a conversation or an erase request: a page can tell without opening the database */
const HINT = "mca:live:held:v1";
const PING = "mca:live:ping:v1";
const CHANNEL = "mca-live";

const parse = (raw: string | null): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};
const valid = (value: unknown): value is Held => Boolean(value) && typeof (value as Held).id === "string" && typeof (value as Held).token === "string";
const seenOf = (value: unknown): Seen | null => (value && typeof (value as Seen).id === "string" ? { id: (value as Seen).id, seen: Number((value as Seen).seen) || 0 } : null);
/** the record as the window uses it: an erase request wins; the «seen» mark belongs to the conversation it names */
const compose = (record: unknown, erase: unknown, seen: unknown): LiveSession | null => {
  const mark = seenOf(seen);
  const seenFor = (id: string, own = 0) => Math.max(own, mark && mark.id === id ? mark.seen : 0);
  if (valid(erase)) return { id: erase.id, token: erase.token, seen: seenFor(erase.id), erasing: Number((erase as Partial<Erase>).at) || 1 };
  if (valid(record)) return { id: record.id, token: record.token, seen: seenFor(record.id, Number((record as { seen?: unknown }).seen) || 0) };
  return null;
};

/* ---------------- announcing a change to the other tabs */
let sender: BroadcastChannel | null | undefined;
function announce(): void {
  if (sender === undefined) sender = typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;
  if (sender) {
    try {
      sender.postMessage("changed");
      return;
    } catch {
      /* the channel is closed: the ping below */
    }
  }
  try {
    window.localStorage.setItem(PING, `${Date.now()}-${Math.random()}`);
  } catch {
    /* nothing to announce with: the other tabs read the record when they next act */
  }
}
/** another tab changed the record: `listener` reads it again (BroadcastChannel, and the localStorage keys of the fallback) */
export function onLiveChange(listener: () => void): () => void {
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;
  if (channel) channel.onmessage = () => listener();
  const keys: string[] = [PING, HINT];
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || keys.includes(event.key)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    channel?.close();
    window.removeEventListener("storage", onStorage);
  };
}

const hint = (held: boolean) => {
  try {
    if (held) window.localStorage.setItem(HINT, "1");
    else window.localStorage.removeItem(HINT);
  } catch {
    /* no hint: pages open the database to look */
  }
};

/* ---------------- IndexedDB */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      if (typeof indexedDB === "undefined" || !indexedDB) throw new Error("no IndexedDB");
      request = indexedDB.open(DB_NAME, 1);
    } catch (error) {
      reject(error);
      return;
    }
    // a slow open (blocked by an older connection elsewhere) is waited for: the same request answers when it can
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("state")) db.createObjectStore("state");
      if (!db.objectStoreNames.contains("orphans")) db.createObjectStore("orphans", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB failed"));
  });
}

/** the transactions an operation's AbortSignal has running now (`within` waits for their end before it decides) */
const running = new WeakMap<AbortSignal, number>();

function idbStore(db: IDBDatabase): LiveStore {
  /** one transaction; `done` gives its result, which is returned once the transaction has committed */
  const run = <T>(stores: string[], mode: IDBTransactionMode, body: (t: IDBTransaction, done: (value: T) => void) => void, signal?: AbortSignal): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      // the action's time is up: no transaction is started
      if (signal?.aborted) return reject(new StoreTimeout());
      let t: IDBTransaction;
      try {
        t = db.transaction(stores, mode);
      } catch (error) {
        reject(error);
        return;
      }
      // the time runs out while it runs: aborted — an aborted transaction never commits. If abort throws (InvalidStateError: it
      // has already committed), its complete event follows and its result stands
      const stop = () => {
        try {
          t.abort();
        } catch {
          /* already committed: complete follows */
        }
      };
      if (signal) {
        running.set(signal, (running.get(signal) ?? 0) + 1);
        signal.addEventListener("abort", stop, { once: true });
      }
      let ended = false;
      const done = () => {
        if (ended) return;
        ended = true;
        if (!signal) return;
        signal.removeEventListener("abort", stop);
        running.set(signal, Math.max(0, (running.get(signal) ?? 1) - 1));
      };
      let out: { value: T } | null = null;
      t.oncomplete = () => {
        done();
        if (out) resolve(out.value);
        else reject(new Error("mca-live: no result"));
      };
      t.onerror = () => {
        done();
        reject(t.error ?? new Error("mca-live: transaction failed"));
      };
      t.onabort = () => {
        done();
        reject(signal?.aborted ? new StoreTimeout() : (t.error ?? new Error("mca-live: transaction aborted")));
      };
      body(t, (value) => {
        out = { value };
      });
    });
  /** inside a transaction: the action's time is up — nothing is written (the transaction is aborted) */
  const late = (t: IDBTransaction, signal?: AbortSignal) => {
    if (!signal?.aborted) return false;
    try {
      t.abort();
    } catch {
      /* already finishing */
    }
    return true;
  };
  const get = (store: IDBObjectStore, key: IDBValidKey, next: (value: unknown) => void) => {
    const request = store.get(key);
    request.onsuccess = () => next(request.result);
  };
  /** the three keys of the record, read inside the transaction, then `next` */
  const all = (store: IDBObjectStore, next: (record: unknown, erase: unknown, seen: unknown) => void) =>
    get(store, "record", (record) => get(store, "erase", (erase) => get(store, "seen", (seen) => next(record, erase, seen))));
  const changed = <T>(promise: Promise<T>, held: (value: T) => boolean | null) =>
    promise.then((value) => {
      const now = held(value);
      if (now !== null) hint(now);
      announce();
      return value;
    });

  return {
    read: (signal) => run<LiveSession | null>(["state"], "readonly", (t, done) => all(t.objectStore("state"), (record, erase, seen) => done(compose(record, erase, seen))), signal),
    open: (session, signal) =>
      changed(
        run<{ kept: boolean; value: LiveSession | null }>(["state", "orphans"], "readwrite", (t, done) => {
          const store = t.objectStore("state");
          all(store, (record, erase, seen) => {
            if (late(t, signal)) return;
            if (!valid(record) && !valid(erase)) {
              store.put({ id: session.id, token: session.token }, "record");
              return done({ kept: true, value: { id: session.id, token: session.token, seen: 0 } });
            }
            // the browser already holds a conversation (opened by another tab in the same instant): this one is kept to be erased
            t.objectStore("orphans").put({ id: session.id, token: session.token, at: Date.now() });
            done({ kept: false, value: compose(record, erase, seen) });
          });
        }, signal),
        () => true,
      ),
    markErase: (target, at, signal) =>
      changed(
        run<{ created: boolean; value: LiveSession }>(["state"], "readwrite", (t, done) => {
          const store = t.objectStore("state");
          all(store, (record, erase, seen) => {
            if (valid(erase)) return done({ created: false, value: compose(record, erase, seen) as LiveSession });
            if (late(t, signal)) return;
            const request: Erase = { id: target.id, token: target.token, at };
            // write-once: `add` fails if a request exists (none does — read above in this same transaction)
            store.add(request, "erase");
            done({ created: true, value: compose(record, request, seen) as LiveSession });
          });
        }, signal),
        () => true,
      ),
    finish: (id, signal) =>
      changed(
        run<LiveSession | null>(["state"], "readwrite", (t, done) => {
          const store = t.objectStore("state");
          all(store, (record, erase, seen) => {
            if (late(t, signal)) return;
            const ownRecord = valid(record) && record.id === id;
            const ownErase = valid(erase) && erase.id === id;
            const ownSeen = seenOf(seen)?.id === id;
            if (ownRecord) store.delete("record");
            if (ownSeen) store.delete("seen");
            if (ownErase) store.delete("erase");
            done(compose(ownRecord ? null : record, ownErase ? null : erase, ownSeen ? null : seen));
          });
        }, signal),
        (left) => left !== null,
      ),
    forget: (expect, signal) =>
      changed(
        run<{ ok: boolean; value: LiveSession | null }>(["state"], "readwrite", (t, done) => {
          const store = t.objectStore("state");
          all(store, (record, erase, seen) => {
            const held = valid(record) ? record.id : null;
            if (valid(erase) || held !== expect) return done({ ok: false, value: compose(record, erase, seen) });
            if (late(t, signal)) return;
            if (held) {
              store.delete("record");
              if (seenOf(seen)?.id === held) store.delete("seen");
            }
            done({ ok: true, value: null });
          });
        }, signal),
        (result) => (result.ok ? false : null),
      ),
    markSeen: (id, value) =>
      run<void>(["state"], "readwrite", (t, done) => {
        const store = t.objectStore("state");
        get(store, "seen", (seen) => {
          const mark = seenOf(seen);
          if (!mark || mark.id !== id || mark.seen < value) store.put({ id, seen: value }, "seen");
          done(undefined);
        });
      }),
    orphans: () =>
      run<Orphan[]>(["orphans"], "readonly", (t, done) => {
        const request = t.objectStore("orphans").getAll();
        request.onsuccess = () => done((request.result as unknown[]).filter(valid).map((o) => ({ id: o.id, token: o.token, at: Number((o as Partial<Orphan>).at) || 0 })));
      }),
    dropOrphan: (id) =>
      run<void>(["orphans"], "readwrite", (t, done) => {
        t.objectStore("orphans").delete(id);
        done(undefined);
      }),
  };
}

/**
 * The record of the earlier builds (localStorage: one key with the marker inside it, or the three keys) moves into the database
 * once — one transaction, guarded by the «migrated» flag, so tabs migrating at the same time move it once. A conversation that
 * cannot become the record (the database already holds another) is kept as an orphan, to be erased with the next erase.
 */
function migrate(db: IDBDatabase): Promise<void> {
  let legacy: { record: Record<string, unknown> | null; erase: Record<string, unknown> | null; seen: Record<string, unknown> | null };
  try {
    legacy = { record: parse(window.localStorage.getItem(LEGACY.record)), erase: parse(window.localStorage.getItem(LEGACY.erase)), seen: parse(window.localStorage.getItem(LEGACY.seen)) };
  } catch {
    return Promise.resolve();
  }
  const legacyMarker = Number(legacy.record?.erasing) || 0;
  const oldErase = valid(legacy.erase) ? legacy.erase : valid(legacy.record) && legacyMarker > 0 ? { id: legacy.record.id, token: legacy.record.token, at: legacyMarker } : null;
  const nothing = !valid(legacy.record) && !oldErase;
  return new Promise<void>((resolve) => {
    let t: IDBTransaction;
    try {
      t = db.transaction(["state", "orphans"], "readwrite");
    } catch {
      resolve();
      return;
    }
    let moved = false;
    t.oncomplete = () => {
      if (moved) {
        try {
          for (const key of Object.values(LEGACY)) window.localStorage.removeItem(key);
        } catch {
          /* left behind: the «migrated» flag keeps them from moving twice */
        }
        hint(true);
        announce();
      }
      resolve();
    };
    t.onerror = () => resolve();
    t.onabort = () => resolve();
    const store = t.objectStore("state");
    const orphans = t.objectStore("orphans");
    const flag = store.get("migrated");
    flag.onsuccess = () => {
      if (flag.result || nothing) {
        if (!flag.result) store.put(true, "migrated");
        return;
      }
      const rec = store.get("record");
      rec.onsuccess = () => {
        const er = store.get("erase");
        er.onsuccess = () => {
          const record = rec.result as unknown;
          const erase = er.result as unknown;
          const keep = (held: Held) => orphans.put({ id: held.id, token: held.token, at: Date.now() });
          if (valid(legacy.record)) {
            if (!valid(record) && !valid(erase)) store.put({ id: legacy.record.id, token: legacy.record.token }, "record");
            else if (!(valid(record) && record.id === legacy.record.id) && !(valid(erase) && erase.id === legacy.record.id)) keep(legacy.record);
          }
          if (oldErase && valid(oldErase)) {
            if (!valid(erase)) store.add({ id: oldErase.id, token: oldErase.token, at: Number((oldErase as Partial<Erase>).at) || Date.now() }, "erase");
            else if (erase.id !== oldErase.id) keep(oldErase);
          }
          const mark = seenOf(legacy.seen);
          if (mark) store.put(mark, "seen");
          store.put(true, "migrated");
          moved = true;
        };
      };
    };
  });
}


/** the browser has the IndexedDB API (whether its open succeeds is known only when it is opened) */
export const hasIndexedDB = () => typeof indexedDB !== "undefined" && indexedDB !== null;

let opening: Promise<LiveStore> | null = null;
/** the connection of the current store: a connection closed for another page lets go only of its own store */
let activeDb: IDBDatabase | null = null;
/**
 * The store of this page: the database, waited for however long its open takes (a slow open never switches stores — the actions
 * waiting for it are bounded, `withStore`). Rejected with StoreUnavailable where IndexedDB cannot be used (no API, or the open
 * request fails): the live chat is then not offered on the page (tried again on the next load).
 */
export function liveStore(): Promise<LiveStore> {
  if (!opening) {
    const attempt: Promise<LiveStore> = openDatabase().then(
      async (db) => {
        activeDb = db;
        db.onversionchange = () => {
          db.close();
          // closed for another page (site data cleared, a newer version): the next use opens it again — only if this
          // connection is still the current store's
          if (activeDb !== db) return;
          activeDb = null;
          if (opening === attempt) opening = null;
        };
        await migrate(db);
        // closed during the migration (another page deleted or upgraded the database): opened again
        if (activeDb !== db) return liveStore();
        const store = idbStore(db);
        await settleErased(store);
        if (activeDb !== db) return liveStore();
        return store;
      },
      () => {
        throw new StoreUnavailable();
      },
    );
    opening = attempt;
  }
  return opening;
}

/** the browser's database is open on this page (a live chat exists only with it) */
export const storeIsOpen = () => activeDb !== null;

/** `promise`, or StoreTimeout after `ms` (what it was doing may still complete — harmless, see above) */
export function bounded<T>(promise: Promise<T>, ms = STORE_WAIT_MS): Promise<T> {
  let timer = 0;
  const late = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new StoreTimeout()), Math.max(1, ms));
  });
  return Promise.race([promise, late]).finally(() => window.clearTimeout(timer));
}

/**
 * The browser-wide lock of the conversation (Web Locks: one holder at a time across every tab of the site), waited for at most
 * `ms` (then StoreTimeout — the wait is withdrawn). The first message holds it across opening the conversation (its request has
 * a deadline of its own), so two tabs never open two conversations; the other changes run inside it too.
 */
export function withLiveLock<T>(work: () => T | Promise<T>, ms = STORE_WAIT_MS): Promise<T> {
  const locks = typeof navigator !== "undefined" && "locks" in navigator ? navigator.locks : undefined;
  if (!locks || typeof locks.request !== "function") return Promise.resolve().then(work);
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), ms);
  return (
    locks.request("mca-live", { signal: stop.signal }, async () => {
      window.clearTimeout(timer);
      return work();
    }) as Promise<T>
  ).catch((error: unknown) => {
    window.clearTimeout(timer);
    throw error instanceof DOMException && error.name === "AbortError" ? new StoreTimeout() : error;
  });
}

/**
 * `op`, given an AbortSignal, within `ms`. Past it the signal fires: a transaction not yet started is never started, and
 * StoreTimeout is thrown at once; a running one is aborted and its end decides — aborted (it never commits): StoreTimeout;
 * committed already: its result. What the window does always matches the database.
 */
export function within<T>(op: (signal: AbortSignal) => Promise<T>, ms = STORE_WAIT_MS): Promise<T> {
  const controller = new AbortController();
  const work = op(controller.signal);
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };
    const timer = window.setTimeout(() => {
      controller.abort();
      // no transaction of this operation is running: none will start now (the signal has fired) — nothing of it happens
      if (!running.get(controller.signal)) settle(() => reject(new StoreTimeout()));
      // a transaction is running: its own end decides (IndexedDB always ends one with complete or abort) — aborted: it never
      // committed (StoreTimeout); committed already (abort threw): its result stands
    }, Math.max(1, ms));
    work.then(
      (value) => {
        window.clearTimeout(timer);
        settle(() => resolve(value));
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        settle(() => reject(controller.signal.aborted ? new StoreTimeout() : error));
      },
    );
  });
}

/**
 * One store operation a visitor's action waits for, bounded end to end: the wait for the lock, the open and the transaction
 * together within `ms`. StoreTimeout past it (and nothing of it commits), StoreUnavailable where IndexedDB cannot be used.
 */
export function withStore<T>(op: (store: LiveStore, signal: AbortSignal) => Promise<T>, ms = STORE_WAIT_MS): Promise<T> {
  const started = Date.now();
  return withLiveLock(() => within((signal) => liveStore().then((store) => op(store, signal)), ms - (Date.now() - started)), ms);
}

/** positive evidence that there is something to read: the database is opened (never created) only then */
export const hasEvidence = () => {
  if (opening) return true;
  try {
    const store = window.localStorage;
    return store.getItem(HINT) !== null || store.getItem(LEGACY.record) !== null || store.getItem(LEGACY.erase) !== null;
  } catch {
    // nothing can be read: no evidence — a database is never created for a visitor who may never have written
    return false;
  }
};
/** the conversation this browser holds, read without creating the database when there is no evidence of one (not bounded) */
export function peekSession(): Promise<LiveSession | null> {
  return hasEvidence() ? liveStore().then((store) => store.read()) : Promise.resolve(null);
}
/** the same for an action: bounded (open + read within `ms`; StoreTimeout / StoreUnavailable) */
export function readWithin(ms = STORE_WAIT_MS): Promise<LiveSession | null> {
  return hasEvidence() ? within((signal) => liveStore().then((store) => store.read(signal)), ms) : Promise.resolve(null);
}

/* ---------------- confirmed erases the database refused to close (the server is done; only the local record is left) */
/** one key per id: tabs remembering at the same time never overwrite each other (a prefix no other key shares) */
const ERASED = "mca:live:erased-id:";
/** the earlier build's single key (a JSON array of ids): moved into per-id keys once */
const ERASED_ARRAY = "mca:live:erased:v1";
/** remembered for the next open of the database, which closes it — no request to the server is needed */
export function rememberErased(id: string): void {
  try {
    window.localStorage.setItem(`${ERASED}${id}`, "1");
  } catch {
    /* not remembered: the next opening follows the erase again (the server keeps its receipt for 24 hours) */
  }
}
/** the server confirmed the erase of `id` and its local record is still to be closed: the conversation is not held any more */
export function erasedHere(id: string): boolean {
  try {
    return window.localStorage.getItem(`${ERASED}${id}`) !== null;
  } catch {
    return false;
  }
}
async function settleErased(store: LiveStore): Promise<void> {
  let ids: string[] = [];
  try {
    const earlier: unknown = JSON.parse(window.localStorage.getItem(ERASED_ARRAY) ?? "null");
    if (Array.isArray(earlier)) {
      for (const id of earlier) if (typeof id === "string" && id) window.localStorage.setItem(`${ERASED}${id}`, "1");
    }
    if (earlier !== null) window.localStorage.removeItem(ERASED_ARRAY);
  } catch {
    /* unreadable: left for the next open */
  }
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(ERASED)) ids.push(key.slice(ERASED.length));
    }
  } catch {
    ids = [];
  }
  for (const id of ids) {
    try {
      await store.finish(id);
      // only this id's own key leaves
      window.localStorage.removeItem(`${ERASED}${id}`);
    } catch {
      /* tried again on the next open */
    }
  }
}
