import * as webpush from "web-push";
import { sql } from "./db.ts";
import { DOMAINE } from "./domaine/adresse.ts";
import { pluriel } from "./domaine/texte.ts";

export type Abonnement = { endpoint: string; p256dh: string; auth: string };
export type Envoi = Abonnement & { jeton: string; titre: string; texte: string; appel: boolean };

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
    where jeton = ${jeton} and jour = (now() at time zone 'Africa/Abidjan')::date and statut in ('attente', 'appele', 'en_cours')
      and (select count(*) from abonnements x where x.ticket_id = t.id) < 3
    on conflict (ticket_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`;
  return r.count > 0;
}

/** Prévient la personne appelée (ou rappelée). */
export async function preparerAppel(ticketId: string): Promise<Envoi[]> {
  const l = await sql<(Abonnement & { jeton: string; numero: string; guichet: string })[]>`
    select a.endpoint, a.p256dh, a.auth, t.jeton, t.numero, g.nom as guichet
    from abonnements a join tickets t on t.id = a.ticket_id join guichets g on g.id = t.guichet_id
    where t.id = ${ticketId} and t.statut = 'appele'`;
  return l.map((x) => ({ ...x, titre: `C’est votre tour : ${x.numero}`, texte: `Allez maintenant à : ${x.guichet}.`, appel: true }));
}

/** Prévient, une seule fois par étape, ceux qui n'ont plus que deux personnes ou moins devant eux. */
export async function preparerApproche(siteId: number): Promise<Envoi[]> {
  const l = await sql<(Abonnement & { jeton: string; numero: string; avant: number })[]>`
    with rang as (
      select t.id, (row_number() over (partition by t.service_id
        order by t.entre_a - make_interval(mins => t.avance_min), t.id) - 1)::int as avant
      from tickets t where t.site_id = ${siteId} and t.statut = 'attente' and t.jour = (now() at time zone 'Africa/Abidjan')::date
    ), proches as (
      update tickets t set approche = true from rang r
      where r.id = t.id and r.avant <= 2 and not t.approche and exists (select 1 from abonnements a where a.ticket_id = t.id)
      returning t.id, t.jeton, t.numero, r.avant
    )
    select a.endpoint, a.p256dh, a.auth, p.jeton, p.numero, p.avant from proches p join abonnements a on a.ticket_id = p.id`;
  return l.map((x) => ({
    ...x, appel: false, titre: `${x.numero} : votre tour approche`,
    texte: x.avant ? `Encore ${pluriel(x.avant, "personne")} avant vous. Revenez à proximité.` : "Vous êtes le prochain. Revenez à proximité.",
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
          JSON.stringify({ titre: e.titre, texte: e.texte, lien: `/ticket/${e.jeton}`, appel: e.appel }),
          { vapidDetails, TTL: 300, urgency: "high", timeout: 8000 },
        );
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sql`delete from abonnements where endpoint = ${e.endpoint}`;
        else console.error("[notification]", code ?? (err as Error).message);
      }
    }));
  })().catch((e) => console.error("[notification]", e));
}

/** Les adresses de notification sont effacées dès que le ticket est clos. */
export const oublierAbonnements = () => sql`
  delete from abonnements a using tickets t where t.id = a.ticket_id
    and (t.statut in ('termine', 'annule') or t.jour < (now() at time zone 'Africa/Abidjan')::date)`;
