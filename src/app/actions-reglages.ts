"use server";

import { revalidatePath } from "next/cache";
import type { Retour } from "@/composants/formulaire.tsx";
import { json, noter } from "@/lib/admin.ts";
import { differences, GROUPES, refuser, type Brut, type Def, type Priorite } from "@/lib/catalogue.ts";
import { ecrireCible, lireCible, ouvrirCible, reglables } from "@/lib/cible.ts";
import { signaler, sql } from "@/lib/db.ts";
import { SUPER_DEMO } from "@/lib/demo.ts";
import { slugifier } from "@/lib/domaine/texte.ts";
import { lirePlateforme } from "@/lib/plateforme.ts";
import { exiger } from "@/lib/session.ts";

function normaliser(d: Def, v: unknown): unknown {
  if (d.type === "texte" && typeof v === "string") return v.trim();
  if (d.type === "couleur" && typeof v === "string") return v.toLowerCase();
  if ((d.type === "lignes" || d.type === "dates") && Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (d.type === "nombres" && Array.isArray(v)) return [...v].sort((a, b) => Number(a) - Number(b));
  if (d.type === "priorites" && Array.isArray(v)) {
    return (v as Priorite[]).map((p) => ({ cle: String(p?.cle || slugifier(String(p?.libelle ?? ""))), libelle: String(p?.libelle ?? "").trim(), avance: Number(p?.avance) })).filter((p) => p.libelle);
  }
  return v;
}

/** Relit les valeurs proposées : seules les clés autorisées ici sont gardées. */
async function preparer(cible: string, valeurs: Brut) {
  const u = await exiger("super", "admin", "responsable");
  const c = lireCible(cible);
  const ctx = c && (await ouvrirCible(u, c));
  if (!ctx) return { erreur: "Vous n’avez pas le droit de modifier ces réglages." };
  const propres: Brut = {};
  for (const [cle, d] of reglables(u, ctx)) {
    if (!Object.hasOwn(valeurs, cle)) continue;
    propres[cle] = normaliser(d, valeurs[cle]);
    const erreur = refuser(d, propres[cle]);
    if (erreur) return { erreur };
  }
  return { u, ctx, propres };
}

/** Garde les changements en cours pour les montrer dans l'aperçu, sans rien appliquer. */
export async function essayer(cible: string, valeurs: Brut): Promise<{ erreur?: string }> {
  const p = await preparer(cible, valeurs ?? {});
  if (p.erreur !== undefined) return { erreur: p.erreur };
  await sql`insert into brouillons (utilisateur_id, cible, valeurs) values (${p.u.id}, ${ecrireCible(p.ctx.cible)}, ${json(p.propres)})
    on conflict (utilisateur_id) do update set cible = excluded.cible, valeurs = excluded.valeurs`;
  return {};
}

export async function enregistrerReglages(cible: string, valeurs: Brut): Promise<Retour & { valeurs?: Brut }> {
  const p = await preparer(cible, valeurs ?? {});
  if (p.erreur !== undefined) return { erreur: p.erreur };
  const { u, ctx, propres } = p;
  const { quoi, id } = ctx.cible;
  const touchees = Object.keys(propres);
  if (!touchees.length) return { erreur: "Rien à enregistrer." };
  const ecarts = json(differences(propres, ctx.herite));
  if (quoi === "plateforme" && u.identifiant === SUPER_DEMO) return { erreur: "En démonstration, la plateforme est protégée." };

  // On ne remplace que les clés de ce formulaire : deux personnes peuvent régler deux choses à la fois.
  if (quoi === "plateforme") {
    await sql`insert into parametres (cle, valeur) values ('plateforme', ${ecarts})
      on conflict (cle) do update set valeur = (parametres.valeur - ${touchees}::text[]) || excluded.valeur`;
    await lirePlateforme();
  } else if (quoi === "type") {
    const r = await sql`update types_etablissement set modele = jsonb_set(modele, '{reglages}', ((modele->'reglages') - ${touchees}::text[]) || ${ecarts})
      where id = ${id} and (ephemere or ${u.identifiant !== SUPER_DEMO})`;
    if (!r.count) return { erreur: "En démonstration, les types livrés sont protégés. Créez le vôtre à partir d’un site." };
  } else {
    await sql`update ${sql(quoi === "org" ? "organisations" : "sites")} set reglages = (reglages - ${touchees}::text[]) || ${ecarts} where id = ${id}`;
    const sites = await sql<{ id: number }[]>`select id from sites where ${quoi === "org" ? sql`organisation_id` : sql`id`} = ${id}`;
    await Promise.all(sites.map((s) => signaler(sql, s.id)));
  }
  await sql`delete from brouillons where utilisateur_id = ${u.id}`;
  const d = reglables(u, ctx).find(([cle]) => cle === touchees[0])![1];
  const groupe = GROUPES.find((g) => g.cle === d.groupe)?.nom ?? "Plateforme";
  await noter(ctx.organisation, u.nom, `${quoi === "site" ? `${ctx.exemple.site} : r` : quoi === "type" ? `Type « ${ctx.exemple.nom} » : r` : "R"}églages « ${groupe} » modifiés`);
  revalidatePath("/", "layout");
  return { ok: "Réglages enregistrés.", valeurs: propres };
}
