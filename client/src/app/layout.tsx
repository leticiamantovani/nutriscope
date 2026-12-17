import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { monoFont, sansFont } from "@/shared/design-system/fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "NutriScope",
    template: "%s · NutriScope",
  },
  description:
    "Type the name of a packaged food and get its ingredient list back with every item marked adequate, moderate, avoid or carcinogenic. Not calories — the ingredients.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sansFont.variable} ${monoFont.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
