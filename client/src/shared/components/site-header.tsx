import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";

const LINKS = [
  { href: "#how-it-works", label: "Directions" },
  { href: "#verdicts", label: "Verdicts" },
];

/** Top of the label: wordmark, two anchors, then the heavy bar drawn on load. */
export function SiteHeader() {
  return (
    <header>
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandLogo />
        </Link>
        <nav aria-label="Primary">
          <ul className="flex items-center sm:gap-4">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="type-label px-1 py-1 tracking-normal text-muted-foreground sm:px-1.5 sm:tracking-(--text-micro--letter-spacing) underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <Container>
        <div aria-hidden="true" className="bar-t animate-rule" />
      </Container>
    </header>
  );
}
