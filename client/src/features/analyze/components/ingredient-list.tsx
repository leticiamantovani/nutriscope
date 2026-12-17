"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import type { FlaggedIngredient, Verdict } from "../model/types";
import { VERDICTS_BY_SEVERITY, VERDICT_META } from "../model/verdict";
import { IngredientRow } from "./ingredient-row";

export interface IngredientListProps {
  ingredients: FlaggedIngredient[];
  className?: string;
}

/**
 * Report lines in label order (first = largest quantity), printed one
 * after another, with a footnote when any verdict was estimated.
 */
export function IngredientList({ ingredients, className }: IngredientListProps) {
  const reduceMotion = useReducedMotion();
  const hasEstimates = ingredients.some((item) => item.source === "estimated");

  return (
    <div className={cn("space-y-4", className)}>
      <motion.ol
        aria-label="Classified ingredients, in label order"
        className="border-t border-foreground"
        initial={reduceMotion ? false : "hidden"}
        animate="visible"
        variants={{
          visible: { transition: { staggerChildren: 0.07 } },
        }}
      >
        {ingredients.map((ingredient, index) => (
          <IngredientRow
            key={`${ingredient.name}-${index}`}
            ingredient={ingredient}
            index={index}
          />
        ))}
      </motion.ol>

      {hasEstimates ? (
        <p className="flex gap-2 font-mono text-small text-muted-foreground">
          <span className="font-bold text-pen" aria-hidden="true">
            *
          </span>
          <span>
            Estimated by AI. This ingredient isn&apos;t in the curated list for
            this product, so its verdict is inferred. Check the physical
            package.
          </span>
        </p>
      ) : null}
    </div>
  );
}

export interface VerdictTallyProps {
  ingredients: FlaggedIngredient[];
  className?: string;
}

/**
 * Count per verdict, worst first — the "amount per serving" strip of the
 * report. Zero cells stay in place, in neutral ink, so the four columns
 * always read the same.
 */
export function VerdictTally({ ingredients, className }: VerdictTallyProps) {
  const counts = countByVerdict(ingredients);

  return (
    <dl
      aria-label="Ingredients per verdict"
      className={cn("grid grid-cols-2 sm:grid-cols-4", className)}
    >
      {VERDICTS_BY_SEVERITY.map((verdict, index) => {
        const meta = VERDICT_META[verdict];
        const Icon = meta.icon;
        const count = counts[verdict];
        return (
          <div
            key={verdict}
            className={cn(
              "flex flex-col-reverse gap-1 border-foreground px-4 py-3 sm:px-6",
              index % 2 === 0 && "border-r",
              index < 2 && "border-b sm:border-b-0",
              index === 1 && "sm:border-r",
              count > 0 ? meta.classes.ink : "text-muted-foreground",
              count > 0 && verdict === "carcinogenic" && meta.classes.row,
            )}
          >
            <dt className="flex items-center gap-1.5 font-mono text-micro tracking-wide uppercase">
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {pluralize(verdict)}
            </dt>
            <dd
              className={cn(
                "font-display condensed text-display tabular-nums",
                count > 0 ? "font-black" : "font-extralight",
              )}
            >
              {count}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function countByVerdict(items: FlaggedIngredient[]): Record<Verdict, number> {
  const counts: Record<Verdict, number> = {
    adequate: 0,
    moderate: 0,
    avoid: 0,
    carcinogenic: 0,
  };
  for (const item of items) counts[item.verdict] += 1;
  return counts;
}

function pluralize(verdict: Verdict): string {
  if (verdict === "avoid") return "To avoid";
  return VERDICT_META[verdict].label;
}
