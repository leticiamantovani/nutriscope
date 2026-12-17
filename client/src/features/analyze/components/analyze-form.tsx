"use client";

import { ArrowRight } from "lucide-react";
import { Fragment, useId, useState, type FormEvent, type RefObject } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

const MIN_QUERY_LENGTH = 2;

export interface AnalyzeFormProps {
  /** Value to seed the input with (e.g. from the URL). */
  defaultValue?: string;
  /** Disables the submit affordance while a run is streaming. */
  isBusy?: boolean;
  onSubmit: (query: string) => void;
  /** Quick-start suggestions rendered under the input. */
  examples?: string[];
  inputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
}

/**
 * The single entry point of the product: one input, one button.
 * Pressing Enter or clicking an example both count as "submit".
 */
export function AnalyzeForm({
  defaultValue = "",
  isBusy = false,
  onSubmit,
  examples = [],
  inputRef,
  className,
}: AnalyzeFormProps) {
  const [value, setValue] = useState(defaultValue);
  const [showHint, setShowHint] = useState(false);
  const inputId = useId();
  const hintId = useId();

  const isValid = value.trim().length >= MIN_QUERY_LENGTH;

  function submit(query: string) {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setShowHint(true);
      inputRef?.current?.focus();
      return;
    }
    setShowHint(false);
    onSubmit(trimmed);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(value);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("w-full space-y-4", className)}
      role="search"
      aria-label="Analyze product"
    >
      <label htmlFor={inputId} className="sr-only">
        Packaged food name
      </label>
      <div className="flex flex-col border-(length:--rule-heavy) border-foreground bg-card focus-within:ring-3 focus-within:ring-ring/50 has-[[aria-invalid=true]]:border-destructive sm:flex-row">
        <div className="flex min-w-0 flex-1 items-center">
          <span
            aria-hidden="true"
            className="type-label flex shrink-0 items-center self-stretch border-r border-foreground px-3 text-muted-foreground"
          >
            Product
          </span>
          <Input
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            inputMode="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="sandwich cookie, instant noodles, cola…"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (showHint) setShowHint(false);
            }}
            aria-invalid={showHint || undefined}
            aria-describedby={showHint ? hintId : undefined}
            className="h-14 rounded-none border-0 bg-transparent px-3 text-lead placeholder:text-muted-foreground/80 focus-visible:ring-0 aria-invalid:ring-0 sm:h-16 md:text-lead"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-14 rounded-none border-0 border-t-2 border-foreground px-7 font-display condensed text-lead font-black tracking-wide uppercase focus-visible:ring-0 sm:h-16 sm:border-t-0 sm:border-l-2"
          aria-disabled={!isValid}
        >
          {isBusy ? (
            <>
              Reading
              <span
                className="caret-blink inline-block h-[0.9em] w-2 bg-current"
                aria-hidden="true"
              />
            </>
          ) : (
            <>
              Analyze
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      {showHint ? (
        <p id={hintId} className="text-small text-destructive" role="alert">
          Enter a product name (at least {MIN_QUERY_LENGTH} letters).
        </p>
      ) : null}

      {examples.length > 0 ? (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
          <span className="type-label mr-1 text-muted-foreground">Or try</span>
          {examples.map((example, index) => (
            <Fragment key={example}>
              {index > 0 ? (
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setValue(example);
                  submit(example);
                }}
                className="font-mono text-small underline decoration-dashed decoration-1 underline-offset-4 outline-none transition-colors hover:text-pen hover:decoration-pen focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {example}
              </button>
            </Fragment>
          ))}
        </div>
      ) : null}
    </form>
  );
}
