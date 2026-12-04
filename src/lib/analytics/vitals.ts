/**
 * TECHNICAL HEALTH IN NUMBERS (OWNER mandate, 2026-12-02, §10): the Core Web Vitals of a page load — LCP, CLS, INP — and the
 * fact of a script error. Measured in the visitor's browser with the browser's own performance entries (no library); nothing is
 * sent from here: the adapter reports the numbers once per loaded document, after the consent only. Numbers and closed labels —
 * never a message of an error, an address of a script or a text of the page.
 */
export type Vitals = { lcp?: number; cls?: number; inp?: number };

type ShiftEntry = PerformanceEntry & { value: number; hadRecentInput: boolean };
type EventEntry = PerformanceEntry & { interactionId?: number };

/** starts measuring; `read()` gives what is known so far: LCP in ms, CLS × 1000, INP in ms */
export function watchVitals(): { read: () => Vitals; stop: () => void } {
  const observers: PerformanceObserver[] = [];
  let lcp: number | undefined;
  // CLS: the largest burst of layout shifts (shifts less than 1 s apart, a burst of at most 5 s)
  let cls = 0;
  let burst = 0;
  let burstStart = 0;
  let burstLast = 0;
  let shiftsKnown = false;
  // INP: the longest interaction (per interaction — its slowest event)
  const interactions = new Map<number, number>();
  const watch = (type: string, handle: (entry: PerformanceEntry) => void, options: Record<string, unknown> = {}): boolean => {
    try {
      const observer = new PerformanceObserver((list) => list.getEntries().forEach(handle));
      observer.observe({ type, buffered: true, ...options } as PerformanceObserverInit);
      observers.push(observer);
      return true;
    } catch {
      // the browser does not report this entry type (Safari: no layout-shift): the number stays unknown
      return false;
    }
  };
  if (typeof PerformanceObserver !== "undefined") {
    watch("largest-contentful-paint", (entry) => { lcp = entry.startTime; });
    shiftsKnown = watch("layout-shift", (raw) => {
      const entry = raw as ShiftEntry;
      if (entry.hadRecentInput) return;
      if (burst > 0 && entry.startTime - burstLast < 1000 && entry.startTime - burstStart < 5000) burst += entry.value;
      else { burst = entry.value; burstStart = entry.startTime; }
      burstLast = entry.startTime;
      if (burst > cls) cls = burst;
    });
    watch("event", (raw) => {
      const entry = raw as EventEntry;
      if (!entry.interactionId) return;
      interactions.set(entry.interactionId, Math.max(interactions.get(entry.interactionId) ?? 0, entry.duration));
    }, { durationThreshold: 40 });
  }
  return {
    read: () => ({
      ...(lcp !== undefined ? { lcp: Math.round(lcp) } : {}),
      // a page without a single shift has CLS 0 — known only where the browser reports layout shifts at all
      ...(shiftsKnown ? { cls: Math.round(cls * 1000) } : {}),
      ...(interactions.size ? { inp: Math.round(Math.max(...interactions.values())) } : {}),
    }),
    stop: () => observers.forEach((observer) => observer.disconnect()),
  };
}

/** where a script error came from — by the origin of its file, which is never sent */
export function errorOrigin(filename: string | undefined, origin: string): "site" | "external" | "unknown" {
  if (!filename) return "unknown";
  try {
    return new URL(filename, origin).origin === origin ? "site" : "external";
  } catch {
    return "unknown";
  }
}
