import type { CSSProperties } from "react";
import { createCn } from "cn/config";

/**
 * Class merger aware of our design tokens, so `text-body` (size) and
 * `text-verdict-avoid` (color) are never treated as conflicting.
 * Keep these lists in sync with shared/design-system/tokens.css.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ["mega", "display", "heading", "lead", "body", "small", "micro"],
      color: [
        "pen",
        "pen-soft",
        "paper",
        "paper-deep",
        "ink",
        "verdict-ok",
        "verdict-ok-soft",
        "verdict-ok-border",
        "verdict-caution",
        "verdict-caution-soft",
        "verdict-caution-border",
        "verdict-avoid",
        "verdict-avoid-soft",
        "verdict-avoid-border",
        "verdict-danger",
        "verdict-danger-soft",
        "verdict-danger-border",
        "verdict-danger-foreground",
      ],
    },
  },
});

/** Stagger offset for the CSS entrance utilities (`animate-print`, `animate-rise`…). */
export function delay(ms: number): CSSProperties {
  return { "--delay": `${ms}ms` } as CSSProperties;
}
