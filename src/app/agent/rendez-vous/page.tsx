import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reserverPourQuelquun } from "@/app/actions-rdv.ts";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Habillage } from "@/composants/base.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { ImpressionCachee } from "@/composants/impression.tsx";
import { direCode } from "@/lib/domaine/creneaux.ts";
import { demarchesOuvertes, siteParId } from "@/lib/file.ts";
import { voixDe } from "@/lib/langues.ts";
import { joursLibres, lireRdv, reservable } from "@/lib/rendezvous.ts";
import { exiger } from "@/lib/session.ts";
import { Choix } from "@/vues/creneaux.tsx";

export const metadata: Metadata = { title: "Prendre un rendez-vous" };

/** Pour une personne sans téléphone : l'agent choisit avec elle, puis lui remet son code. */
export default async function RendezVousAgent({ searchParams }: { searchParams: Promise<{ demarche?: string; pris?: string }> }) {
  const u = await exiger("agent");
  const s = (await siteParId(u.site_id!))!;
  if (!s.o["module.rendezvous"] || !s.o["agent.rdv"]) notFound();
  const { demarche, pris } = await searchParams;
  const v = await voixDe(s), demarches = (await demarchesOuvertes(s.id)).filter((d) => reservable(s, d));
  const d = demarches.find((x) => String(x.id) === demarche), trouve = pris ? await lireRdv(pris) : undefined;
  const r = trouve?.site_id === s.id && trouve.statut === "pris" ? trouve : undefined;
  const papier = s.o["module.impression"];
  return (
    <Habillage o={s.o}>
      <BarreEquipe nom={u.nom} accueil="/agent"><span className="text-gris">{s.org_nom}, {s.nom}</span></BarreEquipe>
      <main className="mx-auto max-w-3xl px-5 py-8">
        <Link href={d ? "/agent/rendez-vous" : "/agent"} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← {d ? "Autres démarches" : "Mon guichet"}</Link>
        {r ? (
          <>
            <h1 className="mt-2 text-4xl">Rendez-vous pris</h1>
            <div className="carte mt-6 px-6 py-8 text-center">
              <p className="text-xl font-bold">{r.demarche}</p>
              <p className="mt-2 text-2xl"><span className="inline-block first-letter:uppercase">{v.jour(r.jour)}</span> à {v.heure(r.heure)}</p>
              <p className="mt-6 text-gris">Code à remettre à la personne</p>
              <p className="numero mt-2 text-7xl">{direCode(r.code)}</p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {papier && <a href={`/rendez-vous/${r.jeton}/imprimer?auto=1`} target="_blank" className="btn btn-clair">Imprimer à nouveau</a>}
              <Link href="/agent" className="btn">Revenir à mon guichet</Link>
            </div>
            {papier && <ImpressionCachee jeton={r.jeton} espace="rendez-vous" />}
          </>
        ) : !d ? (
          <>
            <h1 className="mt-2 text-4xl">Pour quelle démarche ?</h1>
            <ul className="carte mt-6 divide-y divide-trait">
              {demarches.map((x) => <li key={x.id}><Link href={`/agent/rendez-vous?demarche=${x.id}`} className="flex min-h-16 items-center px-5 py-3 text-xl font-bold hover:bg-fond">{x.nom}</Link></li>)}
              {!demarches.length && <li className="px-5 py-6 text-gris">Aucune démarche n’est proposée sur rendez-vous.</li>}
            </ul>
          </>
        ) : (
          <>
            <h1 className="mt-2 mb-8 text-4xl">{d.nom}</h1>
            <Formulaire action={reserverPourQuelquun}>
              <input type="hidden" name="demarche" value={d.id} />
              <Choix v={v} jours={await joursLibres(s, d, { agent: true })} />
              {s.o.priorites.length > 0 && (
                <label className="mt-8 block font-bold">Priorité
                  <select name="priorite" className="champ mt-1.5 font-normal"><option value="">Aucune</option>{s.o.priorites.map((p) => <option key={p.cle} value={p.cle}>{p.libelle}</option>)}</select>
                </label>
              )}
              <div className="mt-8"><Envoyer className="btn btn-grand">{papier ? "Prendre et imprimer le code" : "Prendre ce rendez-vous"}</Envoyer></div>
            </Formulaire>
          </>
        )}
      </main>
    </Habillage>
  );
}
