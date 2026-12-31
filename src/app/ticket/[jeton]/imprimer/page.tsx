import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { LancerImpression } from "@/composants/impression.tsx";
import { pluriel } from "@/lib/domaine/texte.ts";
import { etatFile, lireTicket, siteParId } from "@/lib/file.ts";
import { adressePublique, orgImposee } from "@/lib/hote.ts";

export const metadata: Metadata = { title: "Imprimer le ticket", robots: { index: false } };

/** Ticket pour imprimante thermique de 80 mm : noir pur, aucun aplat, 72 mm utiles. */
export default async function Imprimer({ params, searchParams }: { params: Promise<{ jeton: string }>; searchParams: Promise<{ auto?: string }> }) {
  const t = await lireTicket((await params).jeton);
  const s = t && (await siteParId(t.site_id));
  if (!t || !s || ((await orgImposee()) ?? s.org_slug) !== s.org_slug) notFound();
  const [etat, qr] = await Promise.all([
    etatFile(s.id),
    QRCode.toString(`${await adressePublique(s.org_slug)}/ticket/${t.jeton}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }),
  ]);
  const avant = etat.ordre.filter((x) => x.service_id === t.service_id).findIndex((x) => x.id === t.id);
  const quand = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }).format(t.cree_a);
  return (
    <>
      <article id="ticket" className="mx-auto w-[80mm] bg-white px-[4mm] py-[5mm] text-center text-[4mm] leading-snug text-black">
        <p className="text-[5mm] font-bold">{s.org_nom}</p>
        <p>{s.nom}</p>
        <p className="mt-[3mm] border-t border-black pt-[3mm] font-bold">{t.demarche}</p>
        <p className="numero my-[3mm] text-[26mm]">{t.numero}</p>
        {t.statut === "attente" && <p className="text-[4.6mm] font-bold">{avant <= 0 ? "Vous êtes le prochain" : `${pluriel(avant, "personne")} avant vous`}</p>}
        {t.priorite && <p>Prioritaire : {t.priorite}</p>}
        {t.etapes.length > 1 && <p className="mt-[2mm]">{t.noms_etapes.map((n, i) => <span key={i} className="mx-[1.5mm] inline-block">{i + 1}. {n}</span>)}</p>}
        {t.pieces.length > 0 && (
          <div className="mt-[3mm] border-t border-black pt-[3mm] text-left">
            <p className="font-bold">À préparer</p>
            <ul>{t.pieces.map((x) => <li key={x}>- {x}</li>)}</ul>
          </div>
        )}
        <div className="mt-[3mm] border-t border-black pt-[4mm]">
          <div className="mx-auto size-[32mm] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-[2mm] font-bold">Suivez votre tour sur votre téléphone</p>
        </div>
        <p className="mt-[3mm] text-[3.4mm]">{quand}</p>
      </article>
      <LancerImpression auto={(await searchParams).auto === "1"} />
    </>
  );
}
