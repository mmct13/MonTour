/** Chaque organisation a son adresse : <organisation>.<DOMAINE>. */
export const DOMAINE = process.env.DOMAINE || "localhost";

/** L'organisation imposée par l'adresse visitée, ou null sur l'adresse principale. */
export function orgDeLHote(hote: string | null, domaine = DOMAINE): string | null {
  const nom = (hote ?? "").toLowerCase().replace(/:\d+$/, "");
  if (!nom.endsWith(`.${domaine}`)) return null;
  const sous = nom.slice(0, -domaine.length - 1);
  return sous === "www" ? null : sous;
}

/** Vrai si cette page ne doit pas exister à l'adresse d'une organisation. */
export function horsDeChezElle(chemin: string, org: string) {
  const [, espace, slug] = chemin.split("/");
  if (espace === "super") return true;
  if (["lieu", "ecran", "admin"].includes(espace ?? "")) {
    let s = slug ?? "";
    try { s = decodeURIComponent(s); } catch { return true; }
    return s !== org;
  }
  return false;
}

/** Vrai si l'hébergeur ne permet pas de sous-domaines : tous les clients partagent la même adresse. */
export const ADRESSE_UNIQUE = process.env.ADRESSE_UNIQUE === "1";

export function adresseDe(org: string, hote: string | null, https: boolean, unique = ADRESSE_UNIQUE) {
  if (unique) return `${https ? "https" : "http"}://${hote ?? DOMAINE}`;
  const port = /:\d+$/.exec(hote ?? "")?.[0] ?? "";
  return `${https ? "https" : "http"}://${org}.${DOMAINE}${port}`;
}
