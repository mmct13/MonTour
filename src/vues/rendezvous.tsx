import Link from "next/link";
import type { ReactNode } from "react";
import { abonnerRendezVous, annulerRendezVous, confirmerArrivee, retrouverRendezVous } from "@/app/actions-rdv.ts";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ChoixLangue } from "@/composants/choix-langue.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { Prevenir } from "@/composants/prevenir.tsx";
import { direCode } from "@/lib/domaine/creneaux.ts";
import type { Site } from "@/lib/file.ts";
import { ouvreA, type Rdv } from "@/lib/rendezvous.ts";
import type { Voix } from "@/lib/voix.ts";
import type { Langues } from "./accueil.tsx";
import { ChampsDemandes } from "./demarche.tsx";

const Majuscule = ({ children }: { children: ReactNode }) => <span className="inline-block first-letter:uppercase">{children}</span>;

/** `qr` : dessin SVG. `cle` : clé publique des notifications, ou null pour ne pas proposer le rappel. */
export function VueRdv({ r, v, qr, cle, langue }: { r: Rdv; v: Voix; qr: string; cle: string | null; langue?: string }) {
  const s = r.site, vif = r.statut === "pris" && r.etat !== "passe", surPlace = r.etat === "heure" || r.etat === "tard";
  const deplacer = `/lieu/${s.org_slug}/${s.slug}/${r.demarche_id}/rendez-vous?de=${r.jeton}`;
  return (
    <Habillage o={s.o} langue={langue}>
      <div className="bg-marque text-sur-marque">
        <p className="mx-auto max-w-lg px-5 pt-6 pb-24 text-center text-lg"><strong className="block text-2xl">{s.org_nom}</strong>{s.nom}{s.adresse && <span className="block">{s.adresse}</span>}</p>
      </div>
      <main className="mx-auto -mt-18 max-w-lg px-4">
        <div className="ticket-papier px-6 py-10 text-center">
          <p className="text-xl font-bold">{v.d(r.demarche)}</p>
          <p className="mt-5 text-gris">{v.t(vif ? "rdv.titre" : r.statut === "annule" ? "rdv.annule" : "rdv.passe")}</p>
          <h1 className={`text-3xl sm:text-4xl ${vif ? "" : "text-gris line-through"}`}><Majuscule>{v.jour(r.jour)}</Majuscule><span className={`numero mt-2 block text-6xl ${vif ? "text-marque-texte" : ""}`}>{v.heure(r.heure)}</span></h1>
          {vif && (
            <>
              <div className="my-7 border-t-2 border-dashed border-trait" />
              <p className="text-gris">{v.t("rdv.code")}</p>
              <p className="numero mt-2 text-6xl whitespace-nowrap">{direCode(r.code)}</p>
              <div className="mx-auto mt-6 size-40 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="mt-4">{v.t("rdv.garder")}</p>
            </>
          )}
        </div>
        {vif && r.ferme ? <p className="mt-5 rounded-lg border-l-8 border-alerte bg-white px-5 py-4 text-xl font-bold">{v.t("rdv.ferme")}</p> : vif && (
          surPlace ? (
            <Formulaire action={confirmerArrivee} className="mt-5">
              <input type="hidden" name="jeton" value={r.jeton} />
              {r.champs.length > 0 && <div className="carte mb-4 px-5 py-5"><ChampsDemandes v={v} champs={r.champs} /></div>}
              <Envoyer className="btn btn-grand">{v.t("rdv.arrive")}</Envoyer>
              {r.etat === "tard" && <p className="mt-2 text-center">{v.t("rdv.tard")}</p>}
            </Formulaire>
          ) : <p className="carte mt-5 px-5 py-4 text-lg">{r.etat === "tot" ? v.t("rdv.tropTot", { heure: v.heure(ouvreA(r)) }) : v.t("rdv.surplace")}</p>
        )}
        {vif && !r.ferme && !surPlace && cle && (
          <div className="mt-5"><Prevenir jeton={r.jeton} cle={cle} abonner={abonnerRendezVous} textes={{
            bouton: v.t("rdv.prevenir"), sous: v.t("rdv.sousPrevenir"), actif: v.t("rdv.prevenu"), refus: v.t("rdv.rappelRefus"), erreur: v.t("notif.erreur"), iphone: v.t("notif.iphone"),
          }} /></div>
        )}
        {vif && r.pieces.length > 0 && (
          <section className="carte mt-5 px-6 py-5">
            <h2 className="text-xl">{v.t("demarche.pieces")}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6">{r.pieces.map((x) => <li key={x}>{v.d(x)}</li>)}</ul>
          </section>
        )}
        <div className="mt-5 space-y-3">
          {vif && !r.ferme && !surPlace && <a href={`/rendez-vous/${r.jeton}/agenda`} className="btn btn-clair w-full">{v.t("rdv.agenda")}</a>}
          {vif && r.modifiable && (
            <>
              <Link href={deplacer} className={`btn w-full ${r.ferme ? "btn-grand" : "btn-clair"}`}>{v.t("rdv.deplacer")}</Link>
              <Formulaire action={annulerRendezVous}><input type="hidden" name="jeton" value={r.jeton} />
                <Envoyer className="btn btn-clair w-full" confirmer={v.t("rdv.sur")}>{v.t("rdv.annulerBouton")}</Envoyer>
              </Formulaire>
            </>
          )}
          {vif && !r.modifiable && <p className="text-center text-gris">{v.t("rdv.fige")}</p>}
          {!vif && <Link href={`/lieu/${s.org_slug}/${s.slug}`} className="btn btn-clair w-full">{v.t("rdv.nouveau")}</Link>}
        </div>
      </main>
      <PiedPublic v={v} prive={!r.champs.length} />
    </Habillage>
  );
}

/** Retrouver un rendez-vous par son code, ou parmi ceux pris avec ce téléphone. */
export function VueRetrouver({ s, v, siens, langues, langue }: Langues & { s: Site; v: Voix; siens: { jeton: string; jour: string; heure: string; demarche: string }[] }) {
  return (
    <Habillage o={s.o} langue={langue?.code}>
      <EnTeteLieu organisation={v.t("rdv.deja")} site={`${s.org_nom}, ${s.nom}`} logo={null} retour={`/lieu/${s.org_slug}/${s.slug}`} retourTexte={v.t("rdv.nouveau")}
        langues={<ChoixLangue langues={langues} active={langue?.id ?? null} />} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        {siens.length > 0 && (
          <section className="mb-10">
            <h2 className="text-2xl">{v.t("rdv.siens")}</h2>
            <ul className="carte mt-4 divide-y divide-trait">
              {siens.map((r) => (
                <li key={r.jeton}><Link href={`/rendez-vous/${r.jeton}`} className="block px-5 py-4 hover:bg-fond">
                  <strong className="block text-xl"><Majuscule>{v.jour(r.jour)}</Majuscule>, {v.heure(r.heure)}</strong><span className="text-gris">{v.d(r.demarche)}</span>
                </Link></li>
              ))}
            </ul>
          </section>
        )}
        <Formulaire action={retrouverRendezVous} className="max-w-md">
          <input type="hidden" name="org" value={s.org_slug} /><input type="hidden" name="site" value={s.slug} />
          <label className="block font-titre text-2xl font-bold">{v.t("rdv.saisir")}
            <input name="code" required inputMode="numeric" autoComplete="off" maxLength={200} placeholder="123 456" className="champ numero mt-3 min-h-18 text-center text-4xl" />
          </label>
          <div className="mt-5"><Envoyer className="btn btn-grand">{v.t("rdv.ouvrir")}</Envoyer></div>
        </Formulaire>
      </main>
      <PiedPublic v={v} />
    </Habillage>
  );
}
