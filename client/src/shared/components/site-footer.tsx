import { BrandLogo } from "./brand-logo";
import { Container } from "./container";

/** Bottom of the label: the small print, set like it. */
export function SiteFooter() {
  return (
    <footer className="mt-auto pb-10">
      <Container>
        <div className="bar-t grid gap-8 pt-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="space-y-3">
            <BrandLogo />
            <p className="max-w-xs text-small text-muted-foreground">
              Reads the ingredient list on packaged food. Doesn&apos;t count
              calories and never will.
            </p>
          </div>
          <div className="space-y-2 md:border-l md:border-foreground md:pl-6">
            <h2 className="type-label">Small print</h2>
            <p className="font-mono text-small text-muted-foreground">
              Verdicts are informational, based on public research about food
              additives, and may not match the exact package in your hand.
              They are not medical or dietary advice. Ingredient data from{" "}
              <a
                href="https://world.openfoodfacts.org/"
                className="text-foreground underline underline-offset-2 hover:text-pen"
              >
                Open Food Facts
              </a>
              , available under the{" "}
              <a
                href="https://opendatacommons.org/licenses/odbl/1-0/"
                className="text-foreground underline underline-offset-2 hover:text-pen"
              >
                Open Database License
              </a>
              .
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
