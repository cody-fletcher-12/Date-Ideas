"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquareText, Share } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/field";
import { logDateRequest } from "@/app/actions/requests";
import { detectPlatform, renderRequestMessage, smsHref, type Platform } from "@/lib/request-message";
import { todayLocalIso } from "@/lib/dates";

export type RequestSheetProps = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  ideaId: string;
  ideaTitle: string;
  partnerName: string | null;
  partnerPhone: string | null;
  template: string | null;
};

export function RequestSheet({ open, onOpenChange, ideaId, ideaTitle, partnerName, partnerPhone, template }: RequestSheetProps) {
  const [date, setDate] = useState("");
  const [edited, setEdited] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform>("other");
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    /* eslint-disable react-hooks/set-state-in-effect -- reading browser-only values once */
    setPlatform(iPadOS ? "ios" : detectPlatform(ua));
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === "function");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const generated = useMemo(
    () =>
      renderRequestMessage(template, {
        partner: partnerName ?? "you",
        title: ideaTitle,
        date: date || null,
        link: `${origin}/ideas/${ideaId}`,
      }),
    [template, partnerName, ideaTitle, date, origin, ideaId],
  );
  const message = edited ?? generated;

  function record() {
    void logDateRequest(ideaId, date || null, message).then((res) => {
      if (!res.ok) toast.error(res.error);
    });
  }

  async function share() {
    try {
      await navigator.share({ text: message });
      record();
      onOpenChange(false);
    } catch {
      // Share sheet was dismissed.
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Ask {partnerName ?? "them"} out</SheetTitle>
          <SheetDescription>Opens Messages with this text ready. You just hit send.</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-4">
          <Field id="req-date" label="When?" optional>
            <Input
              id="req-date"
              type="date"
              value={date}
              min={todayLocalIso()}
              onChange={(e) => setDate(e.target.value)}
              className="bg-card"
            />
          </Field>
          <Field id="req-msg" label="Message">
            <Textarea
              id="req-msg"
              rows={4}
              value={message}
              onChange={(e) => setEdited(e.target.value)}
              className="bg-card text-base"
            />
          </Field>
          {edited !== null && (
            <button type="button" className="-mt-3 text-sm font-medium text-muted-foreground underline" onClick={() => setEdited(null)}>
              Reset to my usual message
            </button>
          )}
        </div>
        <SheetFooter>
          {partnerPhone ? (
            <Button asChild size="lg">
              <a
                href={smsHref(partnerPhone, message, platform)}
                onClick={() => {
                  record();
                  window.setTimeout(() => onOpenChange(false), 400);
                }}
              >
                <MessageSquareText />
                Send text
              </a>
            </Button>
          ) : (
            <div className="rounded-xl bg-muted px-4 py-3 text-sm">
              Add {partnerName ? `${partnerName}'s` : "your partner's"} number first.{" "}
              <Link href="/settings#people" className="font-semibold text-primary underline">
                Go to Settings
              </Link>
            </div>
          )}
          {canShare && (
            <Button size="lg" variant="outline" className="bg-card" onClick={share}>
              <Share />
              Share another way…
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
