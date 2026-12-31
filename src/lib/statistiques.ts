import { sql } from "./db.ts";

/** Chiffres par site, service et guichet. Volontairement, aucun chiffre par agent. */

const JOUR = sql`jour_local()`;
/** De 0 à 1, pour comparer des avis donnés avec un nombre de réponses différent. */
const SCORE = sql`((t.avis - 1)::float / (t.avis_sur - 1))`;
const AVIS = sql`count(*) filter (where ${SCORE} > 0.6)::int as content, count(*) filter (where ${SCORE} between 0.4 and 0.6)::int as moyen,
  count(*) filter (where ${SCORE} < 0.4)::int as mecontent`;
type Dates = { de: string; a: string };
/** L'attente d'un absent revenu compterait aussi son absence : on l'écarte. */
const ATTENTE = sql`(extract(epoch from p.appele_a - p.entre_a) / 60) filter (where p.issue = 'absent' or t.retours = 0)`;
const DUREE = sql`(extract(epoch from p.fin_a - p.debut_a) / 60) filter (where p.issue <> 'absent' and p.debut_a is not null)`;
const portee = (sites: number[], d: Dates) => sql`t.site_id = any(${sites}) and t.jour between ${d.de}::date and ${d.a}::date`;

export async function aujourdhui() {
  const [r] = await sql<{ j: string }[]>`select ${JOUR}::text as j`;
  return r!.j;
}

export type Direct = { site_id: number; attente: number; plus_longue: number | null; guichets: number };
export async function enDirect(sites: number[]) {
  return sql<Direct[]>`
    select s.id as site_id,
      (select count(*)::int from tickets t where t.site_id = s.id and t.jour = ${JOUR} and t.statut = 'attente') as attente,
      (select max(extract(epoch from now() - t.entre_a) / 60)::float from tickets t
        where t.site_id = s.id and t.jour = ${JOUR} and t.statut = 'attente' and t.retours = 0) as plus_longue,
      (select count(*)::int from postes p join guichets g on g.id = p.guichet_id
        where g.site_id = s.id and not p.en_pause and p.vu_a > now() - interval '3 minutes') as guichets
    from sites s where s.id = any(${sites})`;
}

export type Resume = {
  tickets: number; termines: number; annules: number; mobile: number; borne: number; accueil: number;
  content: number; moyen: number; mecontent: number;
  appels: number; absents: number; attente: number | null; attente90: number | null; duree: number | null;
  /** Appels reçus dans l'objectif, sur les appels mesurés. */
  dansObjectif: number; mesures: number;
};
export async function resumer(sites: number[], d: Dates, objectif = 0): Promise<Resume> {
  const [[t], [p]] = await Promise.all([
    sql`
      select count(*)::int as tickets, count(*) filter (where statut = 'termine')::int as termines,
        count(*) filter (where statut = 'annule')::int as annules,
        count(*) filter (where canal = 'mobile')::int as mobile, count(*) filter (where canal = 'borne')::int as borne,
        count(*) filter (where canal = 'accueil')::int as accueil,
        ${AVIS}
      from tickets t where ${portee(sites, d)}`,
    sql`
      select count(*)::int as appels, count(*) filter (where p.issue = 'absent')::int as absents,
        avg${ATTENTE}::float as attente, avg${DUREE}::float as duree,
        (percentile_cont(0.9) within group (order by extract(epoch from p.appele_a - p.entre_a) / 60)
          filter (where p.issue = 'absent' or t.retours = 0))::float as attente90,
        count(p.appele_a) filter (where p.issue = 'absent' or t.retours = 0)::int as mesures,
        count(*) filter (where (p.issue = 'absent' or t.retours = 0) and p.appele_a - p.entre_a <= make_interval(mins => ${objectif}))::int as "dansObjectif"
      from passages p join tickets t on t.id = p.ticket_id where ${portee(sites, d)}`,
  ]);
  return { ...t, ...p } as Resume;
}

/** Tickets pris à chaque heure, en moyenne par jour où le site a reçu du monde. */
export async function parHeure(sites: number[], d: Dates) {
  return sql<{ heure: number; n: number }[]>`
    with x as (select t.jour, extract(hour from t.cree_a at time zone fuseau())::int as heure from tickets t where ${portee(sites, d)})
    select heure, count(*)::float / (select count(distinct jour) from x) as n from x group by heure order by heure`;
}

export async function parJour(sites: number[], d: Dates) {
  return sql<{ jour: string; tickets: number; termines: number; annules: number; content: number; moyen: number; mecontent: number;
    appels: number; absents: number; attente: number | null; duree: number | null }[]>`
    with a as (
      select t.jour, count(*)::int as tickets, count(*) filter (where statut = 'termine')::int as termines,
        count(*) filter (where statut = 'annule')::int as annules, ${AVIS}
      from tickets t where ${portee(sites, d)} group by t.jour
    ), b as (
      select t.jour, count(*)::int as appels, count(*) filter (where p.issue = 'absent')::int as absents,
        avg${ATTENTE}::float as attente, avg${DUREE}::float as duree
      from passages p join tickets t on t.id = p.ticket_id where ${portee(sites, d)} group by t.jour
    )
    select a.*, a.jour::text as jour, coalesce(b.appels, 0) as appels, coalesce(b.absents, 0) as absents, b.attente, b.duree
    from a left join b using (jour) order by a.jour`;
}

type Ligne = { id: number; nom: string; appels: number; absents: number; attente: number | null; duree: number | null };
export async function parService(site: number, d: Dates) {
  return sql<(Ligne & { prevue: number })[]>`
    select s.id, s.nom, s.duree_min as prevue, count(p.id)::int as appels, count(p.id) filter (where p.issue = 'absent')::int as absents,
      avg${ATTENTE}::float as attente, avg${DUREE}::float as duree
    from services s join passages p on p.service_id = s.id join tickets t on t.id = p.ticket_id
    where ${portee([site], d)} group by s.id order by s.lettre`;
}

export async function parGuichet(site: number, d: Dates) {
  return sql<Ligne[]>`
    select g.id, g.nom, count(*)::int as appels, count(*) filter (where p.issue = 'absent')::int as absents,
      avg${ATTENTE}::float as attente, avg${DUREE}::float as duree
    from passages p join tickets t on t.id = p.ticket_id join guichets g on g.id = p.guichet_id
    where ${portee([site], d)} group by g.id order by g.rang, g.nom`;
}

export async function detail(sites: number[], d: Dates) {
  return sql<{ jour: string; site: string; service: string; guichet: string | null; demarche: string; numero: string; canal: string;
    prioritaire: boolean; issue: string; arrivee: string; appel: string | null; fin: string; attente: number | null; duree: number | null }[]>`
    select t.jour::text as jour, y.nom as site, s.nom as service, g.nom as guichet, d.nom as demarche, t.numero, t.canal,
      t.priorite is not null as prioritaire, p.issue,
      to_char(p.entre_a at time zone fuseau(), 'HH24:MI') as arrivee,
      to_char(p.appele_a at time zone fuseau(), 'HH24:MI') as appel,
      to_char(p.fin_a at time zone fuseau(), 'HH24:MI') as fin,
      (extract(epoch from p.appele_a - p.entre_a) / 60)::float as attente,
      case when p.issue <> 'absent' then (extract(epoch from p.fin_a - p.debut_a) / 60)::float end as duree
    from passages p join tickets t on t.id = p.ticket_id join sites y on y.id = t.site_id join services s on s.id = p.service_id
    join demarches d on d.id = t.demarche_id left join guichets g on g.id = p.guichet_id
    where ${portee(sites, d)} order by t.jour, y.nom, p.appele_a`;
}

export type ResumeRdv = { pris: number; honores: number; tard: number; annules: number; manques: number; attendus: number };
const RDV = sql`count(*)::int as pris, count(*) filter (where r.statut = 'arrive')::int as honores, count(*) filter (where r.tard)::int as tard,
  count(*) filter (where r.statut = 'annule')::int as annules, count(*) filter (where r.statut = 'pris' and r.jour < ${JOUR})::int as manques,
  count(*) filter (where r.statut = 'pris' and r.jour >= ${JOUR})::int as attendus`;
/** Rendez-vous prévus sur la période. Un rendez-vous n'est manqué qu'une fois sa journée finie. */
export async function resumerRdv(sites: number[], d: Dates) {
  const [r] = await sql<ResumeRdv[]>`select ${RDV} from rendezvous r where r.site_id = any(${sites}) and r.jour between ${d.de}::date and ${d.a}::date`;
  return r!;
}
export async function rdvParJour(sites: number[], d: Dates) {
  return sql<(ResumeRdv & { jour: string; site: string })[]>`
    select r.jour::text as jour, s.nom as site, ${RDV} from rendezvous r join sites s on s.id = r.site_id
    where r.site_id = any(${sites}) and r.jour between ${d.de}::date and ${d.a}::date group by r.jour, s.id order by s.nom, r.jour`;
}

/** Avis tels qu'ils ont été proposés, du meilleur au moins bon. */
export async function parAvis(sites: number[], d: Dates) {
  return sql<{ texte: string; score: number; n: number }[]>`
    select t.avis_texte as texte, avg(${SCORE})::float as score, count(*)::int as n
    from tickets t where ${portee(sites, d)} and t.avis is not null group by t.avis_texte order by score desc`;
}

/** Sans numéro de ticket ni heure : un commentaire ne doit désigner personne. */
export async function commentaires(sites: number[], d: Dates) {
  return sql<{ jour: string; texte: string; avis: string }[]>`
    select t.jour::text as jour, t.commentaire as texte, t.avis_texte as avis
    from tickets t where ${portee(sites, d)} and t.commentaire is not null order by t.jour desc, md5(t.jeton::text) limit 30`;
}
