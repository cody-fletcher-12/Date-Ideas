import type { SVGProps } from "react";

/** A mason jar with a heart inside, drawn to match lucide's 24px / 2px stroke style. */
export function JarIcon({ filled, ...props }: SVGProps<SVGSVGElement> & { filled?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="7" y="2" width="10" height="3" rx="1" />
      <path d="M8.5 5v1.2C6.4 7.3 5 9 5 11.2V19a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7.8c0-2.2-1.4-3.9-3.5-5V5" fill={filled ? "currentColor" : "none"} fillOpacity={filled ? 0.18 : 0} />
      <path
        d="M12 18.2s-3-1.8-3-4.2c0-1 .8-1.8 1.7-1.8.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.9 0 1.7.8 1.7 1.8 0 2.4-3 4.2-3 4.2Z"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}
