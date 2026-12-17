import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

/** Unprinted report lines, sized like real ingredients, not a spinner. */
export function IngredientsSkeleton() {
  const widths = [168, 64, 208, 112, 128, 96, 48, 144, 176, 120];
  return (
    <div className="border-t border-foreground" aria-hidden="true">
      {widths.map((width, index) => (
        <div
          key={index}
          className="flex items-center gap-3 border-b border-l-4 border-border border-l-transparent px-3 py-3"
        >
          <span className="w-6 shrink-0 font-mono text-micro text-muted-foreground tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
          <Skeleton className="h-3.5 max-w-[55%]" style={{ width }} />
          <span className="leader hidden h-2 flex-1 text-muted-foreground opacity-50 sm:block" />
          <Skeleton className="ml-auto h-3.5 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Empty tally strip while the ingredients are being read. */
export function TallySkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 sm:grid-cols-4", className)} aria-hidden="true">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className={cn(
            "space-y-2 border-foreground px-4 py-3 sm:px-6",
            index % 2 === 0 && "border-r",
            index < 2 && "border-b sm:border-b-0",
            index === 1 && "sm:border-r",
          )}
        >
          <Skeleton className="h-10 w-10 sm:h-14" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Text-line placeholders for the explanation block. */
export function ExplanationSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-3.5 w-2/3" />
    </div>
  );
}
