"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

/** Shows a toast for a "?created=1"-style flag after a redirect, then tidies the URL. */
export function Flash({ params, messages }: { params: Record<string, string | undefined>; messages: Record<string, string> }) {
  const router = useRouter();
  const pathname = usePathname();
  const key = Object.keys(messages).find((k) => params[k]);
  useEffect(() => {
    if (!key) return;
    toast.success(messages[key]);
    router.replace(pathname, { scroll: false });
    // Fire once per flag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
