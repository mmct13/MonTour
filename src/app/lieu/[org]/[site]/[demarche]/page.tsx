import { notFound } from "next/navigation";
import { Direct } from "@/composants/direct.tsx";
import { sql } from "@/lib/db.ts";
import { demarchesOuvertes, etatFile, trouverSite } from "@/lib/file.ts";
import { visiteur } from "@/lib/visiteur.ts";
import { VueDemarche } from "@/vues/demarche.tsx";

export default async function PageDemarche({ params }: { params: Promise<{ org: string; site: string; demarche: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  const d = s && (await demarchesOuvertes(s.id)).find((x) => String(x.id) === p.demarche);
  if (!s || !d) notFound();
  const [etat, services, qui] = await Promise.all([
    etatFile(s.id), sql<{ id: number; nom: string }[]>`select id, nom from services where site_id = ${s.id}`, visiteur(s),
  ]);
  return <><Direct site={s.id} /><VueDemarche s={s} d={d} etat={etat} services={services} {...qui} /></>;
}
