import { cn } from "@/shared/lib/utils";

interface BrandLogoProps {
  className?: string;
  /** Hide the wordmark and render only the label mark. */
  markOnly?: boolean;
}

/**
 * NutriScope wordmark: a tiny printed label with one line circled in pen,
 * next to the name set in the two extremes of Archivo (900 / 200).
 */
export function BrandLogo({ className, markOnly = false }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* The mark gives way on very narrow phones; the name stays readable. */}
      <svg
        viewBox="0 0 28 28"
        className={cn("size-7 shrink-0", !markOnly && "max-[379px]:hidden")}
        aria-hidden="true"
      >
        <rect x="1.25" y="1.25" width="25.5" height="25.5" className="fill-card stroke-foreground" strokeWidth="2.5" />
        <rect x="5" y="5" width="18" height="4" className="fill-foreground" />
        <rect x="5" y="12" width="18" height="1.5" className="fill-foreground" />
        <rect x="5" y="16" width="11" height="1.5" className="fill-foreground" />
        <rect x="5" y="20" width="15" height="1.5" className="fill-foreground" />
        <ellipse
          cx="12.5"
          cy="20.75"
          rx="9.5"
          ry="3.4"
          transform="rotate(-7 12.5 20.75)"
          className="fill-none stroke-pen"
          strokeWidth="1.6"
        />
      </svg>
      <span className="sr-only">NutriScope</span>
      {markOnly ? null : (
        <span
          className="font-display condensed text-heading leading-none uppercase"
          aria-hidden="true"
        >
          <span className="font-black">Nutri</span>
          <span className="font-extralight">Scope</span>
        </span>
      )}
    </span>
  );
}
