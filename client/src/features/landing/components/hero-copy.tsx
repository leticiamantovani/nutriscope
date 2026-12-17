import { delay } from "@/shared/lib/utils";

/** Above-the-fold title. Kept separate so the analyze flow stays generic. */
export function HeroTitle() {
  return (
    <h1 className="text-mega">
      <span className="block animate-print" style={delay(120)}>
        Read the label.
      </span>
      <span className="block font-extralight animate-print" style={delay(320)}>
        All of it.
      </span>
    </h1>
  );
}

/** Intro paragraph; placed by AnalyzeExperience relative to the search. */
export function HeroLead() {
  return (
    <p className="max-w-xl text-body animate-rise sm:text-lead" style={delay(520)}>
      Type the name of something that comes in a package: a cookie, a cup
      of instant noodles, a soda. We pull up its ingredient list, mark
      every line{" "}
      <strong className="font-semibold">
        adequate, moderate, avoid or carcinogenic
      </strong>
      , and explain the ones worth a second look.
    </p>
  );
}

export function HeroCompactTitle() {
  return (
    <div className="space-y-2">
      <h1 className="text-display">Read another label</h1>
      <p className="text-small text-muted-foreground">
        Every report has its own address. Copy the URL to share it.
      </p>
    </div>
  );
}
