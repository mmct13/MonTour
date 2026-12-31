import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Mon Tour", template: "%s | Mon Tour" },
  description: "Prenez votre ticket, attendez où vous voulez, on vous appelle quand c’est votre tour.",
};
export const viewport: Viewport = { themeColor: "#00664a" };

export default function Racine({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
