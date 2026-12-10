"use client";

import { useEffect } from "react";

/** The in-site fallback of MovedPage: a client navigation into a moved address replaces it with the new one (query and fragment kept). */
export function MovedRedirect({ url }: { url: string }) {
  useEffect(() => {
    window.location.replace(url + window.location.search + window.location.hash);
  }, [url]);
  return null;
}
