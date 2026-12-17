import { VerdictLegend } from "@/features/analyze/components/verdict-legend";
import { Container } from "@/shared/components/container";

export function VerdictExplainer() {
  return (
    <section id="verdicts" aria-labelledby="verdict-title" className="scroll-mt-4 pb-16 sm:pb-24">
      <Container>
        <div className="bar-t grid gap-10 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="space-y-4">
            <h2 id="verdict-title" className="text-display">
              Four verdicts
            </h2>
            <p className="max-w-md text-muted-foreground">
              Every ingredient gets exactly one. Each verdict has its own mark
              and name as well as its color, so a report reads the same
              printed in black and white.
            </p>
            <p className="max-w-md font-mono text-small">
              <span className="font-semibold text-pen" aria-hidden="true">
                *
              </span>{" "}
              An asterisk means the AI estimated the verdict because the
              ingredient isn&apos;t in the curated list.
            </p>
          </div>
          <VerdictLegend />
        </div>
      </Container>
    </section>
  );
}
