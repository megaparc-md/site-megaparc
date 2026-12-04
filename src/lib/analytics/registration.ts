/**
 * THE MARK OF A REGISTRATION (OWNER «ANALYTICS FINAL OWNER DECISIONS» §1, 2026-12-02).
 *
 * A conversion is counted per request the SERVER registered — a conversation, a visit request — never per browser session.
 * To know that a registration was already counted (a repeated send returns the same record; a page is reloaded), the browser
 * keeps a short one-way mark of the server's identifier. The identifier itself never enters the site's event bus, the
 * analytics' storage or Google Analytics: only this mark travels inside the site, and nothing of it is ever sent.
 */
export function registrationKey(id: string): string {
  // two rounds of FNV-1a (32 bit) with different offsets → 16 hexadecimal digits; not reversible to the identifier
  const round = (seed: number) => {
    let hash = seed >>> 0;
    for (let index = 0; index < id.length; index += 1) {
      hash ^= id.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, "0");
  };
  return `${round(0x811c9dc5)}${round(0x9747b28c)}`;
}
