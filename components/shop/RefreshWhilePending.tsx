"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Stripe's confirmation usually arrives within seconds: re-check a few times, then stop. */
export function RefreshWhilePending() {
  const router = useRouter();
  useEffect(() => {
    let left = 10;
    const timer = window.setInterval(() => {
      router.refresh();
      if (--left === 0) window.clearInterval(timer);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
