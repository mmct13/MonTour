import Link from "next/link";
import { notFound } from "next/navigation";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { direAttente } from "@/lib/domaine/estimation.ts";
import { ouverture } from "@/lib/domaine/horaires.ts";
import { demarchesOuvertes, etatFile, listerSites, trouverSite } from "@/lib/file.ts";

export default async function PageSite({ params }: { params: Promise<{ org: string; site: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  if (!s) notFound();
  const [demarches, etat, freres] = await Promise.all([demarchesOuvertes(s.id), etatFile(s.id), listerSites(p.org)]);
  const e = ouverture(s.horaires, s.fermetures);
  const hors = !e.ouvert && s.reglages.fonctionnement.horsHoraires;
  return (
    <Habillage couleur={s.reglages.apparence.couleur}>
      <Direct site={s.id} />
      <EnTeteLieu organisation={s.org_nom} site={s.nom} logo={s.logo}
        retour={freres.length > 1 ? `/lieu/${p.org}` : undefined} retourTexte="Autres sites">
        <p className="mt-4 text-lg"><strong>{hors ? "Tickets disponibles" : e.texte}</strong>{s.adresse && ` · ${s.adresse}`}</p>
      </EnTeteLieu>
      <main className="mx-auto max-w-3xl px-5 py-8">
        {s.reglages.messages.accueil && (
          <p className="mb-7 rounded-lg border-l-8 border-alerte bg-white px-5 py-4 text-xl font-bold">{s.reglages.messages.accueil}</p>
        )}
        <h2 className="text-3xl">Que venez-vous faire ?</h2>
        <ul className="carte mt-5 divide-y divide-trait">
          {demarches.map((d) => (
            <li key={d.id}>
              <Link href={`/lieu/${p.org}/${p.site}/${d.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 hover:bg-fond">
                <span className="min-w-0 flex-1 basis-64">
                  <span className="block text-xl font-bold">{d.nom}</span>
                  <span className="block text-gris">{d.description}{d.etapes.length > 1 && ` ${d.etapes.length} étapes.`}</span>
                </span>
                <span className="font-titre text-xl font-bold text-marque">{direAttente(etat.parService.get(d.etapes[0]!) ?? null)}</span>
              </Link>
            </li>
          ))}
          {!demarches.length && <li className="px-5 py-8 text-gris">Aucune démarche n’est proposée pour le moment.</li>}
        </ul>
        <p className="mt-4 text-gris">Le temps indiqué est l’attente estimée avant d’être reçu{demarches.some((d) => d.etapes.length > 1) && " à la première étape"}.</p>
      </main>
      <PiedPublic />
    </Habillage>
  );
}
