"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { updateRequestTemplate } from "@/app/actions/profile";
import { DEFAULT_REQUEST_TEMPLATE } from "@/lib/validation";
import { renderRequestMessage } from "@/lib/request-message";

export function TemplateForm({ template, partnerName }: { template: string | null; partnerName: string }) {
  const [value, setValue] = useState(template?.trim() || DEFAULT_REQUEST_TEMPLATE);
  const [pending, startTransition] = useTransition();
  const preview = renderRequestMessage(value, {
    partner: partnerName,
    title: "Sunset picnic at the bluffs",
    date: "2026-12-20",
    link: "https://…/ideas/…",
  });
  return (
    <div className="space-y-3">
      <label htmlFor="template" className="sr-only">
        Message template
      </label>
      <Textarea id="template" rows={3} value={value} onChange={(e) => setValue(e.target.value)} className="bg-card text-base" />
      <p className="text-sm text-muted-foreground">
        <code className="rounded bg-muted px-1">{"{partner}"}</code> <code className="rounded bg-muted px-1">{"{title}"}</code>{" "}
        <code className="rounded bg-muted px-1">{"{date}"}</code> <code className="rounded bg-muted px-1">{"{link}"}</code> get filled in for you.
      </p>
      <div className="rounded-2xl rounded-br-md bg-[var(--swatch-sky)] px-4 py-3 text-[15px] text-white dark:text-[oklch(0.2_0.03_250)]">
        {preview}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setValue(DEFAULT_REQUEST_TEMPLATE)}>
          Reset
        </Button>
        <Button
          className="flex-1"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await updateRequestTemplate(value);
              if (res.ok) toast.success("Message saved");
              else toast.error(res.fieldErrors?.template?.[0] ?? res.error);
            })
          }
        >
          {pending ? "Saving…" : "Save message"}
        </Button>
      </div>
    </div>
  );
}
