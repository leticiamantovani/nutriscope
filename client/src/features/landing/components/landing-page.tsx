import { AnalyzeExperience } from "@/features/analyze/components/analyze-experience";
import { Container } from "@/shared/components/container";
import { SiteFooter } from "@/shared/components/site-footer";
import { SiteHeader } from "@/shared/components/site-header";
import { HeroCompactTitle, HeroLead, HeroTitle } from "./hero-copy";
import { HowItWorks } from "./how-it-works";
import { SpecimenLabel } from "./specimen-label";
import { VerdictExplainer } from "./verdict-explainer";

/**
 * Single-page flow: hero with the live input, results in place,
 * then supporting sections. Nothing above the fold competes with the input.
 */
export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="py-8 sm:py-12 lg:pt-12 lg:pb-20 short:pt-4">
          <Container>
            <AnalyzeExperience
              hero={<HeroTitle />}
              lead={<HeroLead />}
              compactTitle={<HeroCompactTitle />}
              aside={<SpecimenLabel />}
            />
          </Container>
        </section>
        <HowItWorks />
        <VerdictExplainer />
      </main>
      <SiteFooter />
    </>
  );
}
