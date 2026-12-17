"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Analysis, AnalysisPhase, AnalyzeFailure } from "../model/analysis";
import type { ProductSummary } from "../model/types";
import { ErrorState, InterruptedBanner, NotFoundState } from "./analysis-feedback";
import { AnalysisProgress } from "./analysis-progress";
import {
  ExplanationSkeleton,
  IngredientsSkeleton,
  TallySkeleton,
} from "./analysis-skeleton";
import { IngredientList, VerdictTally } from "./ingredient-list";
import { StreamingText } from "./streaming-text";

export interface AnalysisPanelProps {
  query: string;
  phase: AnalysisPhase;
  analysis: Analysis | undefined;
  failure: AnalyzeFailure | null;
  isStreaming: boolean;
  onRetry: () => void;
  onEdit: () => void;
}

const fade = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
};

/**
 * The report sheet for one query, laid out like a spec sheet: header with
 * product facts, a verdict tally strip, the ingredient lines, and the
 * explanation as a pen note in the margin. Renders progressively and
 * swaps to a dedicated state for not-found, transport errors and
 * interrupted streams (which keep partial data).
 */
export function AnalysisPanel({
  query,
  phase,
  analysis,
  failure,
  isStreaming,
  onRetry,
  onEdit,
}: AnalysisPanelProps) {
  const isNotFound = failure?.kind === "not_found";
  const isHardError =
    failure &&
    (failure.kind === "network" ||
      failure.kind === "rate_limited" ||
      failure.kind === "unknown");
  const isInterrupted = failure?.kind === "interrupted";

  return (
    <section
      aria-labelledby="analysis-title"
      className="border-2 border-foreground bg-card"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isNotFound ? (
          <motion.div key="not-found" {...fade} className="px-5 py-12 sm:px-10">
            <h2 id="analysis-title" className="sr-only">
              Product not found
            </h2>
            <NotFoundState query={query} onRetry={onRetry} onEdit={onEdit} />
          </motion.div>
        ) : isHardError ? (
          <motion.div key="error" {...fade} className="px-5 py-12 sm:px-10">
            <h2 id="analysis-title" className="sr-only">
              Analysis error
            </h2>
            <ErrorState failure={failure} onRetry={onRetry} onEdit={onEdit} />
          </motion.div>
        ) : (
          <motion.div key="result" {...fade}>
            <header className="bar-b px-4 pt-4 pb-5 sm:px-8 sm:pt-6">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="type-label text-muted-foreground">Ingredient report</p>
                {phase !== "failed" ? <AnalysisProgress phase={phase} /> : null}
              </div>
              <h2 id="analysis-title" className="mt-4 text-display break-words">
                “{query}”
              </h2>
              {analysis?.product ? <ProductFacts product={analysis.product} /> : null}
            </header>

            {analysis?.ingredients ? (
              <VerdictTally ingredients={analysis.ingredients} className="rule-b" />
            ) : (
              <TallySkeleton className="rule-b" />
            )}

            {isInterrupted ? (
              <div className="px-4 pt-5 sm:px-8">
                <InterruptedBanner onRetry={onRetry} />
              </div>
            ) : null}

            <div className="grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div className="space-y-4 px-4 py-6 sm:px-8 lg:border-r-2 lg:border-foreground">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-heading">Ingredients</h3>
                  <p className="type-label text-muted-foreground">
                    Label order · most first
                  </p>
                </div>
                {analysis?.ingredients ? (
                  <IngredientList ingredients={analysis.ingredients} />
                ) : (
                  <IngredientsSkeleton />
                )}
              </div>

              <div className="space-y-4 rule-t px-4 py-6 sm:px-8 lg:border-t-0">
                <h3 className="text-heading">What to watch</h3>
                <div className="border-l-2 border-pen pl-4">
                  {analysis && analysis.explanation.length > 0 ? (
                    <StreamingText
                      text={analysis.explanation}
                      isStreaming={isStreaming}
                    />
                  ) : isStreaming ? (
                    <ExplanationSkeleton />
                  ) : null}
                </div>
                {phase === "done" ? (
                  <p className="border-t border-border pt-3 font-mono text-micro text-muted-foreground">
                    Ingredient list from{" "}
                    <a
                      href="https://world.openfoodfacts.org/"
                      className="text-foreground underline underline-offset-2 hover:text-pen"
                    >
                      Open Food Facts
                    </a>
                    . Verdicts are informational and may differ from the
                    package in your hand.
                  </p>
                ) : null}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** Spec-sheet fields for the product the search matched. */
function ProductFacts({ product }: { product: ProductSummary }) {
  const facts = [
    { label: "Matched", value: product.name, href: product.url },
    { label: "Brand", value: product.brands },
    { label: "Barcode", value: product.code },
    {
      label: "NOVA group",
      value: product.nova_group != null ? String(product.nova_group) : "",
    },
  ].filter((fact) => fact.value);

  if (facts.length === 0) return null;

  return (
    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-foreground pt-3">
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0 space-y-0.5">
          <dt className="type-label text-muted-foreground">{fact.label}</dt>
          <dd className="font-mono text-small break-words">
            {fact.href ? (
              <a
                href={fact.href}
                className="underline decoration-dashed underline-offset-4 hover:text-pen"
              >
                {fact.value}
              </a>
            ) : (
              fact.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
