import type postgres from "postgres";
import type { TransactionSql } from "postgres";
import { sql } from "./db.ts";
import { slugifier } from "./domaine/texte.ts";
import type { Horaires } from "./domaine/horaires.ts";
import type { Brut } from "./catalogue.ts";
import { TYPES_LIVRES, type DemarcheModele, type Modele } from "./reglages.ts";

export const json = (v: unknown) => sql.json(v as postgres.JSONValue);

export async function installerTypes() {
  for (const t of TYPES_LIVRES) {
    await sql`insert into types_etablissement (nom, description, modele)
      values (${t.nom}, ${t.description}, ${json(t.modele)}) on conflict (nom) do nothing`;
  }
}

async function slugLibre(base: string, pris: (s: string) => Promise<boolean>) {
  const racine = slugifier(base) || "site";
  for (let i = 1; ; i++) {
    const s = i === 1 ? racine : `${racine}-${i}`;
    if (!(await pris(s))) return s;
  }
}

export async function noter(organisationId: number | null, auteur: string, action: string) {
  await sql`insert into journal (organisation_id, auteur, action) values (${organisationId}, ${auteur}, ${action})`;
}

async function remplirSite(tx: TransactionSql, siteId: number, m: Modele) {
  const ids = new Map<string, number>();
  for (const s of m.services) {
    const [r] = await tx<{ id: number }[]>`
      insert into services (site_id, nom, lettre, duree_min, rdv_places) values (${siteId}, ${s.nom}, ${s.lettre}, ${s.duree}, ${s.rdv ?? null}) returning id`;
    ids.set(s.lettre, r!.id);
  }
  for (const [rang, d] of m.demarches.entries()) {
    await tx`insert into demarches (site_id, nom, description, pieces, etapes, rang, icone, prix, horaires, champs, borne, limite_jour, rdv)
      values (${siteId}, ${d.nom}, ${d.description}, ${json(d.pieces)}, ${d.etapes.map((e) => ids.get(e)!)}, ${rang + 1}, ${d.icone ?? ""}, ${d.prix ?? ""},
        ${d.horaires ? json(d.horaires) : null}, ${json(d.champs ?? [])}, ${d.borne ?? true}, ${d.limite ?? null}, ${d.rdv ?? true})`;
  }
  for (const [rang, g] of m.guichets.entries()) await tx`insert into guichets (site_id, nom, rang) values (${siteId}, ${g}, ${rang + 1})`;
}

export async function creerSite(organisationId: number, nom: string, adresse: string, m: Modele, reglages: Brut = {}) {
  return sql.begin(async (tx) => {
    const slug = await slugLibre(nom, async (s) =>
      (await tx`select 1 from sites where organisation_id = ${organisationId} and slug = ${s}`).length > 0);
    const [s] = await tx<{ id: number }[]>`
      insert into sites (organisation_id, slug, nom, adresse, horaires, rdv_horaires, reglages)
      values (${organisationId}, ${slug}, ${nom}, ${adresse}, ${json(m.horaires)}, ${m.rdvHoraires ? json(m.rdvHoraires) : null}, ${json(reglages)}) returning id`;
    await remplirSite(tx, s!.id, m);
    return { id: s!.id, slug };
  });
}

export async function creerOrganisation(nom: string, typeId: number, demo = false, ephemere = false) {
  const [t] = await sql<{ nom: string; modele: Modele }[]>`select nom, modele from types_etablissement where id = ${typeId}`;
  if (!t) return null;
  const slug = await slugLibre(nom, async (s) => (await sql`select 1 from organisations where slug = ${s}`).length > 0);
  const [o] = await sql<{ id: number }[]>`
    insert into organisations (slug, nom, type_nom, base, reglages, demo, ephemere)
    values (${slug}, ${nom}, ${t.nom}, ${json(t.modele.reglages)}, '{}', ${demo}, ${ephemere}) returning id`;
  return { id: o!.id, slug, modele: t.modele };
}

/** Photographie d'un site réel, réutilisable pour un nouveau site ou comme nouveau type d'établissement. */
export async function modeleDepuisSite(siteId: number): Promise<Modele | null> {
  const [s] = await sql<{ horaires: Horaires; rdv_horaires: Horaires | null; reglages: Brut }[]>`
    select s.horaires, s.rdv_horaires, o.base || o.reglages || s.reglages as reglages from sites s join organisations o on o.id = s.organisation_id where s.id = ${siteId}`;
  if (!s) return null;
  const services = await sql<{ id: number; nom: string; lettre: string; duree: number; rdv: number | null }[]>`
    select id, nom, lettre, duree_min as duree, rdv_places as rdv from services where site_id = ${siteId} and actif order by lettre`;
  const lettres = new Map(services.map((x) => [x.id, x.lettre]));
  const demarches = await sql<(Omit<DemarcheModele, "etapes"> & { etapes: number[] })[]>`
    select nom, description, pieces, etapes, icone, prix, horaires, champs, borne, limite_jour as limite, rdv
    from demarches where site_id = ${siteId} and actif order by rang, id`;
  const guichets = await sql<{ nom: string }[]>`select nom from guichets where site_id = ${siteId} and actif order by rang, id`;
  return {
    reglages: s.reglages,
    horaires: s.horaires,
    rdvHoraires: s.rdv_horaires,
    services: services.map(({ nom, lettre, duree, rdv }) => ({ nom, lettre, duree, rdv })),
    demarches: demarches
      .filter((d) => d.etapes.every((e) => lettres.has(e)))
      .map((d) => ({ ...d, etapes: d.etapes.map((e) => lettres.get(e)!) })),
    guichets: guichets.map((g) => g.nom),
  };
}
