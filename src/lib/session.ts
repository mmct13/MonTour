import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { lireIdentifiant, trouverCompte } from "./comptes.ts";
import { sql } from "./db.ts";
import { enDemo } from "./demo.ts";
import { orgImposee } from "./hote.ts";
import { hacher, verifier } from "./motdepasse.ts";

export type Role = "super" | "admin" | "responsable" | "agent";
export type Utilisateur = {
  id: number; nom: string; identifiant: string; role: Role;
  organisation_id: number | null; site_id: number | null; org_slug: string | null; site_slug: string | null;
};

const COOKIE = "mt_session";
const DUREE_H = 12;
const empreinte = (j: string) => createHash("sha256").update(j).digest("hex");

export const enHttps = async () => (await headers()).get("x-forwarded-proto") === "https";

const essais = new Map<string, { n: number; jusqua: number }>();
let leurre: Promise<string> | undefined;

/** Renvoie un message d'erreur, ou null si la connexion a réussi. */
export async function connecter(identifiant: string, motDePasse: string): Promise<string | null> {
  const demande = lireIdentifiant(identifiant, await orgImposee());
  const cle = `${demande.org ?? ""}/${demande.identifiant}`;
  const e = essais.get(cle);
  if (e && e.n >= 6 && e.jusqua > Date.now()) return "Trop d’essais. Réessayez dans 5 minutes.";

  const u = demande.valide ? await trouverCompte(demande.identifiant, demande.org, enDemo()) : undefined;
  // On calcule toujours une empreinte, pour ne pas révéler si l'identifiant existe.
  const ok = await verifier(motDePasse, u?.hash ?? (await (leurre ??= hacher("leurre"))));
  if (!u || !ok) {
    if (essais.size > 5000) essais.clear();
    essais.set(cle, { n: (e && e.jusqua > Date.now() ? e.n : 0) + 1, jusqua: Date.now() + 5 * 60_000 });
    return "Identifiant ou mot de passe incorrect.";
  }
  essais.delete(cle);
  const jeton = randomBytes(32).toString("base64url");
  await sql`delete from sessions where expire_a < now()`;
  await sql`insert into sessions (empreinte, utilisateur_id, expire_a)
    values (${empreinte(jeton)}, ${u.id}, now() + make_interval(hours => ${DUREE_H}))`;
  (await cookies()).set(COOKIE, jeton, {
    httpOnly: true, sameSite: "lax", secure: await enHttps(), path: "/", maxAge: DUREE_H * 3600,
  });
  return null;
}

export async function deconnecter() {
  const c = await cookies();
  const jeton = c.get(COOKIE)?.value;
  if (jeton) await sql`delete from sessions where empreinte = ${empreinte(jeton)}`;
  c.delete(COOKIE);
}

export const utilisateur = cache(async (): Promise<Utilisateur | null> => {
  const jeton = (await cookies()).get(COOKIE)?.value;
  if (!jeton) return null;
  const [u] = await sql<Utilisateur[]>`
    select u.id, u.nom, u.identifiant, u.role, u.organisation_id, u.site_id, o.slug as org_slug, s.slug as site_slug
    from sessions x join utilisateurs u on u.id = x.utilisateur_id
    left join organisations o on o.id = u.organisation_id left join sites s on s.id = u.site_id
    where x.empreinte = ${empreinte(jeton)} and x.expire_a > now() and u.actif and coalesce(o.actif, true)`;
  return u ?? null;
});

export function accueilDe(u: Utilisateur) {
  if (u.role === "super") return "/super";
  if (u.role === "agent") return "/agent";
  return u.role === "responsable" ? `/admin/${u.org_slug}/${u.site_slug}` : `/admin/${u.org_slug}`;
}

export async function exiger(...roles: Role[]) {
  const u = await utilisateur();
  if (!u) redirect("/connexion");
  if (!roles.includes(u.role)) redirect(accueilDe(u));
  return u;
}

/** Vrai si l'utilisateur peut régler cette organisation (et ce site, s'il est précisé). */
export function peutRegler(u: Utilisateur, organisationId: number, siteId?: number) {
  if (u.role === "super") return true;
  if (u.organisation_id !== organisationId) return false;
  if (u.role === "admin") return true;
  return u.role === "responsable" && siteId !== undefined && u.site_id === siteId;
}
