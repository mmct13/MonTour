import { notFound } from "next/navigation";
import { Direct } from "@/composants/direct.tsx";
import { demarchesOuvertes, etatFile, listerSites, trouverSite } from "@/lib/file.ts";
import { visiteur } from "@/lib/visiteur.ts";
import { VueAccueil } from "@/vues/accueil.tsx";

export default async function PageSite({ params }: { params: Promise<{ org: string; site: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  if (!s) notFound();
  const [demarches, etat, freres, qui] = await Promise.all([demarchesOuvertes(s.id), etatFile(s.id), listerSites(p.org), visiteur(s)]);
  return <><Direct site={s.id} /><VueAccueil s={s} demarches={demarches} etat={etat} plusieurs={freres.length > 1} {...qui} /></>;
}
