import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface EmptyStateProps {
  /** Short rubber-stamp word above the title ("Not on file", "No signal"). */
  stamp?: string;
  title: string;
  description?: ReactNode;
  /** Primary (and optionally secondary) call to action. */
  action?: ReactNode;
  className?: string;
}

/** Message block for empty, error and not-found states, marked with a stamp. */
export function EmptyState({
  stamp,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("mx-auto flex max-w-lg flex-col items-start gap-5", className)}>
      {stamp ? (
        <span
          aria-hidden="true"
          className="inline-block -rotate-3 border-2 border-foreground px-2 py-0.5 font-mono text-small font-semibold tracking-widest uppercase"
        >
          {stamp}
        </span>
      ) : null}
      <div className="space-y-3">
        <h2 className="text-display">{title}</h2>
        {description ? (
          <p className="text-lead text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">{action}</div>
      ) : null}
    </div>
  );
}
