import { Suspense } from "react";
import { BottomNav, BottomNavFallback } from "@/components/bottom-nav";
import { AutoRefresh } from "@/components/auto-refresh";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))]">
      {children}
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
      <AutoRefresh />
    </div>
  );
}
