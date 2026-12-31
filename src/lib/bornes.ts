import { createHash, randomBytes, randomInt } from "node:crypto";
import { sql } from "./db.ts";
import { Refus } from "./sites.ts";

export type Borne = { id: number; nom: string; site_id: number };

const empreinte = (s: string) => createHash("sha256").update(s).digest("hex");
const normaliser = (code: string) => code.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Code à usage unique, à saisir sur la borne dans le quart d'heure. */
export async function nouveauCode(borneId: number, siteId: number) {
  const c = "abcdefghjkmnpqrstuvwxyz23456789";
  const code = Array.from({ length: 8 }, () => c[randomInt(c.length)]).join("");
  const r = await sql`
    update bornes set code = ${empreinte(code)}, code_expire_a = now() + interval '15 minutes' where id = ${borneId} and site_id = ${siteId}`;
  if (!r.count) throw new Refus("Cette borne n’existe plus.");
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

let essais = { n: 0, jusqua: 0 };

/** Échange le code contre un jeton gardé par la borne. L'ancien appareil éventuel est déconnecté. */
export async function activerBorne(code: string, org: string | null) {
  if (essais.jusqua < Date.now()) essais = { n: 0, jusqua: Date.now() + 5 * 60_000 };
  if (essais.n >= 30) throw new Refus("Trop d’essais. Réessayez dans 5 minutes.");
  const jeton = randomBytes(32).toString("base64url");
  const [b] = await sql`
    update bornes b set empreinte = ${empreinte(jeton)}, code = null, code_expire_a = null, vu_a = now()
    from sites s join organisations o on o.id = s.organisation_id
    where s.id = b.site_id and b.code = ${empreinte(normaliser(code))} and b.code_expire_a > now() ${org ? sql`and o.slug = ${org}` : sql``}
    returning b.id`;
  if (!b) {
    essais.n++;
    throw new Refus("Code incorrect ou expiré. Demandez-en un nouveau au responsable.");
  }
  return jeton;
}

/** Borne d'essai, réservée aux établissements fictifs. */
export async function activerBorneDemo(org: string) {
  const jeton = randomBytes(32).toString("base64url");
  const r = await sql`
    insert into bornes (site_id, nom, empreinte, vu_a)
    select s.id, 'Borne d’essai', ${empreinte(jeton)}, now() from sites s join organisations o on o.id = s.organisation_id
    where o.slug = ${org} and o.demo and s.actif order by s.id limit 1`;
  if (!r.count) throw new Refus("Cet établissement n’est pas une démonstration.");
  return jeton;
}

export async function borneDuJeton(jeton: string | undefined) {
  if (!jeton) return undefined;
  const [b] = await sql<Borne[]>`
    update bornes b set vu_a = now() from sites s join organisations o on o.id = s.organisation_id
    where b.empreinte = ${empreinte(jeton)} and s.id = b.site_id and s.actif and o.actif returning b.id, b.nom, b.site_id`;
  return b;
}
