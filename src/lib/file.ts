import type { TransactionSql } from "postgres";
import { sql, signaler } from "./db.ts";
import { estimer, type EnFile } from "./domaine/estimation.ts";
import { ouverture, type Horaires } from "./domaine/horaires.ts";
import { envoyer, oublierAbonnements, preparerAppel, preparerApproche } from "./notifications.ts";
import type { Reglages } from "./reglages.ts";

/** Erreur prévue, dont le message peut être montré tel quel. */
export class Refus extends Error {}

const JOUR = sql`(now() at time zone 'Africa/Abidjan')::date`;
/** Un poste sans nouvelles depuis 3 minutes n'est plus considéré comme ouvert. */
const VIVANT = sql`vu_a > now() - interval '3 minutes'`;
/** La priorité avance l'heure d'arrivée : elle fait gagner du temps sans jamais bloquer les autres. */
const ORDRE = sql`t.entre_a - make_interval(mins => t.avance_min), t.id`;

export type Statut = "attente" | "appele" | "en_cours" | "termine" | "absent" | "annule";

export type Site = {
  id: number; organisation_id: number; slug: string; nom: string; adresse: string;
  horaires: Horaires; fermetures: string[]; actif: boolean;
  org_slug: string; org_nom: string; type_nom: string; reglages: Reglages; logo: string | null; demo: boolean;
};

const COLONNES_SITE = sql`
  s.id, s.organisation_id, s.slug, s.nom, s.adresse, s.horaires, s.fermetures, s.actif,
  o.slug as org_slug, o.nom as org_nom, o.type_nom, o.reglages, o.logo, o.demo`;

export async function trouverSite(org: string, site: string) {
  const [s] = await sql<Site[]>`
    select ${COLONNES_SITE} from sites s join organisations o on o.id = s.organisation_id
    where o.slug = ${org} and s.slug = ${site} and s.actif and o.actif`;
  return s;
}

export async function siteParId(id: number) {
  const [s] = await sql<Site[]>`
    select ${COLONNES_SITE} from sites s join organisations o on o.id = s.organisation_id where s.id = ${id}`;
  return s;
}

export async function listerSites(org?: string) {
  return sql<Site[]>`
    select ${COLONNES_SITE} from sites s join organisations o on o.id = s.organisation_id
    where s.actif and o.actif ${org ? sql`and o.slug = ${org}` : sql``} order by o.nom, s.nom`;
}

export type Demarche = {
  id: number; nom: string; description: string; pieces: string[]; etapes: number[]; limite_jour: number | null;
};

/** Démarches proposables : actives, avec toutes leurs étapes actives. */
export async function demarchesOuvertes(siteId: number) {
  return sql<Demarche[]>`
    select d.id, d.nom, d.description, d.pieces, d.etapes, d.limite_jour from demarches d
    where d.site_id = ${siteId} and d.actif
      and not exists (select 1 from unnest(d.etapes) e left join services s on s.id = e where s.actif is not true)
    order by d.id`;
}

export type EtatFile = {
  /** Minutes estimées par ticket en attente. */
  parTicket: Map<string, number | null>;
  /** Minutes estimées pour quelqu'un qui arriverait maintenant, par service. */
  parService: Map<number, number | null>;
  enAttente: Map<number, number>;
  ordre: { id: string; service_id: number }[];
};

export async function etatFile(siteId: number): Promise<EtatFile> {
  const [services, postes, file] = await Promise.all([
    // Durée apprise : médiane des 20 derniers passages, sinon la durée réglée par l'administration.
    sql<{ id: number; duree: number }[]>`
      select s.id, coalesce((
        select case when count(*) >= 5 then percentile_cont(0.5) within group (order by d) end
        from (select extract(epoch from p.fin_a - p.appele_a) / 60 as d from passages p
              where p.service_id = s.id and p.issue in ('termine', 'suite') and p.appele_a is not null
              order by p.fin_a desc limit 20) x
      ), s.duree_min)::float as duree
      from services s where s.site_id = ${siteId}`,
    sql<{ services: number[]; en_cours: number | null; depuis: number | null }[]>`
      select array(select service_id from agent_services a where a.utilisateur_id = p.utilisateur_id) as services,
        t.service_id as en_cours, extract(epoch from now() - t.appele_a)::float / 60 as depuis
      from postes p join guichets g on g.id = p.guichet_id
      left join tickets t on t.agent_id = p.utilisateur_id and t.jour = ${JOUR} and t.statut in ('appele', 'en_cours')
      where g.site_id = ${siteId} and not p.en_pause and p.${VIVANT}`,
    sql<{ id: string; service_id: number }[]>`
      select t.id, t.service_id from tickets t
      where t.site_id = ${siteId} and t.jour = ${JOUR} and t.statut = 'attente' order by ${ORDRE}`,
  ]);
  const duree = new Map(services.map((s) => [s.id, s.duree]));
  const guichets = postes.map((p) => ({
    services: p.services,
    libreDans: p.en_cours ? Math.max(1, (duree.get(p.en_cours) ?? 5) - (p.depuis ?? 0)) : 0,
  }));
  const enFile: EnFile[] = file.map((t) => ({ cle: t.id, service: t.service_id, duree: duree.get(t.service_id) ?? 5 }));
  const parService = new Map<number, number | null>();
  for (const s of services) {
    const essai = estimer(guichets, [...enFile, { cle: "nouveau", service: s.id, duree: s.duree }]);
    parService.set(s.id, essai.get("nouveau") ?? null);
  }
  const enAttente = new Map<number, number>();
  for (const t of file) enAttente.set(t.service_id, (enAttente.get(t.service_id) ?? 0) + 1);
  return { parTicket: estimer(guichets, enFile), parService, enAttente, ordre: [...file] };
}

export type Canal = "mobile" | "borne" | "accueil";

export async function prendreTicket(demarcheId: number, priorite: string | null, appareil: string | null, canal: Canal = "mobile") {
  return sql.begin(async (tx) => {
    const [d] = await tx<(Demarche & { site_id: number })[]>`
      select d.* from demarches d join sites s on s.id = d.site_id join organisations o on o.id = s.organisation_id
      where d.id = ${demarcheId} and d.actif and s.actif and o.actif`;
    if (!d) throw new Refus("Cette démarche n’est plus proposée.");
    const [site] = await tx<Site[]>`
      select ${COLONNES_SITE} from sites s join organisations o on o.id = s.organisation_id where s.id = ${d.site_id}`;
    const services = await tx<{ id: number; lettre: string }[]>`
      select id, lettre from services where id = any(${d.etapes}) and actif`;
    const premier = services.find((s) => s.id === d.etapes[0]);
    if (!site || !premier || new Set(d.etapes).size !== services.length) throw new Refus("Cette démarche n’est plus proposée.");

    const etat = ouverture(site.horaires, site.fermetures);
    if (!etat.ouvert && !site.reglages.fonctionnement.horsHoraires) throw new Refus(`${etat.texte}.`);

    // Une seule distribution à la fois par site : ni doublon, ni dépassement de la limite du jour.
    await tx`select pg_advisory_xact_lock(1, ${site.id})`;
    if (appareil) {
      const [deja] = await tx<{ jeton: string }[]>`
        select jeton from tickets where site_id = ${site.id} and jour = ${JOUR} and appareil = ${appareil}
          and statut in ('attente', 'appele', 'en_cours') limit 1`;
      if (deja) return deja.jeton;
    }
    if (d.limite_jour) {
      const [{ n } = { n: 0 }] = await tx<{ n: number }[]>`
        select count(*)::int as n from tickets where demarche_id = ${d.id} and jour = ${JOUR} and statut <> 'annule'`;
      if (n >= d.limite_jour) throw new Refus("Tous les tickets du jour ont été distribués pour cette démarche.");
    }
    const [{ dernier } = { dernier: 0 }] = await tx<{ dernier: number }[]>`
      insert into compteurs (site_id, jour, lettre, dernier) values (${site.id}, ${JOUR}, ${premier.lettre}, 1)
      on conflict (site_id, jour, lettre) do update set dernier = compteurs.dernier + 1 returning dernier`;

    const p = site.reglages.priorites.find((x) => x.cle === priorite);
    const [t] = await tx<{ jeton: string }[]>`
      insert into tickets (site_id, demarche_id, jour, numero, etapes, service_id, priorite, avance_min, appareil, canal)
      values (${site.id}, ${d.id}, ${JOUR}, ${premier.lettre + String(dernier).padStart(3, "0")}, ${d.etapes},
        ${premier.id}, ${p?.libelle ?? null}, ${p?.avance ?? 0}, ${appareil}, ${canal})
      returning jeton`;
    await signaler(tx, site.id);
    return t!.jeton;
  });
}

export type Ticket = {
  id: string; jeton: string; site_id: number; numero: string; etapes: number[]; etape: number; service_id: number;
  statut: Statut; priorite: string | null; guichet: string | null; demarche: string; pieces: string[]; service: string;
  cree_a: Date; appele_a: Date | null; annonce_a: Date | null; debut_a: Date | null; fin_a: Date | null; noms_etapes: string[];
  du_jour: boolean; retour_possible: boolean; avis: number | null;
};

const COLONNES_TICKET = sql`
  t.id, t.jeton, t.site_id, t.numero, t.etapes, t.etape, t.service_id, t.statut, t.priorite, g.nom as guichet,
  d.nom as demarche, d.pieces, s.nom as service, t.cree_a, t.appele_a, t.annonce_a, t.debut_a, t.fin_a, t.avis,
  array(select x.nom from unnest(t.etapes) with ordinality e(id, n) join services x on x.id = e.id order by e.n) as noms_etapes,
  t.jour = ${JOUR} as du_jour,
  (t.statut = 'absent' and t.jour = ${JOUR} and t.retours = 0 and t.fin_a > now() - make_interval(mins =>
    (select (o.reglages->'fonctionnement'->>'delaiRetour')::int from sites y join organisations o on o.id = y.organisation_id
     where y.id = t.site_id))) as retour_possible`;
const JOINTURES = sql`
  from tickets t join demarches d on d.id = t.demarche_id join services s on s.id = t.service_id
  left join guichets g on g.id = t.guichet_id`;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function lireTicket(jeton: string) {
  if (!UUID.test(jeton)) return undefined;
  const [t] = await sql<Ticket[]>`select ${COLONNES_TICKET} ${JOINTURES} where t.jeton = ${jeton}`;
  return t;
}

export async function annulerTicket(jeton: string) {
  if (!UUID.test(jeton)) return;
  const [t] = await sql<{ site_id: number }[]>`
    update tickets set statut = 'annule', fin_a = now() where jeton = ${jeton} and statut = 'attente' returning site_id`;
  if (t) await signaler(sql, t.site_id);
}

/** Un absent peut reprendre sa place une seule fois, dans le délai réglé par l'administration. */
export async function revenir(jeton: string) {
  const t = await lireTicket(jeton);
  if (!t?.retour_possible) throw new Refus("Le délai pour reprendre votre place est dépassé. Prenez un nouveau ticket.");
  await sql`
    update tickets set statut = 'attente', retours = retours + 1, guichet_id = null, agent_id = null,
      appele_a = null, annonce_a = null, debut_a = null, fin_a = null
    where jeton = ${jeton} and statut = 'absent' and retours = 0`;
  await signaler(sql, t.site_id);
}

/** Un avis par ticket, modifiable jusqu'au soir, seulement après un passage terminé. */
export async function donnerAvis(jeton: string, note: number) {
  if (!UUID.test(jeton) || ![1, 2, 3].includes(note)) throw new Refus("Choisissez une des trois réponses.");
  const r = await sql`
    update tickets t set avis = ${note} from sites s join organisations o on o.id = s.organisation_id
    where t.jeton = ${jeton} and t.statut = 'termine' and t.jour = ${JOUR} and s.id = t.site_id
      and coalesce((o.reglages->'fonctionnement'->>'avis')::boolean, true)`;
  if (!r.count) throw new Refus("Il n’est plus possible de donner un avis pour ce ticket.");
}

export async function appelsRecents(siteId: number, limite = 6) {
  return sql<{ id: string; numero: string; guichet: string; statut: Statut; annonce: string }[]>`
    select t.id, t.numero, g.nom as guichet, t.statut, extract(epoch from t.annonce_a)::text as annonce
    from tickets t join guichets g on g.id = t.guichet_id
    where t.site_id = ${siteId} and t.jour = ${JOUR} and t.annonce_a is not null
      and t.statut in ('appele', 'en_cours', 'termine')
    order by t.annonce_a desc limit ${limite}`;
}

/* ---------- Côté agent ---------- */

export type Poste = { guichet_id: number; guichet: string; en_pause: boolean; site_id: number };

export async function posteDe(agentId: number) {
  const [p] = await sql<Poste[]>`
    update postes p set vu_a = now() from guichets g
    where p.utilisateur_id = ${agentId} and g.id = p.guichet_id
    returning p.guichet_id, g.nom as guichet, p.en_pause, g.site_id`;
  return p;
}

export async function guichetsLibres(siteId: number) {
  return sql<{ id: number; nom: string; occupe_par: string | null }[]>`
    select g.id, g.nom, u.nom as occupe_par from guichets g
    left join postes p on p.guichet_id = g.id and p.${VIVANT}
    left join utilisateurs u on u.id = p.utilisateur_id
    where g.site_id = ${siteId} and g.actif order by g.nom`;
}

export async function ouvrirPoste(agentId: number, guichetId: number) {
  const siteId = await sql.begin(async (tx) => {
    const [g] = await tx<{ site_id: number }[]>`
      select g.site_id from guichets g join utilisateurs u on u.site_id = g.site_id
      where g.id = ${guichetId} and u.id = ${agentId} and g.actif for update of g`;
    if (!g) throw new Refus("Ce guichet n’existe pas sur votre site.");
    await tx`delete from postes where guichet_id = ${guichetId} and not (${VIVANT})`;
    const [pris] = await tx`select 1 from postes where guichet_id = ${guichetId} and utilisateur_id <> ${agentId}`;
    if (pris) throw new Refus("Ce guichet vient d’être pris par un collègue.");
    await tx`
      insert into postes (utilisateur_id, guichet_id) values (${agentId}, ${guichetId})
      on conflict (utilisateur_id) do update set guichet_id = excluded.guichet_id, en_pause = false, vu_a = now()`;
    return g.site_id;
  });
  await signaler(sql, siteId);
}

export async function mettreEnPause(agentId: number, pause: boolean) {
  const [p] = await sql<{ site_id: number }[]>`
    update postes p set en_pause = ${pause}, vu_a = now() from guichets g
    where p.utilisateur_id = ${agentId} and g.id = p.guichet_id returning g.site_id`;
  if (p) await signaler(sql, p.site_id);
}

export async function fermerPoste(agentId: number) {
  if (await ticketDe(agentId)) throw new Refus("Terminez d’abord le ticket en cours.");
  const [p] = await sql<{ site_id: number }[]>`
    delete from postes p using guichets g where p.utilisateur_id = ${agentId} and g.id = p.guichet_id returning g.site_id`;
  if (p) await signaler(sql, p.site_id);
}

export async function ticketDe(agentId: number) {
  const [t] = await sql<Ticket[]>`
    select ${COLONNES_TICKET} ${JOINTURES}
    where t.agent_id = ${agentId} and t.jour = ${JOUR} and t.statut in ('appele', 'en_cours')`;
  return t;
}

export async function prochains(agentId: number) {
  return sql<{ id: string; numero: string; service: string; demarche: string; priorite: string | null; depuis: number }[]>`
    select t.id, t.numero, s.nom as service, d.nom as demarche, t.priorite,
      floor(extract(epoch from now() - t.entre_a) / 60)::int as depuis
    from tickets t join services s on s.id = t.service_id join demarches d on d.id = t.demarche_id
    join agent_services a on a.service_id = t.service_id and a.utilisateur_id = ${agentId}
    where t.jour = ${JOUR} and t.statut = 'attente' order by ${ORDRE}`;
}

export async function appelerSuivant(agentId: number) {
  const appele = await sql.begin(async (tx) => {
    // Le verrou sur le poste empêche un double clic d'appeler deux personnes.
    const [p] = await tx<{ guichet_id: number; site_id: number }[]>`
      select p.guichet_id, g.site_id from postes p join guichets g on g.id = p.guichet_id
      where p.utilisateur_id = ${agentId} for update of p`;
    if (!p) throw new Refus("Installez-vous d’abord à un guichet.");
    const [deja] = await tx`
      select 1 from tickets where agent_id = ${agentId} and jour = ${JOUR} and statut in ('appele', 'en_cours')`;
    if (deja) throw new Refus("Vous avez déjà un ticket en cours.");
    const [t] = await tx<{ id: string; numero: string }[]>`
      update tickets set statut = 'appele', agent_id = ${agentId}, guichet_id = ${p.guichet_id},
        appele_a = now(), annonce_a = now(), debut_a = null
      where id = (
        select t.id from tickets t join agent_services a on a.service_id = t.service_id and a.utilisateur_id = ${agentId}
        where t.site_id = ${p.site_id} and t.jour = ${JOUR} and t.statut = 'attente'
        order by ${ORDRE} limit 1 for update of t skip locked)
      returning id, numero`;
    await tx`update postes set en_pause = false, vu_a = now() where utilisateur_id = ${agentId}`;
    await signaler(tx, p.site_id);
    return t ? { ...t, site: p.site_id } : null;
  });
  if (!appele) return null;
  const [appel, approche] = await Promise.all([preparerAppel(appele.id), preparerApproche(appele.site), oublierAbonnements()]);
  envoyer([...appel, ...approche]);
  return appele.numero;
}

type EnMain = { id: string; site_id: number; service_id: number; etapes: number[]; etape: number; statut: Statut; attendu: number };

async function avecTicket<T>(agentId: number, agir: (tx: TransactionSql, t: EnMain) => Promise<T>) {
  return sql.begin(async (tx) => {
    const [t] = await tx<EnMain[]>`
      select id, site_id, service_id, etapes, etape, statut, extract(epoch from now() - appele_a)::float as attendu
      from tickets where agent_id = ${agentId} and jour = ${JOUR} and statut in ('appele', 'en_cours') for update`;
    if (!t) throw new Refus("Aucun ticket en cours.");
    const r = await agir(tx, t);
    await signaler(tx, t.site_id);
    return r;
  });
}

const archiver = (tx: TransactionSql, id: string, issue: string) => tx`
  insert into passages (ticket_id, service_id, guichet_id, agent_id, issue, entre_a, appele_a, debut_a)
  select id, service_id, guichet_id, agent_id, ${issue}, entre_a, appele_a, debut_a from tickets where id = ${id}`;

const versFile = (tx: TransactionSql, id: string, etapes: number[], etape: number) => tx`
  update tickets set etapes = ${etapes}, etape = ${etape}, service_id = ${etapes[etape]!}, statut = 'attente', entre_a = now(),
    agent_id = null, guichet_id = null, appele_a = null, annonce_a = null, debut_a = null, approche = false
  where id = ${id}`;

export async function rappeler(agentId: number) {
  const id = await avecTicket(agentId, async (tx, t) => {
    if (t.statut !== "appele") throw new Refus("La personne est déjà au guichet.");
    await tx`update tickets set annonce_a = now() where id = ${t.id}`;
    return t.id;
  });
  envoyer(await preparerAppel(id));
}

export const commencer = (agentId: number) =>
  avecTicket(agentId, async (tx, t) => {
    await tx`update tickets set statut = 'en_cours', debut_a = coalesce(debut_a, now()) where id = ${t.id}`;
  });

/** Termine l'étape : le ticket rejoint le service suivant du parcours, ou se clôt. */
export const terminer = (agentId: number) =>
  avecTicket(agentId, async (tx, t) => {
    if (t.statut !== "en_cours") throw new Refus("Confirmez d’abord que la personne est là.");
    const suite = t.etape + 1 < t.etapes.length;
    await archiver(tx, t.id, suite ? "suite" : "termine");
    if (suite) await versFile(tx, t.id, [...t.etapes], t.etape + 1);
    else await tx`update tickets set statut = 'termine', fin_a = now() where id = ${t.id}`;
    return suite;
  });

export const declarerAbsent = (agentId: number) =>
  avecTicket(agentId, async (tx, t) => {
    const [{ delai } = { delai: 60 }] = await tx<{ delai: number }[]>`
      select (o.reglages->'fonctionnement'->>'delaiAbsent')::int as delai
      from sites s join organisations o on o.id = s.organisation_id where s.id = ${t.site_id}`;
    if (t.statut !== "appele") throw new Refus("La personne est déjà au guichet.");
    if (t.attendu < delai) throw new Refus(`Laissez-lui encore ${Math.ceil(delai - t.attendu)} secondes pour arriver.`);
    await archiver(tx, t.id, "absent");
    await tx`update tickets set statut = 'absent', fin_a = now() where id = ${t.id}`;
  });

/** Oriente vers un autre service du même site, puis le reste du parcours continue. */
export const transferer = (agentId: number, serviceId: number) =>
  avecTicket(agentId, async (tx, t) => {
    const [s] = await tx`select 1 from services where id = ${serviceId} and site_id = ${t.site_id} and actif`;
    if (!s || serviceId === t.service_id) throw new Refus("Choisissez un autre service de ce site.");
    await archiver(tx, t.id, "transfert");
    await versFile(tx, t.id, t.etapes.map((e, i) => (i === t.etape ? serviceId : e)), t.etape);
  });

export async function attenteParSite() {
  const lignes = await sql<{ site_id: number; n: number }[]>`
    select site_id, count(*)::int as n from tickets where jour = ${JOUR} and statut = 'attente' group by site_id`;
  return new Map(lignes.map((l) => [l.site_id, l.n]));
}
