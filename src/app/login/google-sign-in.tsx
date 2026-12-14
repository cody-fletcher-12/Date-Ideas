"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.1a11 11 0 0 0 0 9.9l3.7-2.7Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4Z" />
    </svg>
  );
}

export function GoogleSignIn() {
  const params = useSearchParams();
  const [pending, setPending] = useState(false);
  const error = params.get("error");
  const next = params.get("next");
  const callbackURL = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  async function signIn() {
    setPending(true);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL,
      errorCallbackURL: "/denied",
    });
    if (error) setPending(false);
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Sign-in didn&apos;t work. Try again, and pick the Google account you use for this list.
        </p>
      )}
      <Button size="lg" variant="outline" className="w-full bg-card" onClick={signIn} disabled={pending}>
        <GoogleIcon />
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
    </>
  );
}

export function GoogleSignInFallback() {
  return (
    <Button size="lg" variant="outline" className="w-full bg-card" disabled>
      <GoogleIcon />
      Continue with Google
    </Button>
  );
}
