import { modeleDepuisSite } from "./admin.ts";
import { CATALOGUE, CLES, GROUPES, PLATEFORME, resoudre, resoudrePlateforme, type Brut, type Cle, type Def, type Options } from "./catalogue.ts";
import { sql } from "./db.ts";
import type { Modele } from "./reglages.ts";
import { peutRegler, type Utilisateur } from "./droits.ts";
import { siteParId } from "./sites.ts";

/** Ce qu'on règle : la plateforme, un type d'établissement, une organisation ou un site. */
export type Cible = { quoi: "plateforme" | "type" | "org" | "site"; id: number };
export const ecrireCible = (c: Cible) => `${c.quoi}:${c.id}`;
export function lireCible(v: unknown): Cible | null {
  const m = /^(plateforme|type|org|site):(\d+)$/.exec(String(v));
  return m ? { quoi: m[1] as Cible["quoi"], id: Number(m[2]) } : null;
}

export type Contexte = {
  cible: Cible;
  /** Écarts enregistrés à ce niveau, et valeurs qui s'appliqueraient sans eux. */
  couche: Brut; herite: Brut;
  /** D'où viennent les valeurs héritées. */
  origine: string;
  organisation: number | null;
  /** De quoi dessiner un aperçu. */
  exemple: { nom: string; site: string; slug: string; logo: string | null; image_v: string | null; modele: Modele | null };
};

/** Renvoie undefined si la personne n'a pas le droit de régler cette cible. */
export async function ouvrirCible(u: Utilisateur, cible: Cible): Promise<Contexte | undefined> {
  if (cible.quoi === "plateforme" || cible.quoi === "type") {
    if (u.role !== "super") return undefined;
    if (cible.quoi === "plateforme") {
      const [p] = await sql<{ valeur: Brut }[]>`select valeur from parametres where cle = 'plateforme'`;
      return { cible: { quoi: "plateforme", id: 0 }, couche: p?.valeur ?? {}, herite: resoudrePlateforme({}), origine: "d’origine", organisation: null,
        exemple: { nom: "", site: "", slug: "", logo: null, image_v: null, modele: null } };
    }
    const [t] = await sql<{ nom: string; modele: Modele }[]>`select nom, modele from types_etablissement where id = ${cible.id}`;
    return t && { cible, couche: t.modele.reglages, herite: resoudre(), origine: "d’origine", organisation: null,
      exemple: { nom: t.nom, site: "Siège", slug: "exemple", logo: null, image_v: null, modele: t.modele } };
  }
  if (cible.quoi === "site") {
    const s = await siteParId(cible.id);
    if (!s || !peutRegler(u, s.organisation_id, s.id) || (u.role === "responsable" && !s.o["droits.reglages"])) return undefined;
    return { cible, couche: s.reglages, herite: resoudre(s.base, s.org_reglages), origine: "de l’organisation", organisation: s.organisation_id,
      exemple: { nom: s.org_nom, site: s.nom, slug: s.org_slug, logo: s.logo, image_v: s.image_v, modele: await modeleDepuisSite(s.id) } };
  }
  const [o] = await sql<{ nom: string; slug: string; type_nom: string; base: Brut; reglages: Brut; logo: string | null; image_v: string | null; site: number | null; site_nom: string | null }[]>`
    select o.nom, o.slug, o.type_nom, o.base, o.reglages, o.logo, o.image_v, s.id as site, s.nom as site_nom from organisations o
    left join lateral (select id, nom from sites where organisation_id = o.id order by actif desc, id limit 1) s on true where o.id = ${cible.id}`;
  if (!o || u.role === "responsable" || !peutRegler(u, cible.id)) return undefined;
  return { cible, couche: o.reglages, herite: resoudre(o.base), origine: "d’origine", organisation: cible.id,
    exemple: { nom: o.nom, site: o.site_nom ?? "", slug: o.slug, logo: o.logo, image_v: o.image_v, modele: o.site ? await modeleDepuisSite(o.site) : null } };
}

const MODULE: Partial<Record<string, Cle>> = {
  borne: "module.borne", impression: "module.impression", notif: "module.notifications", avis: "module.avis", stats: "module.statistiques", rdv: "module.rendezvous",
};

/** Réglages visibles et modifiables par cette personne, à ce niveau. */
export function reglables(u: Pick<Utilisateur, "role">, c: Pick<Contexte, "cible" | "couche" | "herite">): [string, Def][] {
  if (c.cible.quoi === "plateforme") return Object.entries(PLATEFORME);
  const o = { ...c.herite, ...c.couche } as Options;
  return CLES.map((cle): [string, Def] => [cle, CATALOGUE[cle]]).filter(([, d]) => {
    const ouvert = MODULE[d.groupe];
    return (!d.reserve || u.role === "super") && (!d.org || c.cible.quoi !== "site") && (c.cible.quoi === "type" || !ouvert || o[ouvert]);
  });
}

export function groupesDe(defs: [string, Def][]) {
  return GROUPES.map((g) => ({ ...g, defs: defs.filter(([, d]) => d.groupe === g.cle) })).filter((g) => g.defs.length);
}
