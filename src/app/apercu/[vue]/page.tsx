import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { resoudre, type Brut } from "@/lib/catalogue.ts";
import { ecrireCible, lireCible, ouvrirCible } from "@/lib/cible.ts";
import { sql } from "@/lib/db.ts";
import { creneauxDuJour, jourPlus } from "@/lib/domaine/creneaux.ts";
import { maintenant } from "@/lib/domaine/horaires.ts";
import { formerNumero } from "@/lib/domaine/texte.ts";
import type { Demarche, EtatFile, Site, Statut, TicketPublic } from "@/lib/file.ts";
import { lirePlateforme } from "@/lib/plateforme.ts";
import { TYPES_LIVRES } from "@/lib/reglages.ts";
import type { Rdv } from "@/lib/rendezvous.ts";
import { exiger } from "@/lib/session.ts";
import { creerVoix } from "@/lib/voix.ts";
import { VueAccueil } from "@/vues/accueil.tsx";
import { VueBorne } from "@/vues/borne.tsx";
import { VueDemarche } from "@/vues/demarche.tsx";
import { VueEcran } from "@/vues/ecran.tsx";
import { VueCreneaux } from "@/vues/creneaux.tsx";
import { VueRdv } from "@/vues/rendezvous.tsx";
import { VuePapier, VuePapierRdv } from "@/vues/papier.tsx";
import { VueAppel, VueTicket } from "@/vues/ticket.tsx";

export const metadata: Metadata = { title: "Aperçu", robots: { index: false } };

const TOUJOURS = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((j) => [j, [["00:00", "23:59"]] as [string, string][]]));

/** Les vraies pages, avec des données d'exemple et les changements pas encore enregistrés. Rien n'y est cliquable. */
export default async function PageApercu({ params, searchParams }: { params: Promise<{ vue: string }>; searchParams: Promise<{ cible?: string }> }) {
  const u = await exiger("super", "admin", "responsable");
  const c = lireCible((await searchParams).cible);
  const ctx = c && (await ouvrirCible(u, c));
  if (!ctx || c.quoi === "plateforme") notFound();
  const [b] = await sql<{ valeurs: Brut }[]>`select valeurs from brouillons where utilisateur_id = ${u.id} and cible = ${ecrireCible(c)}`;
  const o = { ...resoudre(ctx.herite, ctx.couche, b?.valeurs ?? {}), "horaire.feries": [], "horaire.dernier": 0 };
  const v = creerVoix(o, {}, (await lirePlateforme()).nom);
  const vide = !ctx.exemple.modele?.demarches.length;
  const m = vide ? TYPES_LIVRES[0]!.modele : ctx.exemple.modele!;
  const s = {
    id: 0, organisation_id: ctx.organisation ?? 0, slug: "exemple", nom: ctx.exemple.site, adresse: "", horaires: TOUJOURS, rdv_horaires: null, fermetures: [], actif: true,
    reglages: {}, org_reglages: {}, base: {}, org_slug: ctx.exemple.slug, org_nom: ctx.exemple.nom, type_nom: "", logo: ctx.exemple.logo, image_v: ctx.exemple.image_v, demo: false, o,
  } satisfies Site;
  const services = m.services.map((x, i) => ({ id: i + 1, nom: x.nom, lettre: x.lettre }));
  const demarches: Demarche[] = m.demarches.map((d, i) => ({
    id: i + 1, nom: d.nom, description: d.description, pieces: d.pieces, etapes: d.etapes.map((l) => services.find((x) => x.lettre === l)?.id ?? 1),
    limite_jour: null, icone: d.icone ?? "", prix: d.prix ?? "", horaires: null, champs: d.champs ?? [], borne: d.borne ?? true, rdv: d.rdv ?? true,
  }));
  const etat: EtatFile = { parTicket: new Map(), parService: new Map(services.map((x, i) => [x.id, [12, 4, 27, 70][i % 4]!])), enAttente: new Map(services.map((x, i) => [x.id, 5 - (i % 4)])), ordre: [] };
  const d = demarches.toSorted((a, b2) => b2.pieces.length + b2.etapes.length - a.pieces.length - a.etapes.length)[0]!;
  const guichet = m.guichets[0] ?? "Guichet 1";
  const ticket = (statut: Statut): TicketPublic => ({
    id: "0", jeton: "00000000-0000-0000-0000-000000000000", site_id: 0, numero: formerNumero(o, services[0]?.lettre ?? "A", 12), etapes: d.etapes, etape: 0, service_id: d.etapes[0]!,
    statut, priorite: o.priorites.at(-1)?.libelle ?? null, guichet, demarche: d.nom, pieces: d.pieces, service: "", cree_a: new Date(), appele_a: null, annonce_a: null, debut_a: null, fin_a: null,
    noms_etapes: d.etapes.map((e) => services.find((x) => x.id === e)?.nom ?? ""), du_jour: true, retours: 0, absent_depuis: null, avis: null, avis_sur: null, commentaire: null,
    infos: null, langue_id: null, canal: "mobile", rdv_a: null, site: s, retour_possible: false,
  });
  const qr = await QRCode.toString("https://montour.ci", { type: "svg", margin: 0 });
  const langue = { langues: [], langue: null };
  const demain = jourPlus(maintenant().jour, 1);
  const jours = Array.from({ length: Math.min(10, o["rdv.horizon"]) }, (_, i) => ({ jour: jourPlus(demain, i), creneaux: creneauxDuJour(jourPlus(demain, i),
    { site: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((j) => [j, [["08:00", "12:00"]]])), rdv: null, demarche: null, fermetures: [], duree: o["rdv.duree"] }).map((heure) => ({ heure, libre: true })) }));
  const rdv: Rdv = {
    id: "0", jeton: "00000000-0000-0000-0000-000000000000", site_id: 0, demarche_id: d.id, code: "482109", jour: demain, heure: "09:30", prevu_a: new Date(), statut: "pris", tard: false, priorite: null,
    langue_id: null, demarche: d.nom, pieces: d.pieces, etapes: d.etapes, champs: d.champs, horaires: null, ticket: null, site: s, etat: "avenir", ferme: false, modifiable: true,
  };

  const vues: Record<string, () => React.ReactNode> = {
    accueil: () => <VueAccueil s={s} v={v} demarches={demarches} etat={etat} plusieurs {...langue} />,
    demarche: () => <VueDemarche s={s} v={v} d={d} etat={etat} services={services} {...langue} />,
    ticket: () => <VueTicket t={ticket("attente")} v={v} avant={3} minutes={14} cle={null} />,
    appel: () => <VueAppel t={ticket("appele")} v={v} />,
    avis: () => <VueTicket t={{ ...ticket("termine"), ...(o["avis.commentaire"] && { avis: o["avis.choix"].length, avis_sur: o["avis.choix"].length }) }} v={v} avant={0} minutes={null} cle={null} />,
    papier: () => <VuePapier t={ticket("attente")} v={v} avant={3} qr={qr} />,
    creneaux: () => <VueCreneaux s={s} v={v} d={{ ...d, rdv: true }} jours={jours} {...langue} />,
    rendezvous: () => <VueRdv r={rdv} v={v} qr={qr} cle={null} />,
    papierrdv: () => <VuePapierRdv r={rdv} v={v} qr={qr} />,
    borne: () => <VueBorne s={s} demarches={demarches} etat={etat} langues={[{ id: null, nom: "Français", code: "fr", v }]} />,
    ecran: () => <VueEcran s={s} v={v} etat={etat} services={services} qr={qr}
      appels={Array.from({ length: 1 + o["ecran.appels"] }, (_, i) => ({ id: String(i), numero: formerNumero(o, services[i % services.length]?.lettre ?? "A", 12 - i), guichet: m.guichets[i % m.guichets.length] ?? guichet, statut: i ? "termine" : "appele", annonce: String(i) }))} />,
  };
  const { vue } = await params;
  if (!Object.hasOwn(vues, vue)) notFound();
  return <div inert>{vues[vue]!()}</div>;
}
