import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { LancerImpression } from "@/composants/impression.tsx";
import { adressePublique, orgImposee } from "@/lib/hote.ts";
import { voixDe } from "@/lib/langues.ts";
import { lireRdv } from "@/lib/rendezvous.ts";
import { VuePapierRdv } from "@/vues/papier.tsx";

export const metadata: Metadata = { title: "Imprimer le rendez-vous", robots: { index: false } };

export default async function Imprimer({ params, searchParams }: { params: Promise<{ jeton: string }>; searchParams: Promise<{ auto?: string }> }) {
  const r = await lireRdv((await params).jeton);
  if (!r || r.statut !== "pris" || !r.site.o["module.impression"] || ((await orgImposee()) ?? r.site.org_slug) !== r.site.org_slug) notFound();
  const [qr, v] = await Promise.all([
    QRCode.toString(`${await adressePublique(r.site.org_slug)}/rendez-vous/${r.jeton}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }), voixDe(r.site, r.langue_id),
  ]);
  return <><VuePapierRdv r={r} v={v} qr={qr} /><LancerImpression auto={(await searchParams).auto === "1"} largeur={r.site.o["impression.largeur"]} /></>;
}
