import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";

export type PersonLike = {
  id: string;
  name: string;
  displayName: string | null;
  image: string | null;
  color: string | null;
};

export function personName(p: Pick<PersonLike, "name" | "displayName"> | null | undefined) {
  if (!p) return "Someone";
  return p.displayName?.trim() || p.name.split(" ")[0] || p.name;
}

export function PersonAvatar({ person, size = "sm", className }: { person: PersonLike | null | undefined; size?: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const name = personName(person);
  const dims = { xs: "size-5 text-[10px] ring-[1.5px]", sm: "size-6 text-[11px] ring-2", md: "size-9 text-sm ring-2", lg: "size-14 text-xl ring-[3px]" }[size];
  return (
    <span
      data-swatch={swatchOrDefault(person?.color)}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--sw-bg)] font-semibold text-[var(--sw-fg)] ring-[var(--sw)] ring-offset-1 ring-offset-background",
        dims,
        className,
      )}
      aria-hidden="true"
    >
      {person?.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

export function PersonTag({ person, verb = "Added by", me }: { person: PersonLike | null | undefined; verb?: string; me?: string }) {
  const isMe = me && person?.id === me;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
      <PersonAvatar person={person} size="xs" />
      <span>
        {verb} <span className="font-medium text-foreground">{isMe ? "you" : personName(person)}</span>
      </span>
    </span>
  );
}
