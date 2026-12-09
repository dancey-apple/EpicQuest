"use client";

import { useEffect, useState } from "react";

/** A hidden input holding the browser's time zone, so "today" matches the family's clock. */
export function TimeZoneInput({ name = "timeZone" }: { name?: string }) {
  const [tz, setTz] = useState("UTC");
  useEffect(() => {
    try {
      // Reading the browser's zone has to happen after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    } catch {
      // Keep UTC.
    }
  }, []);
  return <input type="hidden" name={name} value={tz} />;
}
