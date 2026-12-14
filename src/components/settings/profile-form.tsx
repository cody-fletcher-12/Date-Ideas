"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { SwatchPicker } from "@/components/settings/swatch-picker";
import { PersonAvatar } from "@/components/person";
import { updatePartnerPhone, updateProfile } from "@/app/actions/profile";
import { swatchOrDefault, type SwatchKey } from "@/lib/palette";

type Me = { id: string; name: string; displayName: string | null; image: string | null; color: string | null; phone: string | null; email: string };
type Partner = { id: string; name: string; displayName: string | null; image: string | null; color: string | null; phone: string | null } | null;

export function ProfileForm({ me, partner, partnerName }: { me: Me; partner: Partner; partnerName: string | null }) {
  const [displayName, setDisplayName] = useState(me.displayName ?? me.name.split(" ")[0] ?? "");
  const [color, setColor] = useState<SwatchKey>(swatchOrDefault(me.color, "tomato"));
  const [phone, setPhone] = useState(me.phone ?? "");
  const [partnerPhone, setPartnerPhone] = useState(partner?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await updateProfile({ displayName, color, phone });
      const next: Record<string, string | undefined> = {};
      if (!res.ok) {
        for (const [k, v] of Object.entries(res.fieldErrors ?? {})) next[k] = v?.[0];
      }
      if (partner && partnerPhone !== (partner.phone ?? "")) {
        const r2 = await updatePartnerPhone(partnerPhone);
        if (!r2.ok) next.partnerPhone = r2.fieldErrors?.phone?.[0] ?? r2.error;
      }
      setErrors(next);
      if (Object.values(next).some(Boolean)) toast.error("Check the highlighted fields");
      else toast.success("Saved");
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <PersonAvatar person={{ ...me, displayName, color }} size="lg" />
        <div className="min-w-0">
          <p className="font-semibold">{displayName || me.name}</p>
          <p className="truncate text-sm text-muted-foreground">{me.email}</p>
        </div>
      </div>
      <Field id="displayName" label="Your name in the app" error={errors.displayName}>
        <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="bg-card" autoComplete="given-name" />
      </Field>
      <div className="space-y-1.5">
        <p className="text-sm font-semibold">Your colour</p>
        <SwatchPicker label="Your colour" value={color} onChange={setColor} />
      </div>
      <Field id="phone" label="Your mobile number" optional hint="Used when your partner requests a date." error={errors.phone}>
        <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 416 555 0123" value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-card tabular" />
      </Field>
      {partner && (
        <Field id="partnerPhone" label={`${partnerName}'s mobile number`} optional hint="Where your date requests are texted." error={errors.partnerPhone}>
          <Input id="partnerPhone" type="tel" inputMode="tel" placeholder="+1 416 555 0123" value={partnerPhone} onChange={(e) => setPartnerPhone(e.target.value)} className="bg-card tabular" />
        </Field>
      )}
      <Button onClick={save} disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}
