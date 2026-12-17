import { Archivo, IBM_Plex_Mono } from "next/font/google";

/**
 * Typography sources. Only the CSS variables are consumed elsewhere
 * (see tokens.css → --font-display / --font-sans / --font-mono).
 *
 * Archivo is loaded with its width axis so one family covers both the
 * extra-condensed display cuts and the normal-width reading text —
 * the way packaging is actually typeset.
 */
export const sansFont = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});
