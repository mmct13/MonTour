import { sql } from "./db.ts";

/** Sépare « accueil@clinique-siloe ». L'adresse visitée l'emporte ; la contredire ne mène à aucun compte. */
export function lireIdentifiant(saisie: string, orgImposee: string | null) {
  const [identifiant = "", suffixe, ...reste] = saisie.trim().toLowerCase().split("@");
  const valide = !reste.length && (!orgImposee || suffixe === undefined || suffixe === orgImposee);
  return { identifiant, org: orgImposee ?? (suffixe || null), valide };
}

/**
 * Un identifiant n'a de sens que dans une organisation. Sans organisation, seuls le super-administrateur
 * et, en démonstration, les comptes fictifs peuvent se connecter.
 */
export async function trouverCompte(identifiant: string, org: string | null, demo: boolean) {
  const [u] = await sql<{ id: number; hash: string; organisation_id: number | null }[]>`
    select u.id, u.hash, u.organisation_id from utilisateurs u left join organisations o on o.id = u.organisation_id
    where lower(u.identifiant) = ${identifiant} and u.actif and not u.automate and coalesce(o.actif, true)
      and ${org ? sql`o.slug = ${org}` : demo ? sql`(o.id is null or o.demo)` : sql`o.id is null`}
    order by u.id limit 1`;
  return u;
}
