"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { addToCart } from "@/lib/actions/cart";

/**
 * Signed-out visitors are sent to sign in and come back with ?add=1, which finishes the job.
 * The marker is read from the address bar, so the course page itself can stay static.
 */
export function AddToCart({ slug }: { slug: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const add = useCallback(() => {
    setMessage(null);
    startTransition(async () => {
      const result = await addToCart(slug);
      if (result.ok) router.push("/cart");
      else if (result.signIn) {
        router.push(`/sign-in?next=${encodeURIComponent(`/courses/${slug}?add=1`)}`);
      } else setMessage(result.message);
    });
  }, [router, slug]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") !== "1") return;
    /* used once: a refresh or the back button mustn't add it again */
    window.history.replaceState(null, "", url.pathname);
    /* no cleanup: the marker is already gone, so this can only be scheduled once */
    queueMicrotask(add);
  }, [add]);

  return (
    <>
      <button type="button" className="button button-gold w-full" onClick={add} disabled={pending}>
        {pending ? "Adding…" : "Enrol now"}
      </button>
      {message && (
        <p role="alert" className="mt-4 mb-0 text-sm text-gold-bright">
          {message}
        </p>
      )}
    </>
  );
}
