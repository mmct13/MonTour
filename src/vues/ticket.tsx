import Link from "next/link";
import type { ReactNode } from "react";
import { abonnerTicket, annuler, reprendre } from "@/app/actions-usager.ts";
import { Avis } from "@/composants/avis.tsx";
import { Habillage, PiedPublic } from "@/composants/base.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { Prevenir } from "@/composants/prevenir.tsx";
import { heureLocale } from "@/lib/domaine/horaires.ts";
import { avisOuvert, type TicketPublic } from "@/lib/file.ts";
import type { Voix } from "@/lib/voix.ts";

export function VueAppel({ t, v, langue }: { t: TicketPublic; v: Voix; langue?: string }) {
  return (
    <Habillage o={t.site.o} langue={langue}>
      <main className="clignote grid min-h-dvh place-items-center bg-appel px-5 py-10 text-center text-sur-appel">
        <div>
          <h1 className="text-5xl sm:text-7xl">{v.t("ticket.appel")}</h1>
          <p className="numero mt-8 text-[clamp(5rem,28vw,13rem)]">{t.numero}</p>
          <p className="mt-8 text-2xl">{v.t("ticket.allez")}</p>
          <p className="mt-2 rounded-xl bg-encre px-8 py-5 font-titre text-4xl font-bold text-white sm:text-6xl">{v.d(t.guichet ?? "")}</p>
        </div>
      </main>
    </Habillage>
  );
}

/** `avant` : personnes devant. `minutes` : attente estimée. `cle` : clé publique des notifications, ou null pour ne pas les proposer. */
export function VueTicket({ t, v, avant, minutes, cle, langue }: { t: TicketPublic; v: Voix; avant: number; minutes: number | null; cle: string | null; langue?: string }) {
  const s = t.site;
  const vivant = t.du_jour && ["attente", "appele", "en_cours"].includes(t.statut);
  const attend = t.statut === "attente" && t.du_jour;

  let message: ReactNode;
  if (!t.du_jour) message = <Etat titre={v.t("ticket.perime")} />;
  else if (t.statut === "attente") {
    message = (
      <Etat titre={avant <= 0 ? v.t("ticket.prochain") : v.avant(avant)}>
        <span className="text-2xl font-bold text-marque-texte">{v.attente(minutes)}</span>
        <span className="mt-2 block">{v.t(avant <= Math.max(1, s.o["notif.approche"]) ? "ticket.proche" : "ticket.loin")}</span>
      </Etat>
    );
  } else if (t.statut === "en_cours") message = <Etat titre={v.t("ticket.recu")}>{v.d(t.guichet ?? "")}</Etat>;
  else if (t.statut === "termine") message = <Etat titre={v.t("ticket.fini")}>{v.t("ticket.merci")}</Etat>;
  else if (t.statut === "annule") message = <Etat titre={v.t("ticket.annule")}>{v.t("ticket.liberee")}</Etat>;
  else message = <Etat titre={v.t("ticket.absent")}>{v.t(t.retour_possible ? "ticket.reprendre" : "ticket.liberee")}</Etat>;

  return (
    <Habillage o={s.o} langue={langue}>
      <div className="bg-marque text-sur-marque">
        <p className="mx-auto max-w-lg px-5 pt-6 pb-24 text-center text-lg"><strong className="block text-2xl">{s.org_nom}</strong>{s.nom}</p>
      </div>
      <main className="mx-auto -mt-18 max-w-lg px-4">
        <div className="ticket-papier px-6 py-10 text-center">
          <p className="text-xl font-bold">{v.d(t.demarche)}</p>
          <p className={`numero mt-4 text-[clamp(4.5rem,25vw,9rem)] ${vivant ? "text-marque-texte" : "text-gris"}`}>{t.numero}</p>
          {t.rdv_a && <p className="mt-3 text-xl font-bold">{v.t("rdv.mention", { heure: v.heure(heureLocale(t.rdv_a)) })}</p>}
          <p className="mt-3 text-gris">{v.t("ticket.pris", { heure: heureLocale(t.cree_a) })}{t.priorite && <span className="block">{v.t("ticket.prioritaire", { priorite: v.d(t.priorite) })}</span>}</p>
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
                    {v.d(nom)}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        {attend && cle && (
          <div className="mt-5"><Prevenir jeton={t.jeton} cle={cle} abonner={abonnerTicket} textes={{
            bouton: v.t("notif.bouton"), sous: v.t("notif.sousBouton"), actif: v.t("notif.actif"), refus: v.t("notif.refus"), erreur: v.t("notif.erreur"), iphone: v.t("notif.iphone"),
          }} /></div>
        )}
        {vivant && t.pieces.length > 0 && (
          <section className="carte mt-5 px-6 py-5">
            <h2 className="text-xl">{v.t("ticket.pieces")}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6">{t.pieces.map((x) => <li key={x}>{v.d(x)}</li>)}</ul>
          </section>
        )}
        {t.statut === "termine" && t.du_jour && avisOuvert(s) && <Avis t={t} v={v} />}
        <div className="mt-5 space-y-3">
          {t.retour_possible && (
            <Formulaire action={reprendre}><input type="hidden" name="jeton" value={t.jeton} /><Envoyer className="btn btn-grand">{v.t("ticket.jesuisla")}</Envoyer></Formulaire>
          )}
          {attend && (
            <Formulaire action={annuler}><input type="hidden" name="jeton" value={t.jeton} />
              <Envoyer className="btn btn-clair w-full" confirmer={v.t("ticket.confirmer")}>{v.t("ticket.annuler")}</Envoyer>
            </Formulaire>
          )}
          {!vivant && <Link href={`/lieu/${s.org_slug}/${s.slug}`} className="btn btn-clair w-full">{v.t("ticket.nouveau")}</Link>}
        </div>
      </main>
      <PiedPublic v={v} prive={!t.infos?.length} />
    </Habillage>
  );
}

function Etat({ titre, children }: { titre: string; children?: ReactNode }) {
  return (<><h1 className="text-3xl sm:text-4xl">{titre}</h1>{children && <p className="mt-3 text-xl">{children}</p>}</>);
}
