"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Retour } from "@/composants/formulaire.tsx";
import { sql } from "@/lib/db.ts";
import { lireTicket, Refus, siteParId, trouverSite } from "@/lib/file.ts";
import { abonnementValide, abonnerRdv } from "@/lib/notifications.ts";
import { annulerRdv, arriver, deplacerRdv, lireRdv, reserver, trouverRdv } from "@/lib/rendezvous.ts";
import { exiger } from "@/lib/session.ts";
import { COOKIE_LANGUE, marquerAppareil } from "@/lib/visiteur.ts";

async function essayer(agir: () => Promise<string | null>): Promise<Retour> {
  let suite: string | null;
  try {
    suite = await agir();
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
  if (suite) redirect(suite);
  return null;
}
const mot = (f: FormData, nom: string) => String(f.get(nom) ?? "");

/** Réserve un créneau, ou y déplace le rendez-vous `de`. */
export async function choisirCreneau(_: Retour, f: FormData): Promise<Retour> {
  return essayer(async () => {
    const id = Number(mot(f, "demarche")), jour = mot(f, "jour"), heure = mot(f, "heure"), de = mot(f, "de");
    if (!Number.isSafeInteger(id) || !jour || !heure) throw new Refus("Choisissez un jour et une heure.");
    if (de) {
      await deplacerRdv(de, jour, heure);
      return `/rendez-vous/${de}`;
    }
    const jeton = await reserver(id, jour, heure, { priorite: mot(f, "priorite") || null, appareil: await marquerAppareil(200), langue: Number((await cookies()).get(COOKIE_LANGUE)?.value) || null });
    return `/rendez-vous/${jeton}`;
  });
}

export const annulerRendezVous = async (_: Retour, f: FormData) => essayer(async () => { await annulerRdv(mot(f, "jeton")); revalidatePath("/rendez-vous/[jeton]", "page"); return null; });

export async function confirmerArrivee(_: Retour, f: FormData): Promise<Retour> {
  return essayer(async () => {
    const jeton = mot(f, "jeton"), r = await lireRdv(jeton);
    r?.champs.forEach((c, i) => { if (c.requis && !mot(f, `info${i}`).trim()) throw new Refus(`Renseignez « ${c.libelle} ».`); });
    return `/ticket/${await arriver(jeton, { canal: "mobile", appareil: await marquerAppareil(1), infos: [0, 1, 2, 3, 4].map((i) => mot(f, `info${i}`)) })}`;
  });
}

export async function retrouverRendezVous(_: Retour, f: FormData): Promise<Retour> {
  return essayer(async () => {
    const s = await trouverSite(mot(f, "org"), mot(f, "site"));
    if (!s) throw new Refus("Ce site n’est plus ouvert.");
    const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
    return `/rendez-vous/${await trouverRdv(s, mot(f, "code"), `tel:${ip}`, Number((await cookies()).get(COOKIE_LANGUE)?.value) || null)}`;
  });
}

export async function abonnerRendezVous(jeton: string, a: unknown) {
  if (typeof jeton !== "string" || !/^[0-9a-f-]{36}$/i.test(jeton) || !abonnementValide(a)) return false;
  return abonnerRdv(jeton, a);
}

/* ---------- Agents ---------- */

export type Arrivee = { erreur?: string; jeton?: string; numero?: string } | null;

/** Confirme l'arrivée d'une personne, choisie dans la liste ou par son code. */
export async function accueillir(_: Arrivee, f: FormData): Promise<Arrivee> {
  const u = await exiger("agent");
  try {
    const s = (await siteParId(u.site_id!))!;
    const choisi = mot(f, "jeton");
    const jeton = choisi || (await trouverRdv(s, mot(f, "code"), `agent:${u.id}`));
    if (choisi && (await lireRdv(jeton))?.site_id !== s.id) throw new Refus("Ce rendez-vous n’est pas sur votre site.");
    const ticket = await arriver(jeton, { canal: "accueil" });
    return { jeton: ticket, numero: (await lireTicket(ticket))!.numero };
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}

export async function reserverPourQuelquun(_: Retour, f: FormData): Promise<Retour> {
  const u = await exiger("agent");
  return essayer(async () => {
    const id = Number(mot(f, "demarche"));
    const [d] = Number.isSafeInteger(id) ? await sql`select 1 from demarches where id = ${id} and site_id = ${u.site_id}` : [];
    if (!d || !(await siteParId(u.site_id!))?.o["agent.rdv"]) throw new Refus("Votre établissement n’a pas ouvert cette action.");
    if (!mot(f, "heure")) throw new Refus("Choisissez une heure.");
    return `/agent/rendez-vous?pris=${await reserver(id, mot(f, "jour"), mot(f, "heure"), { priorite: mot(f, "priorite") || null, canal: "accueil" })}`;
  });
}
