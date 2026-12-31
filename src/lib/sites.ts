import { resoudre, type Brut, type Options } from "./catalogue.ts";
import { sql, type Requete } from "./db.ts";
import type { Horaires } from "./domaine/horaires.ts";

/** Erreur prévue, dont le message peut être montré tel quel. */
export class Refus extends Error {}

/** `o` : les réglages qui s'appliquent ici, type, organisation puis site. */
export type Site = {
  id: number; organisation_id: number; slug: string; nom: string; adresse: string;
  horaires: Horaires; rdv_horaires: Horaires | null; fermetures: string[]; actif: boolean; reglages: Brut; org_reglages: Brut; base: Brut;
  org_slug: string; org_nom: string; type_nom: string; logo: string | null; image_v: string | null; demo: boolean; o: Options;
};

const COLONNES = sql`
  s.id, s.organisation_id, s.slug, s.nom, s.adresse, s.horaires, s.rdv_horaires, s.fermetures, s.actif, s.reglages,
  o.slug as org_slug, o.nom as org_nom, o.type_nom, o.base, o.reglages as org_reglages, o.logo, o.image_v, o.demo`;

const habiller = (l: Omit<Site, "o">[]): Site[] => l.map((s) => ({ ...s, o: resoudre(s.base, s.org_reglages, s.reglages) }));

export async function trouverSite(org: string, site: string) {
  return habiller(await sql<Site[]>`
    select ${COLONNES} from sites s join organisations o on o.id = s.organisation_id
    where o.slug = ${org} and s.slug = ${site} and s.actif and o.actif`)[0];
}

export async function siteParId(id: number, q: Requete = sql) {
  return habiller(await q<Site[]>`
    select ${COLONNES} from sites s join organisations o on o.id = s.organisation_id where s.id = ${id}`)[0];
}

export async function listerSites(org?: string) {
  return habiller(await sql<Site[]>`
    select ${COLONNES} from sites s join organisations o on o.id = s.organisation_id
    where s.actif and o.actif ${org ? sql`and o.slug = ${org}` : sql``} order by o.nom, s.nom`);
}

export async function optionsOrganisation(id: number | null) {
  const [l] = id ? await sql<{ base: Brut; reglages: Brut }[]>`select base, reglages from organisations where id = ${id}` : [];
  return resoudre(l?.base ?? {}, l?.reglages ?? {});
}
