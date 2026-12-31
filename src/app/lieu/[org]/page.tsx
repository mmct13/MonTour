import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ouverture } from "@/lib/domaine/horaires.ts";
import { attenteParSite, listerSites } from "@/lib/file.ts";

export default async function Organisation({ params }: { params: Promise<{ org: string }> }) {
  const [sites, attente] = await Promise.all([listerSites((await params).org), attenteParSite()]);
  const o = sites[0];
  if (!o) notFound();
  if (sites.length === 1) redirect(`/lieu/${o.org_slug}/${o.slug}`);
  return (
    <Habillage couleur={o.reglages.apparence.couleur}>
      <EnTeteLieu organisation={o.org_nom} logo={o.logo} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        <h2 className="text-2xl">Choisissez le site le moins chargé</h2>
        <ul className="carte mt-5 divide-y divide-trait">
          {sites.toSorted((a, b) => (attente.get(a.id) ?? 0) - (attente.get(b.id) ?? 0)).map((s) => {
            const e = ouverture(s.horaires, s.fermetures);
            const hors = s.reglages.fonctionnement.horsHoraires;
            return (
              <li key={s.id}>
                <Link href={`/lieu/${s.org_slug}/${s.slug}`} className="flex items-center justify-between gap-4 px-5 py-5 hover:bg-fond">
                  <span>
                    <span className="block text-xl font-bold">{s.nom}</span>
                    <span className="block text-gris">{s.adresse}</span>
                    <span className={`mt-1 block font-bold ${e.ouvert || hors ? "text-marque" : "text-alerte"}`}>
                      {!e.ouvert && hors ? "Tickets disponibles" : e.texte}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="numero block text-4xl">{attente.get(s.id) ?? 0}</span>
                    <span className="text-gris">en attente</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
      <PiedPublic />
    </Habillage>
  );
}
