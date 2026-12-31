import { randomInt } from "node:crypto";
import { signaler, sql, type Requete } from "./db.ts";
import { creneauxDuJour, jourPlus, placesLibres, placesParService, type Pris } from "./domaine/creneaux.ts";
import { estFerme, heureLocale, maintenant } from "./domaine/horaires.ts";
import { creerTicket, fermeturesDe, type Canal, type Demarche } from "./file.ts";
import { voixDe } from "./langues.ts";
import { Refus, siteParId, type Site } from "./sites.ts";

const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;
const estJeton = (j: string) => j.length === 36 && UUID.test(j);
const JOUR = sql`jour_local()`;
const instant = (jour: string, heure: string) => sql`((${jour}::date + ${heure}::time) at time zone fuseau())`;

/* ---------- Créneaux ---------- */

export type Jour = { jour: string; creneaux: { heure: string; libre: boolean }[] };
type PourCreneaux = Pick<Demarche, "id" | "etapes" | "horaires">;

const regles = (s: Site, d: PourCreneaux) =>
  ({ site: s.horaires, rdv: s.rdv_horaires, demarche: d.horaires, fermetures: fermeturesDe(s), duree: s.o["rdv.duree"] });

/** Places par créneau de chaque service du site. */
export async function placesDuSite(s: Pick<Site, "id" | "o">, q: Requete = sql) {
  const [services, agents, [g]] = await Promise.all([
    q<{ id: number; duree: number; places: number | null }[]>`select id, duree_min as duree, rdv_places as places from services where site_id = ${s.id}`,
    q<{ services: number[] }[]>`select array_agg(a.service_id) as services from agent_services a
      join utilisateurs u on u.id = a.utilisateur_id join services x on x.id = a.service_id and x.actif where u.site_id = ${s.id} and u.actif group by u.id`,
    q<{ n: number }[]>`select count(*)::int as n from guichets where site_id = ${s.id} and actif`,
  ]);
  return placesParService(services, agents, g!.n, s.o["rdv.duree"], s.o["rdv.part"]);
}

/**
 * Jours où au moins un créneau est encore réservable.
 * `agent` : à l'accueil, le délai minimum ne s'applique pas. `sauf` : rendez-vous en cours de déplacement, dont la place compte comme libre.
 */
export async function joursLibres(s: Site, d: PourCreneaux, { agent = false, sauf = null as string | null, jour = null as string | null } = {}, q: Requete = sql): Promise<Jour[]> {
  const o = s.o, r = regles(s, d);
  const limite = maintenant(new Date(Date.now() + (agent ? 0 : o["rdv.avant"]) * 3_600_000));
  const premier = maintenant().jour, dernier = jourPlus(premier, o["rdv.horizon"]);
  if (jour !== null && (!/^\d{4}-\d\d-\d\d$/.test(jour) || jour < premier || jour > dernier)) return [];
  const [de, a] = jour ? [jour, jour] : [premier, dernier];
  const [capacite, pris] = await Promise.all([
    placesDuSite(s, q),
    q<(Pris & { jour: string })[]>`
      select r.jour::text as jour, r.heure, d.etapes from rendezvous r join demarches d on d.id = r.demarche_id
      where r.site_id = ${s.id} and r.jour between ${de}::date and ${a}::date and r.statut <> 'annule' ${sauf ? sql`and r.jeton <> ${sauf}` : sql``}`,
  ]);
  const parJour = Map.groupBy(pris, (p) => p.jour);
  const jours: Jour[] = [];
  for (let j = de; j <= a; j = jourPlus(j, 1)) {
    if (j < limite.jour) continue;
    const creneaux = creneauxDuJour(j, r).filter((h) => j > limite.jour || h >= limite.heure)
      .map((heure) => ({ heure, libre: placesLibres(heure, r.duree, d.etapes, capacite, parJour.get(j) ?? []) > 0 }));
    if (creneaux.some((c) => c.libre)) jours.push({ jour: j, creneaux });
  }
  return jours;
}

/** Démarches du site qu'on peut réserver. */
export const reservable = (s: Pick<Site, "o">, d: Pick<Demarche, "rdv">) => s.o["module.rendezvous"] && d.rdv;

/* ---------- Réserver, déplacer, annuler ---------- */

type Demande = { appareil?: string | null; canal?: "mobile" | "accueil"; priorite?: string | null; langue?: number | null };

export async function reserver(demarcheId: number, jour: string, heure: string, { appareil = null, canal = "mobile", priorite = null, langue = null }: Demande = {}) {
  return sql.begin(async (tx) => {
    const [d] = await tx<(Demarche & { site_id: number })[]>`
      select d.* from demarches d join sites s on s.id = d.site_id join organisations o on o.id = s.organisation_id
      where d.id = ${demarcheId} and d.actif and s.actif and o.actif
        and not exists (select 1 from unnest(d.etapes) e left join services x on x.id = e where x.actif is not true)`;
    const s = d && (await siteParId(d.site_id, tx));
    if (!s || !reservable(s, d)) throw new Refus("Cette démarche n’est pas proposée sur rendez-vous.");
    const v = await voixDe(s, langue, tx);
    // Une réservation à la fois par site : deux personnes n'obtiennent jamais la même place.
    await tx`select pg_advisory_xact_lock(2, ${s.id})`;
    if (appareil) {
      const siens = await tx<{ jeton: string; meme: boolean }[]>`
        select jeton, demarche_id = ${d.id} and jour::text = ${jour} and heure = ${heure} as meme from rendezvous
        where site_id = ${s.id} and appareil = ${appareil} and statut = 'pris' and prevu_a > now()`;
      const meme = siens.find((x) => x.meme);
      if (meme) return meme.jeton;
      if (siens.length >= s.o["rdv.parAppareil"]) throw new Refus(v.t("rdv.trop", { n: siens.length }));
    }
    const [j] = await joursLibres(s, d, { agent: canal === "accueil", jour }, tx);
    if (!j?.creneaux.some((c) => c.heure === heure && c.libre)) throw new Refus(v.t("rdv.pris"));
    const [r] = await tx<{ jeton: string }[]>`
      insert into rendezvous (site_id, demarche_id, code, jour, heure, prevu_a, canal, priorite, appareil, langue_id)
      values (${s.id}, ${d.id}, ${await codeLibre(tx, s.id)}, ${jour}, ${heure}, ${instant(jour, heure)}, ${canal},
        ${s.o.priorites.some((p) => p.cle === priorite) ? priorite : null}, ${appareil},
        (select id from langues where id = ${langue} and organisation_id = ${s.organisation_id})) returning jeton`;
    await signaler(tx, s.id);
    return r!.jeton;
  });
}

async function codeLibre(q: Requete, siteId: number) {
  for (let i = 0; i < 50; i++) {
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    if (!(await q`select 1 from rendezvous where site_id = ${siteId} and code = ${code} and jour >= ${JOUR}`).length) return code;
  }
  throw new Refus("Réservation momentanément impossible. Réessayez.");
}

export async function deplacerRdv(jeton: string, jour: string, heure: string) {
  const r = await lireRdv(jeton);
  if (!r) throw new Refus("Ce rendez-vous n’existe plus.");
  const v = await voixDe(r.site, r.langue_id);
  if (!r.modifiable) throw new Refus(v.t("rdv.fige"));
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(2, ${r.site_id})`;
    const [j] = await joursLibres(r.site, { id: r.demarche_id, etapes: r.etapes, horaires: r.horaires }, { jour, sauf: jeton }, tx);
    if (!j?.creneaux.some((c) => c.heure === heure && c.libre)) throw new Refus(v.t("rdv.pris"));
    const n = await tx`update rendezvous set jour = ${jour}, heure = ${heure}, prevu_a = ${instant(jour, heure)}, rappel1 = false, rappel2 = false, cree_a = now()
      where jeton = ${jeton} and statut = 'pris'`;
    if (!n.count) throw new Refus(v.t("rdv.fige"));
    await signaler(tx, r.site_id);
  });
}

export async function annulerRdv(jeton: string) {
  const r = await lireRdv(jeton);
  if (!r || r.statut === "annule") return;
  if (!r.modifiable) throw new Refus((await voixDe(r.site, r.langue_id)).t("rdv.fige"));
  await sql`update rendezvous set statut = 'annule', appareil = null where jeton = ${jeton} and statut = 'pris'`;
  await sql`delete from abonnements_rdv a using rendezvous r where r.id = a.rendezvous_id and r.jeton = ${jeton}`;
  await signaler(sql, r.site_id);
}

/* ---------- Lire ---------- */

type Brut = {
  id: string; jeton: string; site_id: number; demarche_id: number; code: string; jour: string; heure: string; prevu_a: Date; statut: "pris" | "arrive" | "annule"; tard: boolean;
  priorite: string | null; langue_id: number | null; demarche: string; pieces: string[]; etapes: number[]; champs: Demarche["champs"]; horaires: Demarche["horaires"]; ticket: string | null;
};
/** Où en est le rendez-vous : `tot`, `heure` et `tard` ne valent que le jour même. */
export type EtatRdv = "avenir" | "tot" | "heure" | "tard" | "passe" | "arrive" | "annule";
export type Rdv = Brut & { site: Site; etat: EtatRdv; ferme: boolean; modifiable: boolean };

/** Situation d'un rendez-vous à un instant donné. */
export function situer(r: Pick<Brut, "statut" | "jour" | "prevu_a">, s: Pick<Site, "o">, ferme: boolean, d = new Date()): { etat: EtatRdv; modifiable: boolean } {
  if (r.statut !== "pris") return { etat: r.statut, modifiable: false };
  const jour = maintenant(d).jour, reste = (r.prevu_a.getTime() - d.getTime()) / 60_000;
  const etat = r.jour < jour ? "passe" : r.jour > jour ? "avenir" : reste > s.o["rdv.tot"] ? "tot" : -reste <= s.o["rdv.retard"] ? "heure" : "tard";
  return { etat, modifiable: ferme ? r.jour >= jour : reste > 0 && reste >= s.o["rdv.annuler"] * 60 };
}

export async function lireRdv(jeton: string): Promise<Rdv | undefined> {
  if (!estJeton(jeton)) return undefined;
  const [r] = await sql<Brut[]>`
    select r.*, r.jour::text as jour, d.nom as demarche, d.pieces, d.etapes, d.champs, d.horaires, t.jeton as ticket
    from rendezvous r join demarches d on d.id = r.demarche_id left join tickets t on t.id = r.ticket_id where r.jeton = ${jeton}`;
  const site = r && (await siteParId(r.site_id));
  if (!site) return undefined;
  const ferme = r.statut === "pris" && estFerme(fermeturesDe(site), r.jour);
  return { ...r, site, ferme, ...situer(r, site, ferme) };
}

/** Rendez-vous à venir pris avec ce téléphone, sur ce site. */
export async function rdvDuTelephone(siteId: number, appareil: string | undefined) {
  if (!appareil) return [];
  return sql<{ jeton: string; jour: string; heure: string; demarche: string }[]>`
    select r.jeton, r.jour::text as jour, r.heure, d.nom as demarche from rendezvous r join demarches d on d.id = r.demarche_id
    where r.site_id = ${siteId} and r.appareil = ${appareil} and r.statut = 'pris' and r.jour >= ${JOUR} order by r.prevu_a`;
}

const echecs = new Map<string, { n: number; jusqua: number }>();
/** Retrouve un rendez-vous par son code tapé, ou par son QR code lu avec une douchette. `qui` : pour limiter les essais au hasard. */
export async function trouverRdv(s: Site, saisie: string, qui: string, langue?: number | null) {
  const e = echecs.get(qui), v = await voixDe(s, langue);
  const actif = e && e.jusqua > Date.now() ? e.n : 0;
  if (actif >= 15) throw new Refus("Trop d’essais. Réessayez dans 10 minutes, ou adressez-vous à l’accueil.");
  const jeton = UUID.exec(saisie)?.[0] ?? null, code = saisie.replace(/\D/g, "");
  const [r] = jeton || code.length === 6 ? await sql<{ jeton: string }[]>`
    select jeton from rendezvous where site_id = ${s.id} and jour >= ${JOUR} and statut <> 'annule' and ${jeton ? sql`jeton = ${jeton}` : sql`code = ${code}`}` : [];
  if (r) return r.jeton;
  if (echecs.size > 5000) echecs.clear();
  echecs.set(qui, { n: actif + 1, jusqua: Date.now() + 10 * 60_000 });
  throw new Refus(v.t("rdv.inconnu"));
}

/* ---------- Arriver ---------- */

/** La personne est sur place : son rendez-vous devient un ticket. Le refaire redonne le même ticket. */
export async function arriver(jeton: string, { canal, appareil = null, infos = [] }: { canal: Canal; appareil?: string | null; infos?: string[] }) {
  const r = await lireRdv(jeton);
  if (!r) throw new Refus("Ce rendez-vous n’existe plus.");
  const v = await voixDe(r.site, r.langue_id);
  return sql.begin(async (tx) => {
    const [x] = await tx<{ statut: string; ticket_id: string | null }[]>`select statut, ticket_id from rendezvous where jeton = ${jeton} for update`;
    // Lu après le verrou, pour voir le ticket qu'une demande simultanée vient de créer.
    const [deja] = x?.ticket_id ? await tx<{ jeton: string }[]>`select jeton from tickets where id = ${x.ticket_id}` : [];
    if (deja) return deja.jeton;
    if (x?.statut !== "pris") throw new Refus(v.t("rdv.annule"));
    if (r.etat === "passe") throw new Refus(v.t("rdv.passe"));
    if (r.etat === "avenir") throw new Refus(v.t("rdv.autrejour", { jour: v.jour(r.jour), heure: v.heure(r.heure) }));
    if (r.etat === "tot") throw new Refus(v.t("rdv.tropTot", { heure: v.heure(ouvreA(r)) }));
    const tard = r.etat === "tard";
    const t = await creerTicket(tx, r.demarche_id, { priorite: r.priorite, appareil, canal, infos, langue: r.langue_id, arrivee: { quand: tard ? null : r.prevu_a } });
    await tx`update rendezvous set statut = 'arrive', tard = ${tard}, ticket_id = ${t.id}, appareil = null where jeton = ${jeton}`;
    // Qui voulait être rappelé sera aussi prévenu quand son tour arrive.
    await tx`insert into abonnements (ticket_id, endpoint, p256dh, auth) select ${t.id}, endpoint, p256dh, auth from abonnements_rdv where rendezvous_id = ${r.id}`;
    await tx`delete from abonnements_rdv where rendezvous_id = ${r.id}`;
    return t.jeton;
  });
}
/** Heure à partir de laquelle l'arrivée peut être confirmée. */
export const ouvreA = (r: Pick<Rdv, "prevu_a" | "site">) => heureLocale(new Date(r.prevu_a.getTime() - r.site.o["rdv.tot"] * 60_000));

export type RdvDuJour = { jeton: string; code: string; heure: string; demarche: string; tard: boolean; numero: string | null; situation: "attendu" | "absent" | "arrive" };
/** Liste du jour pour les agents. Un absent est une personne dont l'heure et le retard accepté sont passés. */
export async function rdvDuJour(s: Pick<Site, "id" | "o">) {
  return sql<RdvDuJour[]>`
    select r.jeton, r.code, r.heure, r.tard, d.nom as demarche, t.numero,
      case when r.statut = 'arrive' then 'arrive' when now() > r.prevu_a + make_interval(mins => ${s.o["rdv.retard"]}) then 'absent' else 'attendu' end as situation
    from rendezvous r join demarches d on d.id = r.demarche_id left join tickets t on t.id = r.ticket_id
    where r.site_id = ${s.id} and r.jour = ${JOUR} and r.statut <> 'annule' order by r.prevu_a, r.id`;
}

/** Rendez-vous à venir devenus impossibles, parce que le site ferme ce jour-là. */
export async function rdvSurFermeture(s: Site) {
  const l = await sql<{ jour: string }[]>`select jour::text as jour from rendezvous where site_id = ${s.id} and statut = 'pris' and jour >= ${JOUR}`;
  const f = fermeturesDe(s);
  return l.filter((r) => estFerme(f, r.jour)).length;
}
