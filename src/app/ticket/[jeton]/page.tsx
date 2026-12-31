import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlerteAppel } from "@/composants/alerte-appel.tsx";
import { Direct } from "@/composants/direct.tsx";
import { etatFile, lireTicket } from "@/lib/file.ts";
import { orgImposee } from "@/lib/hote.ts";
import { langues, voixDe } from "@/lib/langues.ts";
import { clesNotification } from "@/lib/notifications.ts";
import { VueAppel, VueTicket } from "@/vues/ticket.tsx";

export async function generateMetadata({ params }: { params: Promise<{ jeton: string }> }): Promise<Metadata> {
  return { title: "Mon ticket", robots: { index: false }, manifest: `/ticket/${encodeURIComponent((await params).jeton)}/manifeste` };
}

export default async function PageTicket({ params }: { params: Promise<{ jeton: string }> }) {
  const t = await lireTicket((await params).jeton);
  if (!t || ((await orgImposee()) ?? t.site.org_slug) !== t.site.org_slug) notFound();
  const v = await voixDe(t.site, t.langue_id);
  const langue = t.langue_id ? (await langues(t.site.organisation_id)).find((l) => l.id === t.langue_id)?.code : undefined;

  if (t.statut === "appele" && t.du_jour) {
    return (
      <>
        <Direct site={t.site_id} />
        <AlerteAppel cle={String(t.annonce_a?.getTime())} titre={`${v.t("ticket.appel")} : ${v.d(t.guichet!)}`} />
        <VueAppel t={t} v={v} langue={langue} />
      </>
    );
  }
  const etat = t.statut === "attente" && t.du_jour ? await etatFile(t.site_id) : null;
  const avant = etat ? etat.ordre.filter((x) => x.service_id === t.service_id).findIndex((x) => x.id === t.id) : -1;
  return (
    <>
      {t.du_jour && <Direct site={t.site_id} />}
      <VueTicket t={t} v={v} avant={avant} minutes={etat?.parTicket.get(t.id) ?? null} langue={langue}
        cle={t.site.o["module.notifications"] ? (await clesNotification()).publicKey : null} />
    </>
  );
}
