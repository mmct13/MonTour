export type Role = "super" | "admin" | "responsable" | "agent";
export type Utilisateur = {
  id: number; nom: string; identifiant: string; role: Role;
  organisation_id: number | null; site_id: number | null; org_slug: string | null; site_slug: string | null;
};

/** Vrai si l'utilisateur peut régler cette organisation (et ce site, s'il est précisé). */
export function peutRegler(u: Utilisateur, organisationId: number, siteId?: number) {
  if (u.role === "super") return true;
  if (u.organisation_id !== organisationId) return false;
  if (u.role === "admin") return true;
  return u.role === "responsable" && siteId !== undefined && u.site_id === siteId;
}
