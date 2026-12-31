import type { Metadata } from "next";
import Link from "next/link";
import { agir } from "@/app/actions-equipe.ts";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Habillage } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { BoutonAbsent, Chrono } from "@/composants/temps.tsx";
import { RendezVousDuJour } from "@/composants/rendezvous-agent.tsx";
import { TicketAccueil } from "@/composants/ticket-accueil.tsx";
import { sql } from "@/lib/db.ts";
import { direCode } from "@/lib/domaine/creneaux.ts";
import { direHeure, heureLocale } from "@/lib/domaine/horaires.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import { demarchesOuvertes, guichetsLibres, posteDe, prochains, siteParId, ticketDe } from "@/lib/file.ts";
import { rdvDuJour } from "@/lib/rendezvous.ts";
import { exiger } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Guichet" };

const secondesDepuis = (d: Date | null) => (d ? Math.max(0, Math.floor((new Date().getTime() - d.getTime()) / 1000)) : 0);

export default async function Guichet() {
  const u = await exiger("agent");
  const s = (await siteParId(u.site_id!))!;
  const poste = await posteDe(u.id); // signale aussi que le guichet est vivant
  const v = { usager: s.o["mot.usager"], usagers: s.o["mot.usagers"], guichet: s.o["mot.guichet"] };

  return (
    <Habillage o={s.o}>
      <Direct site={s.id} />
      <BarreEquipe nom={u.nom} accueil="/agent">
        <span className="text-gris">{s.org_nom}, {s.nom}</span>
      </BarreEquipe>
      <main className="mx-auto max-w-6xl px-5 py-8">
        {poste ? <Console agent={u.id} poste={poste} site={s} /> : (
          <>
            <h1 className="text-4xl">Où êtes-vous installé aujourd’hui ?</h1>
            <p className="mt-2 text-gris">Le nom choisi s’affichera sur l’écran et sur le téléphone des {v.usagers}.</p>
            <Formulaire action={agir} className="mt-7">
              <input type="hidden" name="geste" value="installer" />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(await guichetsLibres(s.id)).map((g) => (
                  <Envoyer key={g.id} name="guichet" value={String(g.id)} disabled={!!g.occupe_par} className="btn btn-clair min-h-20 flex-col gap-0 text-xl">
                    {g.nom}{g.occupe_par && <span className="text-base font-normal">Occupé par {g.occupe_par}</span>}
                  </Envoyer>
                ))}
              </div>
            </Formulaire>
          </>
        )}
      </main>
    </Habillage>
  );
}

async function Console({ agent, poste, site }: {
  agent: number; poste: { guichet: string; en_pause: boolean }; site: NonNullable<Awaited<ReturnType<typeof siteParId>>>;
}) {
  const [t, file, services, demarches, rdvs] = await Promise.all([
    ticketDe(agent), prochains(agent),
    sql<{ id: number; nom: string; a_moi: boolean }[]>`
      select s.id, s.nom, exists(select 1 from agent_services a where a.service_id = s.id and a.utilisateur_id = ${agent}) as a_moi
      from services s where s.site_id = ${site.id} and s.actif order by s.lettre`,
    demarchesOuvertes(site.id), site.o["module.rendezvous"] ? rdvDuJour(site) : null,
  ]);
  const miens = services.filter((x) => x.a_moi);
  const { o } = site;
  const usager = o["mot.usager"], fin = o["agent.enchainer"];
  const suite = t && t.etapes.length > t.etape + 1 ? t.noms_etapes[t.etape + 1] : null;

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[1.7fr_1fr]">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl">{poste.guichet}</h1>
          <Formulaire action={agir} className="flex flex-wrap gap-2">
            {!t && (poste.en_pause || o["agent.pause"]) && (poste.en_pause
              ? <Envoyer className="btn min-h-11 py-1" name="geste" value="reprise">Reprendre</Envoyer>
              : <Envoyer className="btn btn-clair min-h-11 py-1" name="geste" value="pause">Faire une pause</Envoyer>)}
            {!t && <Envoyer className="btn btn-clair min-h-11 py-1" name="geste" value="quitter">Changer de guichet</Envoyer>}
          </Formulaire>
        </div>

        <div className={`carte mt-5 px-6 py-8 sm:px-10 ${t?.statut === "appele" ? "border-l-[14px] border-l-appel" : ""}`}>
          {t ? (
            <>
              <p className="text-xl font-bold">{t.statut === "appele" ? "Appelé, en attente de la personne" : "Reçu à votre guichet"}</p>
              <p className="numero mt-4 text-8xl sm:text-9xl">{t.numero}</p>
              <p className="mt-4 text-2xl font-bold">{t.demarche}</p>
              <p className="text-gris">
                {t.service}{t.etapes.length > 1 && `, étape ${t.etape + 1} sur ${t.etapes.length}`} · depuis{" "}
                <Chrono key={t.statut} depuis={secondesDepuis(t.statut === "appele" ? t.appele_a : t.debut_a)} />
              </p>
              {t.rdv_a && <p className="mt-4 rounded-lg bg-fond px-4 py-3 font-bold">Rendez-vous de {direHeure(heureLocale(t.rdv_a))}</p>}
              {t.priorite && <p className="mt-4 rounded-lg bg-fond px-4 py-3 font-bold">Prioritaire : {t.priorite}. À vérifier avec la personne.</p>}
              {!!t.infos?.length && <dl className="mt-4 rounded-lg bg-fond px-4 py-3">{t.infos.map((x) => <div key={x.libelle}><dt className="inline text-gris">{x.libelle} : </dt><dd className="inline font-bold">{x.valeur}</dd></div>)}</dl>}
              {t.statut === "en_cours" && t.pieces.length > 0 && (
                <div className="mt-5"><p className="font-bold">Pièces à vérifier</p>
                  <ul className="mt-1 list-disc pl-6">{t.pieces.map((x) => <li key={x}>{x}</li>)}</ul></div>
              )}
              <Formulaire action={agir} className="mt-8">
                {t.statut === "appele" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Envoyer className="btn btn-grand sm:col-span-2" name="geste" value="commencer">La personne est là</Envoyer>
                    {o["agent.rappel"] && <Envoyer className="btn btn-clair" name="geste" value="rappeler">Rappeler</Envoyer>}
                    <BoutonAbsent key={t.id} depuis={secondesDepuis(t.appele_a)} delai={o["absence.delai"]} />
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {fin !== "manuel" && <Envoyer className="btn btn-grand" name="geste" value="enchainer">{suite ? `Envoyer vers ${suite}, et appeler le suivant` : "Terminer et appeler le suivant"}</Envoyer>}
                    {fin !== "auto" && <Envoyer className={`btn ${fin === "manuel" ? "btn-grand" : "btn-clair"}`} name="geste" value="terminer">{suite ? `Envoyer vers ${suite}${fin === "manuel" ? "" : " seulement"}` : fin === "manuel" ? "Terminer" : "Terminer seulement"}</Envoyer>}
                    {fin === "auto" && o["agent.pause"] && <Envoyer className="btn btn-clair" name="geste" value="terminerpause">Terminer, puis faire une pause</Envoyer>}
                  </div>
                )}
              </Formulaire>
              {services.length > 1 && o["agent.transfert"] && (
                <Formulaire action={agir} className="mt-7 border-t border-trait pt-5">
                  <label className="font-bold" htmlFor="vers">Mauvais service ? Transférer vers</label>
                  <div className="mt-2 flex gap-3">
                    <select id="vers" name="service" className="champ">{services.filter((x) => x.id !== t.service_id).map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
                    <Envoyer className="btn btn-clair" name="geste" value="transferer">Transférer</Envoyer>
                  </div>
                </Formulaire>
              )}
            </>
          ) : (
            <>
              <p className="text-3xl font-bold">{poste.en_pause ? "Vous êtes en pause" : file.length ? `${pluriel(file.length, "personne")} en attente` : "Personne n’attend"}</p>
              <p className="mt-2 text-gris">{poste.en_pause ? "Votre guichet n’est plus compté dans les temps d’attente." : miens.length ? `Vos services : ${miens.map((x) => x.nom).join(", ")}.` : "Aucun service ne vous est attribué. Demandez à votre responsable."}</p>
              <Formulaire action={agir} className="mt-8">
                <Envoyer className="btn btn-grand min-h-24 text-2xl" name="geste" value="suivant" disabled={!file.length}>Appeler le {usager === "usager" ? "" : `${usager} `}suivant</Envoyer>
              </Formulaire>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-2xl">Dans votre file <span className="text-gris">({file.length})</span></h2>
        <ol className="carte mt-5 divide-y divide-trait">
          {file.slice(0, o["agent.file"]).map((x) => (
            <li key={x.id} className="flex items-center gap-4 px-5 py-3">
              <span className="numero w-20 shrink-0 text-2xl">{x.numero}</span>
              <span className="min-w-0 flex-1 text-base leading-snug"><span className="block truncate">{x.demarche}</span>
                <span className="text-gris">{x.service}{x.rdv_a && <strong className="text-encre">, rendez-vous de {direHeure(heureLocale(x.rdv_a))}</strong>}{x.priorite && <strong className="text-encre">, prioritaire</strong>}</span></span>
              <span className="shrink-0 text-base text-gris">{x.depuis} min</span>
            </li>
          ))}
          {!file.length && <li className="px-5 py-6 text-gris">Les nouveaux tickets apparaîtront ici.</li>}
        </ol>
        {o["agent.ticket"] && <TicketAccueil demarches={demarches.map(({ id, nom }) => ({ id, nom }))} priorites={o.priorites} imprimer={o["module.impression"]} />}
        {rdvs && <RendezVousDuJour lignes={rdvs.map((x) => ({ ...x, heure: direHeure(x.heure), code: direCode(x.code) }))} imprimer={o["module.impression"]} reserver={o["agent.rdv"]} />}
        <Link href={`/ecran/${site.org_slug}/${site.slug}`} target="_blank" className="mt-4 inline-flex min-h-11 items-center text-base underline underline-offset-4">Ouvrir l’écran de la salle d’attente</Link>
      </section>
    </div>
  );
}
