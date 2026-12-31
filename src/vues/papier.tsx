import { fuseau } from "@/lib/domaine/horaires.ts";
import type { TicketPublic } from "@/lib/file.ts";
import type { Voix } from "@/lib/voix.ts";

/** Ticket pour imprimante thermique de 58 ou 80 mm : noir pur, aucun aplat. `qr` : dessin SVG du QR code. */
export function VuePapier({ t, v, avant, qr }: { t: TicketPublic; v: Voix; avant: number; qr: string }) {
  const { o } = t.site;
  const etroit = o["impression.largeur"] === "58";
  const quand = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: fuseau() }).format(t.cree_a);
  const message = v.t("impression.message");
  return (
    <article id="ticket" data-largeur={o["impression.largeur"]}
      className={`mx-auto bg-white py-[5mm] text-center leading-snug wrap-break-word text-black ${etroit ? "w-[58mm] px-[5mm] text-[3.6mm]" : "w-[80mm] px-[4mm] text-[4mm]"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {o["impression.logo"] && t.site.logo && <img src={t.site.logo} alt="" className="mx-auto mb-[2mm] h-[16mm] object-contain grayscale" />}
      <p className="text-[1.25em] font-bold">{t.site.org_nom}</p>
      <p>{t.site.nom}</p>
      <p className="mt-[3mm] border-t border-black pt-[3mm] font-bold">{v.d(t.demarche)}</p>
      <p className="numero my-[3mm] whitespace-nowrap" style={{ fontSize: `${(etroit ? 74 : 104) / Math.max(4, t.numero.length)}mm` }}>{t.numero}</p>
      {o["impression.attente"] && t.statut === "attente" && <p className="text-[1.15em] font-bold">{avant <= 0 ? v.t("ticket.prochain") : v.avant(avant)}</p>}
      {o["impression.priorite"] && t.priorite && <p>{v.t("ticket.prioritaire", { priorite: v.d(t.priorite) })}</p>}
      {o["impression.etapes"] && t.etapes.length > 1 && <p className="mt-[2mm]">{t.noms_etapes.map((n, i) => <span key={i} className="mx-[1.5mm] inline-block">{i + 1}. {v.d(n)}</span>)}</p>}
      {o["impression.pieces"] && t.pieces.length > 0 && (
        <div className="mt-[3mm] border-t border-black pt-[3mm] text-left">
          <p className="font-bold">{v.t("impression.titrePieces")}</p>
          <ul>{t.pieces.map((x) => <li key={x}>- {v.d(x)}</li>)}</ul>
        </div>
      )}
      {o["impression.qr"] && (
        <div className="mt-[3mm] border-t border-black pt-[4mm]">
          <div className="mx-auto size-[32mm] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-[2mm] font-bold">{v.t("impression.suivez")}</p>
        </div>
      )}
      {message && <p className="mt-[3mm] border-t border-black pt-[3mm] whitespace-pre-line">{message}</p>}
      {o["impression.date"] && <p className="mt-[3mm] text-[0.85em]">{quand}</p>}
    </article>
  );
}
