import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Direct } from "@/composants/direct.tsx";
import { adressePublique, orgImposee } from "@/lib/hote.ts";
import { langues, voixDe } from "@/lib/langues.ts";
import { clesNotification } from "@/lib/notifications.ts";
import { lireRdv } from "@/lib/rendezvous.ts";
import { VueRdv } from "@/vues/rendezvous.tsx";

export async function generateMetadata({ params }: { params: Promise<{ jeton: string }> }): Promise<Metadata> {
  return { title: "Mon rendez-vous", robots: { index: false }, manifest: `/rendez-vous/${encodeURIComponent((await params).jeton)}/manifeste` };
}

export default async function PageRdv({ params }: { params: Promise<{ jeton: string }> }) {
  const r = await lireRdv((await params).jeton);
  if (!r || ((await orgImposee()) ?? r.site.org_slug) !== r.site.org_slug) notFound();
  if (r.ticket) redirect(`/ticket/${r.ticket}`);
  const { o } = r.site;
  const [v, liste, qr] = await Promise.all([
    voixDe(r.site, r.langue_id), r.langue_id ? langues(r.site.organisation_id) : [],
    QRCode.toString(`${await adressePublique(r.site.org_slug)}/rendez-vous/${r.jeton}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }),
  ]);
  const rappels = o["module.notifications"] && (o["rdv.rappel"] > 0 || o["rdv.rappel2"] > 0);
  return (
    <>
      {r.statut === "pris" && <Direct site={r.site_id} />}
      <VueRdv r={r} v={v} qr={qr} cle={rappels ? (await clesNotification()).publicKey : null} langue={liste.find((l) => l.id === r.langue_id)?.code} />
    </>
  );
}
