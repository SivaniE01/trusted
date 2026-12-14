"use client";

import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const signOut = async () => {
    await authClient.signOut();
    /* full load, so nothing rendered for the signed-in user survives */
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/sign-in");
  };
  return (
    <button type="button" className="button button-outline" onClick={signOut}>
      Sign out
    </button>
  );
}
