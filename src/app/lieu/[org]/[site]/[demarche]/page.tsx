import { notFound } from "next/navigation";
import { prendre } from "@/app/actions-usager.ts";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { sql } from "@/lib/db.ts";
import { direAttente } from "@/lib/domaine/estimation.ts";
import { ouverture } from "@/lib/domaine/horaires.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import { demarchesOuvertes, etatFile, trouverSite } from "@/lib/file.ts";

export default async function PageDemarche({ params }: { params: Promise<{ org: string; site: string; demarche: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  const d = s && (await demarchesOuvertes(s.id)).find((x) => String(x.id) === p.demarche);
  if (!s || !d) notFound();
  const [etat, services] = await Promise.all([
    etatFile(s.id),
    sql<{ id: number; nom: string }[]>`select id, nom from services where site_id = ${s.id}`,
  ]);
  const e = ouverture(s.horaires, s.fermetures);
  const possible = e.ouvert || s.reglages.fonctionnement.horsHoraires;
  const premier = d.etapes[0]!;
  return (
    <Habillage couleur={s.reglages.apparence.couleur}>
      <Direct site={s.id} />
      <EnTeteLieu organisation={d.nom} site={`${s.org_nom}, ${s.nom}`} logo={null} retour={`/lieu/${p.org}/${p.site}`} retourTexte="Autres démarches" />
      <main className="mx-auto max-w-3xl px-5 py-8">
        <p className="font-titre text-3xl font-bold">{direAttente(etat.parService.get(premier) ?? null)}</p>
        <p className="text-gris">{pluriel(etat.enAttente.get(premier) ?? 0, "personne")} en attente{d.etapes.length > 1 && " à la première étape"}</p>

        {d.etapes.length > 1 && (
          <section className="mt-9">
            <h2 className="text-2xl">Votre parcours</h2>
            <p className="mt-1 text-gris">Vous gardez le même ticket jusqu’au bout.</p>
            <ol className="mt-4 space-y-3">
              {d.etapes.map((id, i) => (
                <li key={i} className="flex items-center gap-4 text-xl">
                  <span className="numero grid size-10 shrink-0 place-items-center rounded-full bg-marque text-lg text-sur-marque">{i + 1}</span>
                  {services.find((x) => x.id === id)?.nom}
                </li>
              ))}
            </ol>
          </section>
        )}

        {d.pieces.length > 0 && (
          <section className="mt-9">
            <h2 className="text-2xl">À apporter</h2>
            <ul className="carte mt-4 divide-y divide-trait">
              {d.pieces.map((x) => (
                <li key={x}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:text-gris">
                    <input type="checkbox" className="size-6 shrink-0 accent-(--marque)" />{x}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Formulaire action={prendre} className="mt-9">
          <input type="hidden" name="demarche" value={d.id} />
          {s.reglages.priorites.length > 0 && (
            <fieldset>
              <legend className="font-titre text-2xl font-bold">Êtes-vous prioritaire ?</legend>
              <p className="mt-1 text-gris">Vous passerez plus tôt. L’agent pourra demander un justificatif.</p>
              <div className="carte mt-4 divide-y divide-trait">
                {[{ cle: "", libelle: "Non" }, ...s.reglages.priorites].map((x) => (
                  <label key={x.cle} className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:font-bold">
                    <input type="radio" name="priorite" value={x.cle} defaultChecked={!x.cle} className="size-6 shrink-0 accent-(--marque)" />{x.libelle}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="mt-8">
            <Envoyer className="btn btn-grand" disabled={!possible}>{possible ? "Prendre mon ticket" : e.texte}</Envoyer>
          </div>
        </Formulaire>
      </main>
      <PiedPublic />
    </Habillage>
  );
}
