import { Container } from "@/shared/components/container";

const STEPS = [
  {
    title: "Type what's on the front of the package",
    text: "A plain name works: “instant noodles”, “sandwich cookie”, “cola”. Add the brand if you know it. No account needed.",
  },
  {
    title: "We find the ingredient list",
    text: "The product is looked up in Open Food Facts, an open database of packaged food. Each ingredient is checked against a curated list and gets one of four verdicts.",
  },
  {
    title: "Read the note",
    text: "A short explanation covers the ingredients worth worrying about, and why. If an ingredient isn't in the curated list, the AI estimates its verdict and we mark it with an asterisk.",
  },
];

/** "Directions for use", set like the side panel of a box. */
export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-4 pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <div className="bar-t grid gap-10 pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
          <div className="space-y-4">
            <h2 id="how-title" className="text-display">
              Directions
            </h2>
            <p className="max-w-xs text-muted-foreground">
              No account and nothing to install. All you need is the name on
              the package.
            </p>
          </div>
          <ol className="border-t border-foreground">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-5 border-b border-foreground py-6 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-x-8 sm:py-8"
              >
                <span
                  aria-hidden="true"
                  className="font-display condensed text-mega font-extralight leading-[0.78] tabular-nums"
                >
                  {index + 1}
                </span>
                <div className="space-y-2">
                  <h3 className="text-heading">{step.title}</h3>
                  <p className="max-w-prose text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
