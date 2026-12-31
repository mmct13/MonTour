import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/noto-sans";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { lirePlateforme } from "@/lib/plateforme.ts";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { nom, accroche } = await lirePlateforme();
  return { title: { default: nom, template: `%s | ${nom.replaceAll("%", "")}` }, description: accroche };
}
export const viewport: Viewport = { themeColor: "#00664a" };

export default function Racine({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
