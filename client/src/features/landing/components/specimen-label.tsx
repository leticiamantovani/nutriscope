import type { CSSProperties } from "react";
import { cn, delay } from "@/shared/lib/utils";

type Mark = "circle" | "underline";
type Part = string | { text: string; mark: Mark; at: number };

/** Same product the mock returns, so the landing and a first search agree. */
const INGREDIENTS: Part[] = [
  "Enriched wheat flour, ",
  { text: "sugar", mark: "underline", at: 1150 },
  ", ",
  { text: "hydrogenated vegetable fat", mark: "circle", at: 1300 },
  ", cocoa powder, glucose syrup, corn starch, salt, ",
  { text: "caramel color IV", mark: "circle", at: 1550 },
  ", soy lecithin, ",
  { text: "antioxidant TBHQ", mark: "circle", at: 1800 },
  ", sodium bicarbonate, artificial flavor, ",
  { text: "tartrazine", mark: "circle", at: 2050 },
  ".",
];

/** Bar/gap widths in px for the decorative barcode. */
const BARS = [2, 1, 1, 2, 3, 1, 1, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1, 1, 3, 2, 1, 1, 2, 1, 1, 3, 1, 2];

const penLength = { "--pen-length": 900 } as CSSProperties;

/**
 * A printed ingredient panel with the additives circled in blue pen —
 * what the product does, shown before you type anything. The pen marks
 * draw in after the label lands; under reduced motion they are simply there.
 */
export function SpecimenLabel() {
  return (
    <div
      role="img"
      aria-label="A sample ingredient label with four additives circled in pen"
      className="relative mx-auto w-full max-w-sm -rotate-2 animate-drop"
      style={delay(360)}
    >
      <div
        aria-hidden="true"
        className="halftone absolute inset-0 translate-x-3 translate-y-3 opacity-35"
      />
      <div className="relative border-2 border-foreground bg-card p-5">
        <p className="font-display condensed text-heading font-black uppercase">
          Ingredients
        </p>
        <div className="bar-t mt-2" />
        <p className="mt-3 font-mono text-small leading-[1.95]">
          {INGREDIENTS.map((part, index) =>
            typeof part === "string" ? (
              part
            ) : (
              <PenMark key={index} mark={part.mark} at={part.at}>
                {part.text}
              </PenMark>
            ),
          )}
        </p>
        <p className="mt-3 border-t border-foreground pt-2 font-mono text-micro uppercase">
          Contains wheat and soy. May contain milk.
        </p>
        <div className="rule-t mt-3 flex items-end justify-between gap-4 pt-3">
          <p className="font-mono text-micro uppercase">
            Lot 0417-B
            <br />
            Best before 03 2027
          </p>
          <div className="flex h-10 items-stretch">
            {BARS.map((width, index) => (
              <span
                key={index}
                className={index % 2 === 0 ? "bg-foreground" : undefined}
                style={{ width }}
              />
            ))}
          </div>
        </div>
        <p
          className="mt-4 -rotate-2 font-mono text-small font-medium text-pen animate-rise"
          style={delay(2350)}
        >
          → 3 to avoid, 1 carcinogen.
        </p>
      </div>
    </div>
  );
}

function PenMark({
  mark,
  at,
  children,
}: {
  mark: Mark;
  at: number;
  children: string;
}) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute overflow-visible",
          mark === "circle"
            ? "-inset-x-2 -inset-y-1 h-[calc(100%+0.5rem)] w-[calc(100%+1rem)]"
            : "inset-x-0 -bottom-1 h-2 w-full",
        )}
        viewBox={mark === "circle" ? "0 0 100 40" : "0 0 100 10"}
        preserveAspectRatio="none"
      >
        <path
          d={
            mark === "circle"
              ? "M8 24C3 11 38 3 68 4s32 9 29 20-38 15-66 13S0 29 7 16 32 3 55 3"
              : "M1 6Q12 1 25 5T50 5T75 5T99 4"
          }
          className="fill-none stroke-pen animate-pen"
          strokeWidth="1.75"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ ...penLength, ...delay(at) }}
        />
      </svg>
    </span>
  );
}
