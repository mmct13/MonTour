import Link from "next/link";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ChoixLangue, type LangueProposee } from "@/composants/choix-langue.tsx";
import { Icone } from "@/composants/icone.tsx";
import { disponibilite, type Demarche, type EtatFile, type Site } from "@/lib/file.ts";
import { reservable } from "@/lib/rendezvous.ts";
import type { Voix } from "@/lib/voix.ts";

export type Langues = { langues: LangueProposee[]; langue: LangueProposee | null };

/** Page d'un site : ce qu'on vient y faire. */
export function VueAccueil({ s, v, demarches, etat, plusieurs, langues, langue }: Langues & { s: Site; v: Voix; demarches: Demarche[]; etat: EtatFile; plusieurs: boolean }) {
  const lieu = `/lieu/${s.org_slug}/${s.slug}`;
  const important = v.t("accueil.important");
  return (
    <Habillage o={s.o} langue={langue?.code}>
      <EnTeteLieu organisation={s.org_nom} site={s.nom} logo={s.logo} image={s.image_v && `/api/image/${s.org_slug}?v=${s.image_v}`}
        retour={plusieurs ? `/lieu/${s.org_slug}` : undefined} retourTexte={v.t("accueil.autres")} langues={<ChoixLangue langues={langues} active={langue?.id ?? null} />}>
        <p className="mt-4 text-lg"><strong>{v.horaire(disponibilite(s).etat)}</strong>{s.adresse && ` · ${s.adresse}`}</p>
      </EnTeteLieu>
      <main className="mx-auto max-w-3xl px-5 py-8">
        {important && <p className="mb-7 rounded-lg border-l-8 border-alerte bg-white px-5 py-4 text-xl font-bold">{important}</p>}
        <h2 className="text-3xl">{v.t("accueil.question")}</h2>
        <ul className="carte mt-5 divide-y divide-trait">
          {demarches.map((d) => (
            <li key={d.id}>
              <Link href={`${lieu}/${d.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-5 hover:bg-fond">
                <Icone nom={d.icone} className="size-9 shrink-0 text-marque-texte" />
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block text-xl font-bold">{v.d(d.nom)}</span>
                  {d.description && <span className="block text-gris">{v.d(d.description)}</span>}
                  {d.prix && <span className="block">{v.t("demarche.prix", { prix: v.d(d.prix) })}</span>}
                </span>
                <span className="font-titre text-xl font-bold text-marque-texte">{v.attente(etat.parService.get(d.etapes[0]!) ?? null)}</span>
              </Link>
            </li>
          ))}
          {!demarches.length && <li className="px-5 py-8 text-gris">{v.t("accueil.vide")}</li>}
        </ul>
        <p className="mt-4 text-gris">{v.t("accueil.attente")}</p>
        {demarches.some((d) => reservable(s, d)) && <Link href={`${lieu}/rendez-vous`} className="btn btn-clair btn-grand mt-6">{v.t("rdv.deja")}</Link>}
      </main>
      <PiedPublic v={v} prive={!demarches.some((d) => d.champs.length)} />
    </Habillage>
  );
}
