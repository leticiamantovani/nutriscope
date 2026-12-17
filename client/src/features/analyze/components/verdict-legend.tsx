import { cn } from "@/shared/lib/utils";
import { VERDICTS_BY_SEVERITY, VERDICT_META } from "../model/verdict";

export interface VerdictLegendProps {
  className?: string;
}

/**
 * The verdict key, boxed like a nutrition panel. Each line uses the same
 * row treatment as the report, so the key shows exactly what to look for.
 */
export function VerdictLegend({ className }: VerdictLegendProps) {
  return (
    <div className={cn("border-2 border-foreground bg-card p-3 sm:p-4", className)}>
      <p
        aria-hidden="true"
        className="font-display condensed text-heading font-black uppercase"
      >
        Verdict key
      </p>
      <div className="bar-t mt-2" aria-hidden="true" />
      <ul aria-label="Verdict legend">
        {VERDICTS_BY_SEVERITY.map((verdict) => {
          const meta = VERDICT_META[verdict];
          const Icon = meta.icon;
          return (
            <li
              key={verdict}
              className={cn(
                "grid gap-x-4 gap-y-1 border-b border-l-4 border-b-border px-3 py-3 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-baseline",
                meta.classes.row,
              )}
            >
              <span
                className={cn(
                  "inline-flex items-baseline gap-1.5 font-mono text-small tracking-wide uppercase",
                  meta.classes.mark,
                )}
              >
                <Icon className="size-4 shrink-0 translate-y-[0.18em]" aria-hidden="true" />
                {meta.label}
              </span>
              <span className="text-small">
                <span className="sr-only">: </span>
                {meta.description}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
