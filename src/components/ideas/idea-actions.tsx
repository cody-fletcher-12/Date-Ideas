"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarHeart, Check, MessageCircleHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompletionSheet } from "@/components/ideas/completion-sheet";
import { RequestSheet, type RequestSheetProps } from "@/components/ideas/request-sheet";

export function IdeaActions({
  ideaId,
  ideaTitle,
  timesDone,
  request,
  autoLog,
}: {
  ideaId: string;
  ideaTitle: string;
  timesDone: number;
  request: Omit<RequestSheetProps, "open" | "onOpenChange" | "ideaId" | "ideaTitle">;
  /** Open the "Mark as done" sheet straight away (after "We've already done this"). */
  autoLog?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [doneOpen, setDoneOpen] = useState(false);
  const [doneKey, setDoneKey] = useState(0);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqKey, setReqKey] = useState(0);
  useEffect(() => {
    if (!autoLog) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time open driven by the URL
    setDoneOpen(true);
    router.replace(pathname, { scroll: false });
  }, [autoLog, pathname, router]);
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Button
          size="lg"
          onClick={() => {
            setDoneKey((k) => k + 1);
            setDoneOpen(true);
          }}
        >
          {timesDone > 0 ? <CalendarHeart /> : <Check strokeWidth={3} />}
          {timesDone > 0 ? "Do it again" : "Mark as done"}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="bg-card"
          onClick={() => {
            setReqKey((k) => k + 1);
            setReqOpen(true);
          }}
        >
          <MessageCircleHeart />
          Request date
        </Button>
      </div>
      <CompletionSheet
        key={`done-${doneKey}`}
        open={doneOpen}
        onOpenChange={setDoneOpen}
        ideaId={ideaId}
        ideaTitle={ideaTitle}
        timesDone={timesDone}
      />
      <RequestSheet key={`req-${reqKey}`} open={reqOpen} onOpenChange={setReqOpen} ideaId={ideaId} ideaTitle={ideaTitle} {...request} />
    </>
  );
}
