import { cn } from "@/shared/lib/utils";

export interface StreamingTextProps {
  text: string;
  /** Shows a caret and marks the region busy for assistive tech. */
  isStreaming: boolean;
  className?: string;
}

/**
 * Renders the AI explanation as it streams. Paragraphs are split on blank
 * lines; a pen-colored block cursor marks the insertion point while
 * tokens still arrive. `aria-live` lets screen readers pick up the text
 * once it settles.
 */
export function StreamingText({ text, isStreaming, className }: StreamingTextProps) {
  const paragraphs = text.split(/\n{2,}/);

  return (
    <div
      className={cn("space-y-4 text-body text-foreground", className)}
      aria-live="polite"
      aria-busy={isStreaming}
    >
      {paragraphs.map((paragraph, index) => {
        const isLast = index === paragraphs.length - 1;
        return (
          <p
            key={index}
            className={cn(
              "whitespace-pre-wrap",
              index === 0 && "font-semibold",
            )}
          >
            {paragraph}
            {isLast && isStreaming ? (
              <span
                className="caret-blink ml-1 inline-block h-[1em] w-2 translate-y-[0.15em] bg-pen"
                aria-hidden="true"
              />
            ) : null}
          </p>
        );
      })}
    </div>
  );
}
