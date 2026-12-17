"use client";

import { motion, type Variants } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import type { FlaggedIngredient } from "../model/types";
import { VERDICT_META, isEmphasized } from "../model/verdict";

const PRINT_EASE = [0.7, 0, 0.25, 1] as const;

/** Each line wipes in left → right, like a label printer head passing. */
const rowVariants: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  visible: {
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: 0.34, ease: PRINT_EASE },
  },
};

/** Serious verdicts land after their line, like a stamp. */
const stampVariants: Variants = {
  hidden: { opacity: 0, scale: 1.7 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { delay: 0.22, duration: 0.3, ease: [0.3, 1.6, 0.5, 1] },
  },
};

export interface IngredientRowProps {
  ingredient: FlaggedIngredient;
  /** Position on the package label (0 = largest amount). */
  index: number;
}

/**
 * One line of the report: label position, name, dotted leader, verdict.
 * The verdict is conveyed by color AND icon AND its printed name;
 * "avoid" fills the line and "carcinogenic" prints it reversed so both
 * dominate the list. AI-estimated items carry a pen asterisk that points
 * to the footnote.
 */
export function IngredientRow({ ingredient, index }: IngredientRowProps) {
  const meta = VERDICT_META[ingredient.verdict];
  const Icon = meta.icon;
  const emphasized = isEmphasized(ingredient.verdict);
  const estimated = ingredient.source === "estimated";

  return (
    <motion.li
      variants={rowVariants}
      className={cn(
        "flex items-baseline gap-3 border-b border-l-4 border-b-border px-3 py-2.5",
        meta.classes.row,
      )}
    >
      <span
        aria-hidden="true"
        className="w-6 shrink-0 font-mono text-micro tabular-nums opacity-70"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span
          className={cn(
            "max-w-full min-w-0 flex-auto font-mono text-small break-words sm:flex-none",
            emphasized && "font-semibold",
          )}
        >
          {ingredient.name}
          {estimated ? (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "ml-0.5 font-bold",
                  ingredient.verdict === "carcinogenic" ? "text-current" : "text-pen",
                )}
              >
                *
              </span>
              <span className="sr-only"> (verdict estimated by AI)</span>
            </>
          ) : null}
        </span>
        <span aria-hidden="true" className="leader hidden h-2 min-w-6 flex-1 opacity-45 sm:block" />
        <motion.span
          variants={emphasized ? stampVariants : undefined}
          className={cn(
            "ml-auto inline-flex shrink-0 items-baseline gap-1.5 font-mono text-small tracking-wide uppercase",
            meta.classes.mark,
          )}
        >
          <span className="sr-only">: </span>
          <Icon className="size-4 shrink-0 translate-y-[0.18em]" aria-hidden="true" />
          {meta.label}
        </motion.span>
      </div>
    </motion.li>
  );
}
