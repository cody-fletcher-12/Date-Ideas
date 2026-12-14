import { Share, SquarePlus } from "lucide-react";

export function IOSInstallSteps() {
  return (
    <ol className="space-y-2.5 text-[15px]">
      <li className="flex items-start gap-3">
        <Step n={1} />
        <span>
          In Safari, tap <Share className="inline size-4 -translate-y-0.5" aria-label="Share" /> <strong>Share</strong> at the bottom of the
          screen.
        </span>
      </li>
      <li className="flex items-start gap-3">
        <Step n={2} />
        <span>
          Scroll down and tap <SquarePlus className="inline size-4 -translate-y-0.5" aria-hidden="true" /> <strong>Add to Home Screen</strong>, then{" "}
          <strong>Add</strong>.
        </span>
      </li>
      <li className="flex items-start gap-3">
        <Step n={3} />
        <span>Open Date Ideas from the new icon on your Home Screen, come back here and turn on notifications.</span>
      </li>
    </ol>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary tabular">
      {n}
    </span>
  );
}
