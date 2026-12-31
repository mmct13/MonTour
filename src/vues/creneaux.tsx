import Link from "next/link";
import { choisirCreneau } from "@/app/actions-rdv.ts";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ChoixCreneau } from "@/composants/choix-creneau.tsx";
import { ChoixLangue } from "@/composants/choix-langue.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import type { Demarche, Site } from "@/lib/file.ts";
import type { Jour } from "@/lib/rendezvous.ts";
import type { Voix } from "@/lib/voix.ts";
import type { Langues } from "./accueil.tsx";
import { ChoixPriorite, Pieces } from "./demarche.tsx";

/** « Venir maintenant » ou « Prendre rendez-vous ». */
export function Quand({ v, lieu, rdv }: { v: Voix; lieu: string; rdv: boolean }) {
  return (
    <nav className="mb-8 grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1.5 ring-1 ring-trait">
      {([[lieu, "rdv.maintenant", !rdv], [`${lieu}/rendez-vous`, "rdv.prendre", rdv]] as const).map(([href, cle, ici]) => (
        <Link key={cle} href={href} replace aria-current={ici ? "page" : undefined}
          className={`grid min-h-14 place-items-center rounded-lg px-3 py-2 text-center text-xl leading-tight font-bold ${ici ? "bg-marque text-sur-marque" : "hover:bg-fond"}`}>{v.t(cle)}</Link>
      ))}
    </nav>
  );
}

/** Le choix du créneau, avec ses textes dans la langue du visiteur. */
export const Choix = ({ v, jours }: { v: Voix; jours: Jour[] }) => (
  <ChoixCreneau textes={{ jour: v.t("rdv.choisirJour"), heure: v.t("rdv.choisirHeure"), plus: v.t("rdv.plusdejours"), aucun: v.t("rdv.aucun") }}
    jours={jours.map((j) => {
      const [semaine, date] = v.jourEnDeux(j.jour);
      return { jour: j.jour, semaine, date, heures: j.creneaux.filter((c) => c.libre).map((c) => ({ heure: c.heure, texte: v.heure(c.heure) })) };
    })} />
);

/** `de` : rendez-vous à déplacer, sinon c'est une nouvelle réservation. */
export function VueCreneaux({ s, v, d, jours, de, langues, langue }: Langues & { s: Site; v: Voix; d: Demarche; jours: Jour[]; de?: string }) {
  const lieu = `/lieu/${s.org_slug}/${s.slug}/${d.id}`;
  return (
    <Habillage o={s.o} langue={langue?.code}>
      <EnTeteLieu organisation={v.d(d.nom)} site={`${s.org_nom}, ${s.nom}`} logo={null} retour={de ? `/rendez-vous/${de}` : `/lieu/${s.org_slug}/${s.slug}`} retourTexte={v.t(de ? "rdv.titre" : "demarche.autres")}
        langues={<ChoixLangue langues={langues} active={langue?.id ?? null} />} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        {!de && <Quand v={v} lieu={lieu} rdv />}
        <Formulaire action={choisirCreneau}>
          <input type="hidden" name="demarche" value={d.id} />{de && <input type="hidden" name="de" value={de} />}
          <Choix v={v} jours={jours} />
          {jours.length > 0 && (
            <>
              {!de && <><Pieces v={v} pieces={d.pieces} /><div className="mt-9"><ChoixPriorite v={v} o={s.o} /></div></>}
              <div className="mt-8"><Envoyer className="btn btn-grand">{v.t("rdv.confirmer")}</Envoyer></div>
            </>
          )}
        </Formulaire>
      </main>
      <PiedPublic v={v} />
    </Habillage>
  );
}
