"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({ redirectTo = "/login", label = "Sign out" }: { redirectTo?: string; label?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        window.location.href = redirectTo;
      }}
    >
      <LogOut />
      {pending ? "Signing out…" : label}
    </Button>
  );
}
