"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BookHeart, Dices, Plus, Settings } from "lucide-react";
import { JarIcon } from "@/components/jar-icon";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const params = useSearchParams();
  // Carry the list's filters over to the Surprise picker.
  const carry = pathname === "/" || pathname === "/surprise" ? params.toString() : "";
  const items = [
    { href: "/", label: "Jar", icon: JarIcon, active: pathname === "/" || (pathname.startsWith("/ideas/") && pathname !== "/ideas/new") },
    { href: `/surprise${carry ? `?${carry}` : ""}`, label: "Surprise", icon: Dices, active: pathname === "/surprise" },
    { href: "/ideas/new", label: "Add", icon: Plus, active: pathname === "/ideas/new", primary: true },
    { href: "/memories", label: "Memories", icon: BookHeart, active: pathname === "/memories" },
    { href: "/settings", label: "Settings", icon: Settings, active: pathname.startsWith("/settings") || pathname === "/trash" || pathname === "/import" },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-chrome/95 pb-safe backdrop-blur-md"
    >
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {items.map(({ href, label, icon: Icon, active, primary }) => (
          <li key={label}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {primary ? (
                <span
                  className={cn(
                    "flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                    active ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary",
                  )}
                >
                  <Icon className="size-5" strokeWidth={2.4} />
                </span>
              ) : (
                <span className="flex h-8 items-center">
                  {Icon === JarIcon ? (
                    <JarIcon className="size-[22px]" filled={active} />
                  ) : (
                    <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
                  )}
                </span>
              )}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function BottomNavFallback() {
  return <div className="fixed inset-x-0 bottom-0 z-30 h-16 border-t border-border/70 bg-chrome/95 pb-safe" />;
}
