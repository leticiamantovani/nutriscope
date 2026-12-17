"use client";

import { PencilLine, RotateCcw } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { Button } from "@/shared/components/ui/button";
import type { AnalyzeFailure } from "../model/analysis";

interface FeedbackActions {
  onRetry: () => void;
  /** Focuses the input so the user can try a different name. */
  onEdit: () => void;
}

export interface NotFoundStateProps extends FeedbackActions {
  query: string;
}

/** Specific message when the backend cannot identify the product. */
export function NotFoundState({ query, onRetry, onEdit }: NotFoundStateProps) {
  return (
    <EmptyState
      stamp="Not on file"
      title={`Couldn't find “${query}”`}
      description={
        <>
          Try adding the brand and the kind of product, like “filled cookie
          brand X”, or check the spelling. Very new products may not be in
          the database yet.
        </>
      }
      action={
        <>
          <Button size="lg" onClick={onEdit}>
            <PencilLine data-icon="inline-start" aria-hidden="true" />
            Try another name
          </Button>
          <Button size="lg" variant="outline" onClick={onRetry}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            Search again
          </Button>
        </>
      }
    />
  );
}

export interface ErrorStateProps extends FeedbackActions {
  failure: AnalyzeFailure;
}

/** Generic failure with a clear retry path. */
export function ErrorState({ failure, onRetry, onEdit }: ErrorStateProps) {
  const isNetwork = failure.kind === "network";
  return (
    <EmptyState
      stamp={isNetwork ? "No signal" : "Misprint"}
      title={isNetwork ? "We couldn't connect" : "The analysis failed"}
      description={
        isNetwork
          ? "Check your connection and try again. What you typed is still in the search box."
          : failure.message || "Something went wrong while reading this product."
      }
      action={
        <>
          <Button size="lg" onClick={onRetry}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            Try again
          </Button>
          <Button size="lg" variant="outline" onClick={onEdit}>
            Edit search
          </Button>
        </>
      }
    />
  );
}

/** Inline notice shown above partial results when the stream broke. */
export function InterruptedBanner({ onRetry }: Pick<FeedbackActions, "onRetry">) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 border-2 border-dashed border-foreground bg-secondary px-4 py-3 text-small sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        <span className="type-label mr-2 bg-foreground px-1.5 py-0.5 text-background">
          Incomplete
        </span>
        <strong className="font-semibold">The connection dropped halfway through.</strong>{" "}
        What arrived is below; the note may stop mid-sentence.
      </p>
      <Button size="sm" variant="outline" onClick={onRetry} className="shrink-0">
        <RotateCcw data-icon="inline-start" aria-hidden="true" />
        Retry analysis
      </Button>
    </div>
  );
}
