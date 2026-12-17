"use client";

import { Check } from "lucide-react";
import { Fragment } from "react";
import { cn } from "@/shared/lib/utils";
import type { AnalysisPhase } from "../model/analysis";

const STEPS: { phase: AnalysisPhase; label: string; live: string }[] = [
  { phase: "reading", label: "Reading", live: "Reading the product ingredients…" },
  { phase: "classifying", label: "Classifying", live: "Classifying each ingredient…" },
  { phase: "explaining", label: "Explaining", live: "Generating the explanation…" },
];

const ORDER: AnalysisPhase[] = ["reading", "classifying", "explaining", "done"];

export interface AnalysisProgressProps {
  phase: AnalysisPhase;
  className?: string;
}

/**
 * Three-step status line that mirrors the stream: reading → classifying →
 * explaining. The active step prints reversed with a blinking block
 * cursor; completed steps get a check. A visually hidden status line
 * announces changes to screen readers.
 */
export function AnalysisProgress({ phase, className }: AnalysisProgressProps) {
  const current = ORDER.indexOf(phase);
  const liveText =
    phase === "done"
      ? "Analysis complete."
      : STEPS.find((step) => step.phase === phase)?.live ?? "";

  return (
    <div className={className}>
      <p role="status" className="sr-only">
        {liveText}
      </p>
      <ol className="type-label flex flex-wrap items-center gap-x-1 gap-y-1" aria-hidden="true">
        {STEPS.map((step, index) => {
          const state =
            index < current ? "done" : index === current ? "active" : "pending";
          return (
            <Fragment key={step.phase}>
              {index > 0 ? <li className="text-muted-foreground">/</li> : null}
              <li
                className={cn(
                  "inline-flex items-center gap-1.5 px-1.5 py-0.5",
                  state === "done" && "text-foreground",
                  state === "active" && "bg-foreground text-background",
                  state === "pending" && "text-muted-foreground",
                )}
              >
                {state === "done" ? (
                  <Check className="size-3.5" />
                ) : (
                  <span className="tabular-nums">{index + 1}</span>
                )}
                {step.label}
                {state === "active" ? (
                  <span className="caret-blink inline-block h-3 w-1.5 bg-current" />
                ) : null}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}
