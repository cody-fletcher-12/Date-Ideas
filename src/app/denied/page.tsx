import type { Metadata } from "next";
import { SignOutButton } from "@/components/sign-out-button";

export const metadata: Metadata = { title: "No access" };

export default function DeniedPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 pt-safe pb-safe">
      <h1 className="font-display text-4xl font-semibold">This list is private</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        That Google account isn&apos;t one of the two allowed here. If you picked the wrong account, sign out and try
        again with the right one.
      </p>
      <div className="mt-8">
        <SignOutButton redirectTo="/login" label="Try a different account" />
      </div>
    </main>
  );
}
