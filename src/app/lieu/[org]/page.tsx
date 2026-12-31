import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ChoixLangue } from "@/composants/choix-langue.tsx";
import { attenteParSite, disponibilite, listerSites } from "@/lib/file.ts";
import { optionsOrganisation } from "@/lib/sites.ts";
import { visiteur } from "@/lib/visiteur.ts";

export default async function Organisation({ params }: { params: Promise<{ org: string }> }) {
  const [sites, attente] = await Promise.all([listerSites((await params).org), attenteParSite()]);
  const premier = sites[0];
  if (!premier) notFound();
  if (sites.length === 1) redirect(`/lieu/${premier.org_slug}/${premier.slug}`);
  // Page commune : les réglages de l'organisation, sans les exceptions d'un site.
  const s = { ...premier, o: await optionsOrganisation(premier.organisation_id) };
  const { v, langues, langue } = await visiteur(s);
  return (
    <Habillage o={s.o} langue={langue?.code}>
      <EnTeteLieu organisation={s.org_nom} logo={s.logo} image={s.image_v && `/api/image/${s.org_slug}?v=${s.image_v}`} langues={<ChoixLangue langues={langues} active={langue?.id ?? null} />} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        <h2 className="text-2xl">{v.t("accueil.sites")}</h2>
        <ul className="carte mt-5 divide-y divide-trait">
          {sites.toSorted((a, b) => (attente.get(a.id) ?? 0) - (attente.get(b.id) ?? 0)).map((x) => {
            const e = disponibilite(x);
            return (
              <li key={x.id}>
                <Link href={`/lieu/${x.org_slug}/${x.slug}`} className="flex items-center justify-between gap-4 px-5 py-5 hover:bg-fond">
                  <span>
                    <span className="block text-xl font-bold">{x.nom}</span>
                    <span className="block text-gris">{x.adresse}</span>
                    <span className={`mt-1 block font-bold ${e.possible ? "text-marque-texte" : "text-alerte"}`}>{v.horaire(e.etat)}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="numero block text-4xl">{attente.get(x.id) ?? 0}</span>
                    <span className="text-gris">{v.t("accueil.enattente")}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
      <PiedPublic v={v} prive={false} />
    </Habillage>
  );
}
