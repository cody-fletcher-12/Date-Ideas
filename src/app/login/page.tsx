import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignIn, GoogleSignInFallback } from "./google-sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-safe pb-safe">
      <div className="flex flex-1 flex-col justify-center py-16">
        <HeartMark />
        <h1 className="mt-6 font-display text-5xl leading-[1.02] font-semibold">
          Our date
          <br />
          ideas
        </h1>
        <p className="mt-4 max-w-[30ch] text-lg text-muted-foreground">
          Everything we want to do together, in one list we both keep.
        </p>
      </div>
      <div className="pb-10">
        <Suspense fallback={<GoogleSignInFallback />}>
          <GoogleSignIn />
        </Suspense>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Only the two of us can get in.
        </p>
      </div>
    </main>
  );
}

function HeartMark() {
  return (
    <svg viewBox="0 0 64 64" className="size-16 text-primary" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="16" className="fill-primary/12" />
      <path
        d="M32 47s-14-8.2-14-18.4C18 23.8 21.6 20 26 20c2.7 0 4.8 1.4 6 3.4 1.2-2 3.3-3.4 6-3.4 4.4 0 8 3.8 8 8.6C46 38.8 32 47 32 47Z"
        fill="currentColor"
      />
    </svg>
  );
}
