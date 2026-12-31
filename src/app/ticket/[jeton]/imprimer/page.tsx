import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { LancerImpression } from "@/composants/impression.tsx";
import { etatFile, lireTicket } from "@/lib/file.ts";
import { adressePublique, orgImposee } from "@/lib/hote.ts";
import { voixDe } from "@/lib/langues.ts";
import { VuePapier } from "@/vues/papier.tsx";

export const metadata: Metadata = { title: "Imprimer le ticket", robots: { index: false } };

export default async function Imprimer({ params, searchParams }: { params: Promise<{ jeton: string }>; searchParams: Promise<{ auto?: string }> }) {
  const t = await lireTicket((await params).jeton);
  if (!t || !t.site.o["module.impression"] || ((await orgImposee()) ?? t.site.org_slug) !== t.site.org_slug) notFound();
  const [etat, qr, v] = await Promise.all([
    etatFile(t.site_id),
    QRCode.toString(`${await adressePublique(t.site.org_slug)}/ticket/${t.jeton}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }),
    voixDe(t.site, t.langue_id),
  ]);
  const avant = etat.ordre.filter((x) => x.service_id === t.service_id).findIndex((x) => x.id === t.id);
  return (
    <>
      <VuePapier t={t} v={v} avant={avant} qr={qr} />
      <LancerImpression auto={(await searchParams).auto === "1"} largeur={t.site.o["impression.largeur"]} />
    </>
  );
}
