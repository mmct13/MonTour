import * as webpush from "web-push";
import { sql } from "./db.ts";
import { DOMAINE } from "./domaine/adresse.ts";
import { estFerme } from "./domaine/horaires.ts";
import { voixDe } from "./langues.ts";
import { siteParId } from "./sites.ts";

export type Abonnement = { endpoint: string; p256dh: string; auth: string };
export type Envoi = Abonnement & { lien: string; titre: string; texte: string; appel: boolean;
  /** Secondes pendant lesquelles le message garde un sens. */ duree?: number };

/** Le serveur n'écrit qu'aux services de notification des navigateurs, jamais à une adresse fournie librement. */
const SERVICES = /(^|\.)(fcm\.googleapis\.com|jmt17\.google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export function abonnementValide(a: unknown): a is Abonnement {
  const { endpoint, p256dh, auth } = (a ?? {}) as Record<string, unknown>;
  if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") return false;
  if (endpoint.length > 1000 || !/^[\w-]{80,100}=*$/.test(p256dh) || !/^[\w-]{20,30}=*$/.test(auth)) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && SERVICES.test(u.hostname);
  } catch {
    return false;
  }
}

type Cles = { publicKey: string; privateKey: string };
let cles: Promise<Cles> | undefined;

/** Clés créées une fois puis gardées en base : rien à configurer. */
export function clesNotification() {
  return (cles ??= (async () => {
    await sql`insert into parametres (cle, valeur) values ('notifications', ${sql.json(webpush.generateVAPIDKeys())}) on conflict do nothing`;
    const [p] = await sql<{ valeur: Cles }[]>`select valeur from parametres where cle = 'notifications'`;
    return p!.valeur;
  })().catch((e) => { cles = undefined; throw e; }));
}

export async function abonner(jeton: string, a: Abonnement) {
  const r = await sql`
    insert into abonnements (ticket_id, endpoint, p256dh, auth)
    select id, ${a.endpoint}, ${a.p256dh}, ${a.auth} from tickets t
    where jeton = ${jeton} and jour = jour_local() and statut in ('attente', 'appele', 'en_cours')
      and (select count(*) from abonnements x where x.ticket_id = t.id) < 3
    on conflict (ticket_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`;
  return r.count > 0;
}

export async function abonnerRdv(jeton: string, a: Abonnement) {
  const r = await sql`
    insert into abonnements_rdv (rendezvous_id, endpoint, p256dh, auth)
    select id, ${a.endpoint}, ${a.p256dh}, ${a.auth} from rendezvous r
    where jeton = ${jeton} and statut = 'pris' and prevu_a > now()
      and (select count(*) from abonnements_rdv x where x.rendezvous_id = r.id) < 3
    on conflict (rendezvous_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`;
  return r.count > 0;
}

/** Rappels à envoyer maintenant, chacun une seule fois. Qui a réservé après l'heure du rappel n'en reçoit pas. */
export async function preparerRappels(): Promise<Envoi[]> {
  const sites = await sql<{ id: number }[]>`
    select distinct site_id as id from rendezvous r where statut = 'pris' and prevu_a between now() and now() + interval '169 hours'
      and not (rappel1 and rappel2) and exists (select 1 from abonnements_rdv a where a.rendezvous_id = r.id)`;
  const envois = await Promise.all(sites.map(async ({ id }) => {
    const s = (await siteParId(id))!;
    if (!s.o["module.notifications"]) return [];
    const l: (Abonnement & { id: string; jeton: string; langue_id: number | null; jour: string; heure: string; demarche: string; reste: number })[] = [];
    // Le second d'abord : s'il part, le premier n'a plus d'intérêt.
    for (const [champs, heures] of [[["rappel1", "rappel2"], s.o["rdv.rappel2"]], [["rappel1"], s.o["rdv.rappel"]]] as [string[], number][]) {
      if (!heures) continue;
      l.push(...await sql<typeof l>`
        with dus as (
          update rendezvous r set ${sql(Object.fromEntries(champs.map((c) => [c, true])))}
          where site_id = ${id} and statut = 'pris' and not ${sql(champs.at(-1)!)} and prevu_a > now() and prevu_a <= now() + make_interval(hours => ${heures})
            and cree_a < prevu_a - make_interval(hours => ${heures}) and exists (select 1 from abonnements_rdv a where a.rendezvous_id = r.id)
          returning r.*
        )
        select a.endpoint, a.p256dh, a.auth, r.id, r.jeton, r.langue_id, r.jour::text as jour, r.heure, d.nom as demarche, extract(epoch from r.prevu_a - now())::int as reste
        from dus r join abonnements_rdv a on a.rendezvous_id = r.id join demarches d on d.id = r.demarche_id`);
    }
    return Promise.all(l.map(async (x) => {
      const v = await voixDe(s, x.langue_id), ferme = estFerme([...s.fermetures, ...s.o["horaire.feries"]], x.jour);
      return { ...x, lien: `/rendez-vous/${x.jeton}`, appel: false, duree: x.reste, titre: v.t("rdv.rappelTitre", { jour: v.jour(x.jour), heure: v.heure(x.heure) }),
        texte: ferme ? v.t("rdv.ferme") : v.t("rdv.rappelTexte", { demarche: v.d(x.demarche) }) };
    }));
  }));
  return envois.flat();
}

type Destinataire = Abonnement & { jeton: string; numero: string; langue_id: number | null };

/** Prévient la personne appelée (ou rappelée), dans la langue de son ticket. */
export async function preparerAppel(ticketId: string): Promise<Envoi[]> {
  const l = await sql<(Destinataire & { guichet: string; site_id: number })[]>`
    select a.endpoint, a.p256dh, a.auth, t.jeton, t.numero, t.langue_id, t.site_id, g.nom as guichet
    from abonnements a join tickets t on t.id = a.ticket_id join guichets g on g.id = t.guichet_id
    where t.id = ${ticketId} and t.statut = 'appele'`;
  const s = l[0] && (await siteParId(l[0].site_id));
  if (!s?.o["module.notifications"]) return [];
  const v = await voixDe(s, l[0]!.langue_id);
  return l.map((x) => ({ ...x, lien: `/ticket/${x.jeton}`, titre: v.t("notif.appelTitre", { numero: x.numero }), texte: v.t("notif.appelTexte", { guichet: v.d(x.guichet) }), appel: true }));
}

/** Prévient, une seule fois par étape, ceux dont le tour approche. */
export async function preparerApproche(siteId: number): Promise<Envoi[]> {
  const s = await siteParId(siteId);
  const seuil = s?.o["notif.approche"] ?? 0;
  if (!s?.o["module.notifications"] || !seuil) return [];
  const l = await sql<(Destinataire & { avant: number })[]>`
    with rang as (
      select t.id, (row_number() over (partition by t.service_id
        order by ordre_file(t), t.rdv_a, t.id) - 1)::int as avant
      from tickets t where t.site_id = ${siteId} and t.statut = 'attente' and t.jour = jour_local()
    ), proches as (
      update tickets t set approche = true from rang r
      where r.id = t.id and r.avant <= ${seuil} and not t.approche and exists (select 1 from abonnements a where a.ticket_id = t.id)
      returning t.id, t.jeton, t.numero, t.langue_id, r.avant
    )
    select a.endpoint, a.p256dh, a.auth, p.jeton, p.numero, p.langue_id, p.avant from proches p join abonnements a on a.ticket_id = p.id`;
  return Promise.all(l.map(async (x) => {
    const v = await voixDe(s, x.langue_id);
    return { ...x, lien: `/ticket/${x.jeton}`, appel: false, titre: v.t("notif.approcheTitre", { numero: x.numero }), texte: v.t("notif.approcheTexte", { n: x.avant }) };
  }));
}

/** Envoi en arrière-plan : une notification perdue ne doit jamais ralentir le guichet. */
export function envoyer(envois: Envoi[]) {
  if (!envois.length) return;
  void (async () => {
    const vapidDetails = { subject: `mailto:contact@${DOMAINE}`, ...(await clesNotification()) };
    await Promise.all(envois.map(async (e) => {
      try {
        await webpush.sendNotification(
          { endpoint: e.endpoint, keys: { p256dh: e.p256dh, auth: e.auth } },
          JSON.stringify({ titre: e.titre, texte: e.texte, lien: e.lien, appel: e.appel }),
          { vapidDetails, TTL: e.duree ?? 300, urgency: "high", timeout: 8000 },
        );
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await sql`delete from abonnements where endpoint = ${e.endpoint}`;
          await sql`delete from abonnements_rdv where endpoint = ${e.endpoint}`;
        }
        else console.error("[notification]", code ?? (err as Error).message);
      }
    }));
  })().catch((e) => console.error("[notification]", e));
}

/** Les adresses de notification sont effacées dès que le ticket est clos. */
export const oublierAbonnements = () => sql`
  delete from abonnements a using tickets t where t.id = a.ticket_id
    and (t.statut in ('termine', 'annule') or t.jour < jour_local())`;
