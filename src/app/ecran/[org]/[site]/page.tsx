import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Direct } from "@/composants/direct.tsx";
import { sql } from "@/lib/db.ts";
import { appelsRecents, etatFile, trouverSite } from "@/lib/file.ts";
import { adressePublique } from "@/lib/hote.ts";
import { voixDe } from "@/lib/langues.ts";
import { VueEcran } from "@/vues/ecran.tsx";

export const metadata: Metadata = { title: "Écran" };

export default async function Ecran({ params }: { params: Promise<{ org: string; site: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  if (!s) notFound();
  const base = await adressePublique(p.org);
  const [appels, etat, services, qr, v] = await Promise.all([
    appelsRecents(s.id, 1 + s.o["ecran.appels"]), etatFile(s.id),
    sql<{ id: number; nom: string; lettre: string }[]>`select id, nom, lettre from services where site_id = ${s.id} and actif order by lettre`,
    QRCode.toString(`${base}/lieu/${p.org}/${p.site}`, { type: "svg", margin: 0, color: { dark: "#0f211a" } }),
    voixDe(s),
  ]);
  return <><Direct site={s.id} secours={15} /><VueEcran s={s} v={v} appels={appels} etat={etat} services={services} qr={qr} /></>;
}
