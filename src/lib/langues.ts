import { sql, type Requete } from "./db.ts";
import { lirePlateforme } from "./plateforme.ts";
import type { Site } from "./sites.ts";
import { creerVoix, type Traductions, type Voix } from "./voix.ts";

/** Le français est la langue d'origine : il n'a pas de ligne en base. */
export type Langue = { id: number; nom: string; code: string; actif: boolean; textes: Traductions };

export async function langues(organisationId: number, toutes = false, q: Requete = sql) {
  return q<Langue[]>`select id, nom, code, actif, textes from langues
    where organisation_id = ${organisationId} ${toutes ? sql`` : sql`and actif`} order by nom`;
}

export async function voixDe(s: Pick<Site, "o" | "organisation_id">, langueId?: number | null, q: Requete = sql): Promise<Voix> {
  const [p, [l]] = await Promise.all([
    lirePlateforme(q),
    langueId && s.o["module.langues"]
      ? q<{ textes: Traductions }[]>`select textes from langues where id = ${langueId} and organisation_id = ${s.organisation_id} and actif` : [],
  ]);
  return creerVoix(s.o, l?.textes, p.nom);
}

/** Les noms saisis par l'administration et lus par les usagers, à traduire en plus des textes du catalogue. */
export async function nomsATraduire(organisationId: number, s: Pick<Site, "o">[]) {
  const [l] = await sql<{ noms: string[] }[]>`
    with sit as (select id from sites where organisation_id = ${organisationId}), d as (select * from demarches where site_id in (select id from sit) and actif)
    select array(select distinct x from (
      select nom as x from d union all select description from d union all select prix from d
      union all select jsonb_array_elements_text(pieces) from d union all select c->>'libelle' from d, jsonb_array_elements(champs) c
      union all select nom from services where site_id in (select id from sit) and actif
      union all select nom from guichets where site_id in (select id from sit) and actif) y where x <> '' order by x) as noms`;
  return [...new Set([...l!.noms, ...s.flatMap(({ o }) => [...o.priorites.map((p) => p.libelle), ...o["avis.choix"]])])];
}
