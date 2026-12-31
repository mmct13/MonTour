import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { annuler, reprendre } from "@/app/actions-usager.ts";
import { Avis } from "@/composants/avis.tsx";
import { AlerteAppel } from "@/composants/alerte-appel.tsx";
import { Habillage, PiedPublic } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { Prevenir } from "@/composants/prevenir.tsx";
import { direAttente } from "@/lib/domaine/estimation.ts";
import { heureLocale } from "@/lib/domaine/horaires.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import { etatFile, lireTicket, siteParId } from "@/lib/file.ts";
import { orgImposee } from "@/lib/hote.ts";
import { clesNotification } from "@/lib/notifications.ts";

export async function generateMetadata({ params }: { params: Promise<{ jeton: string }> }): Promise<Metadata> {
  return { title: "Mon ticket", robots: { index: false }, manifest: `/ticket/${encodeURIComponent((await params).jeton)}/manifeste` };
}

export default async function PageTicket({ params }: { params: Promise<{ jeton: string }> }) {
  const t = await lireTicket((await params).jeton);
  const s = t && (await siteParId(t.site_id));
  if (!t || !s || ((await orgImposee()) ?? s.org_slug) !== s.org_slug) notFound();
  const vivant = t.du_jour && ["attente", "appele", "en_cours"].includes(t.statut);
  const etat = t.statut === "attente" && t.du_jour ? await etatFile(s.id) : null;
  const avant = etat ? etat.ordre.filter((x) => x.service_id === t.service_id).findIndex((x) => x.id === t.id) : -1;
  const lieu = `/lieu/${s.org_slug}/${s.slug}`;

  if (t.statut === "appele" && t.du_jour) {
    return (
      <main className="clignote grid min-h-dvh place-items-center bg-appel px-5 py-10 text-center text-encre">
        <Direct site={s.id} />
        <AlerteAppel cle={String(t.annonce_a?.getTime())} guichet={t.guichet!} />
        <div>
          <h1 className="text-5xl sm:text-7xl">C’est votre tour</h1>
          <p className="numero mt-8 text-[clamp(6rem,30vw,13rem)]">{t.numero}</p>
          <p className="mt-8 text-2xl">Allez maintenant à</p>
          <p className="mt-2 rounded-xl bg-encre px-8 py-5 font-titre text-4xl font-bold text-white sm:text-6xl">{t.guichet}</p>
        </div>
      </main>
    );
  }

  let message: ReactNode;
  if (!t.du_jour) message = <Etat titre="Ce ticket n’est plus valable">Il datait d’un autre jour.</Etat>;
  else if (t.statut === "attente") {
    message = (
      <Etat titre={avant <= 0 ? "Vous êtes le prochain" : `${pluriel(avant, "personne")} avant vous`}>
        <span className="text-2xl font-bold text-marque">{direAttente(etat?.parTicket.get(t.id) ?? null)}</span>
        <span className="mt-2 block">{avant <= 2 ? "Restez à proximité, votre tour approche." : "Vous pouvez vous éloigner. Gardez cette page ouverte."}</span>
      </Etat>
    );
  } else if (t.statut === "en_cours") message = <Etat titre={`On s’occupe de vous`}>{t.guichet}</Etat>;
  else if (t.statut === "termine") message = <Etat titre="C’est terminé">Merci de votre visite.</Etat>;
  else if (t.statut === "annule") message = <Etat titre="Ticket annulé">Votre place a été libérée.</Etat>;
  else message = (
    <Etat titre="Vous étiez absent à l’appel">
      {t.retour_possible ? "Vous pouvez encore reprendre votre place, une seule fois." : "Votre place a été libérée."}
    </Etat>
  );

  return (
    <Habillage couleur={s.reglages.apparence.couleur}>
      {t.du_jour && <Direct site={s.id} />}
      <div className="bg-marque text-sur-marque">
        <p className="mx-auto max-w-lg px-5 pt-6 pb-24 text-center text-lg"><strong className="block text-2xl">{s.org_nom}</strong>{s.nom}</p>
      </div>
      <main className="mx-auto -mt-18 max-w-lg px-4">
        <div className="ticket-papier px-6 py-10 text-center">
          <p className="text-xl font-bold">{t.demarche}</p>
          <p className={`numero mt-4 text-[clamp(5.5rem,27vw,9rem)] ${vivant ? "text-marque" : "text-gris"}`}>{t.numero}</p>
          <p className="mt-3 text-gris">Pris à {heureLocale(t.cree_a)}{t.priorite && `, prioritaire : ${t.priorite.toLowerCase()}`}</p>
          <div className="my-7 border-t-2 border-dashed border-trait" />
          <div aria-live="polite">{message}</div>
          {t.etapes.length > 1 && (
            <ol className="mt-8 space-y-2 text-left">
              {t.noms_etapes.map((nom, i) => {
                const faite = i < t.etape || t.statut === "termine";
                const ici = i === t.etape && vivant;
                return (
                  <li key={i} aria-current={ici ? "step" : undefined}
                    className={`flex items-center gap-4 rounded-lg px-4 py-2.5 text-xl ${ici ? "bg-fond font-bold" : "text-gris"}`}>
                    <span className={`numero grid size-9 shrink-0 place-items-center rounded-full text-base ${faite || ici ? "bg-marque text-sur-marque" : "border-2 border-trait"}`}>{faite ? "✓" : i + 1}</span>
                    {nom}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        {t.statut === "attente" && t.du_jour && <div className="mt-5"><Prevenir jeton={t.jeton} cle={(await clesNotification()).publicKey} /></div>}
        {vivant && t.pieces.length > 0 && (
          <section className="carte mt-5 px-6 py-5">
            <h2 className="text-xl">À avoir avec vous</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6">{t.pieces.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        )}
        {t.statut === "termine" && t.du_jour && s.reglages.fonctionnement.avis !== false && <Avis jeton={t.jeton} note={t.avis} />}
        <div className="mt-5 space-y-3">
          {t.retour_possible && (
            <Formulaire action={reprendre}><input type="hidden" name="jeton" value={t.jeton} /><Envoyer className="btn btn-grand">Je suis là, reprendre ma place</Envoyer></Formulaire>
          )}
          {t.statut === "attente" && t.du_jour && (
            <Formulaire action={annuler}><input type="hidden" name="jeton" value={t.jeton} />
              <Envoyer className="btn btn-clair w-full" confirmer="Annuler votre ticket ? Vous perdrez votre place.">Annuler mon ticket</Envoyer>
            </Formulaire>
          )}
          {!vivant && <Link href={lieu} className="btn btn-clair w-full">Prendre un nouveau ticket</Link>}
        </div>
      </main>
      <PiedPublic />
    </Habillage>
  );
}

function Etat({ titre, children }: { titre: string; children: ReactNode }) {
  return (<><h1 className="text-3xl sm:text-4xl">{titre}</h1><p className="mt-3 text-xl">{children}</p></>);
}
