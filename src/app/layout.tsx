import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/noto-sans";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { lirePlateforme } from "@/lib/plateforme.ts";

const kumbh = localFont({ src: "./polices/kumbh-sans.woff2", weight: "100 900", variable: "--police-kumbh", display: "swap", adjustFontFallback: false });
const sansation = localFont({
  src: [{ path: "./polices/sansation-regular.woff2", weight: "400" }, { path: "./polices/sansation-bold.woff2", weight: "700" }],
  variable: "--police-sansation", display: "swap", adjustFontFallback: false,
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { nom, accroche } = await lirePlateforme();
  return { title: { default: nom, template: `%s | ${nom.replaceAll("%", "")}` }, description: accroche };
}
export const viewport: Viewport = { themeColor: "#00664a" };

export default function Racine({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${kumbh.variable} ${sansation.variable}`}>
      <body>{children}</body>
    </html>
  );
}
