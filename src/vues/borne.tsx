import { Borne, type VueLangue } from "@/composants/borne.tsx";
import { Habillage } from "@/composants/base.tsx";
import { Icone } from "@/composants/icone.tsx";
import { disponibilite, type Demarche, type EtatFile, type Site } from "@/lib/file.ts";
import { reservable } from "@/lib/rendezvous.ts";
import type { Voix } from "@/lib/voix.ts";

export type LangueBorne = { id: number | null; nom: string; code: string; v: Voix };

export function VueBorne({ s, demarches, etat, langues }: { s: Site; demarches: Demarche[]; etat: EtatFile; langues: LangueBorne[] }) {
  const { o } = s;
  const general = disponibilite(s);
  const imprimer = o["module.impression"];
  const dire = ({ id, nom, code, v }: LangueBorne): VueLangue => ({
    id, nom, code, ferme: general.possible ? null : v.horaire(general.etat), message: v.t("accueil.important"),
    demarches: demarches.filter((d) => d.borne).map((d) => {
      const dispo = disponibilite(s, d);
      return {
        id: d.id, nom: v.d(d.nom), description: v.d(d.description), prix: d.prix && v.t("demarche.prix", { prix: v.d(d.prix) }), ferme: dispo.possible ? null : v.horaire(dispo.etat),
        attente: o["borne.attente"] ? v.attente(etat.parService.get(d.etapes[0]!) ?? null) : null, icone: d.icone ? <Icone nom={d.icone} className="size-16 shrink-0" /> : null,
      };
    }),
    priorites: o["borne.priorites"] && o.priorites.length ? [{ cle: "", libelle: v.t("demarche.non") }, ...o.priorites.map((p) => ({ cle: p.cle, libelle: v.d(p.libelle) }))] : [],
    textes: {
      question: v.t("accueil.question"), vide: v.t("accueil.vide"), priorite: v.t("demarche.priorite"), ecouter: v.t("borne.ecouter"), touchez: v.t("borne.touchez"),
      numero: v.t("borne.numero"), prenez: v.t(imprimer ? "borne.prenez" : "borne.retenez"), dit: v.t("borne.dit"), merci: v.t("borne.merci"), retour: v.t("borne.retour"),
      instant: v.t("borne.instant"), erreur: v.t("borne.erreur"), recommencer: v.t("borne.recommencer"), fermee: v.t("borne.fermee"),
      rdv: v.t("borne.rdv"), saisir: v.t("rdv.saisir"), valider: v.t("borne.valider"), effacer: v.t("borne.effacer"),
    },
  });
  return (
    <Habillage o={o} className="flex h-dvh flex-col overflow-hidden bg-fond select-none">
      <header className="flex shrink-0 items-center gap-5 bg-marque px-8 py-5 text-sur-marque">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.logo && <img src={s.logo} alt="" className="size-20 rounded-lg bg-white object-contain p-1" />}
        <p className="font-titre text-3xl font-bold sm:text-4xl">{s.org_nom}<span className="block text-xl font-normal">{s.nom}</span></p>
      </header>
      <div className="pagne shrink-0" />
      <Borne langues={langues.map(dire)} regles={{ voix: o["borne.voix"], vitesse: Number(o["borne.vitesse"]), apresTicket: o["borne.apresTicket"], inactif: o["borne.inactif"], imprimer, rdv: demarches.some((d) => reservable(s, d)) }} />
    </Habillage>
  );
}
