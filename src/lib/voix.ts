import { CATALOGUE, resoudre, type CleTexte, type Options } from "./catalogue.ts";

type Vars = Record<string, string | number>;
export type Traductions = Record<string, string>;

export function remplir(modele: string, vars: Vars = {}) {
  return modele.replace(/\{(\w+)\}/g, (tout, nom: string) => (nom in vars ? String(vars[nom]) : tout));
}

/** Ce que l'usager lit et entend, dans sa langue. */
export function creerVoix(o: Options, traductions: Traductions = {}, produit = "Mon Tour") {
  const commun = { produit, usager: o["mot.usager"], usagers: o["mot.usagers"], guichet: o["mot.guichet"] };
  /** Un texte du catalogue. Une traduction absente laisse le texte d'origine. */
  const t = (cle: CleTexte, vars?: Vars) => remplir(traductions[cle] || o[cle], { ...commun, ...vars });
  /** Un nom saisi par l'administration : démarche, service, pièce… */
  const d = (brut: string) => traductions[`=${brut}`] || brut;
  const avant = (n: number) => t(n > 1 ? "ticket.avant" : "ticket.avant.un", { n });
  const attente = (minutes: number | null) => { const a = lireAttente(minutes); return t(a.cle, a.vars); };
  const horaire = (e: { cle: CleTexte; vars: Vars; jour?: number }) =>
    t(e.cle, e.jour === undefined ? e.vars : { ...e.vars, jour: t("horaire.jours").split(",")[e.jour]?.trim() ?? "" });
  return { o, t, d, avant, attente, horaire };
}
export type Voix = ReturnType<typeof creerVoix>;

/** Une fourchette honnête plutôt qu'une fausse précision. */
function lireAttente(minutes: number | null): { cle: CleTexte; vars?: Vars } {
  if (minutes === null) return { cle: "attente.aucun" };
  if (minutes < 3) return { cle: "attente.moins" };
  if (minutes < 60) {
    const a = Math.max(5, Math.floor((minutes * 0.85) / 5) * 5);
    return { cle: "attente.entre", vars: { a, b: Math.max(a + 5, Math.ceil((minutes * 1.2) / 5) * 5) } };
  }
  const quarts = Math.round(minutes / 15), m = (quarts % 4) * 15;
  return { cle: "attente.environ", vars: { duree: `${Math.floor(quarts / 4)} h${m ? ` ${m}` : ""}` } };
}

/** Voix d'origine, pour les écrans internes. */
export const VOIX = creerVoix(resoudre());

export const CLES_TEXTE = (Object.keys(CATALOGUE) as CleTexte[]).filter((c) => { const d = CATALOGUE[c]; return d.type === "texte" && !d.fixe; });
