"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Retour } from "@/composants/formulaire.tsx";
import { activerBorne, activerBorneDemo, borneDuJeton } from "@/lib/bornes.ts";
import { enDemo } from "@/lib/demo.ts";
import { sql } from "@/lib/db.ts";
import { lireTicket, prendreTicket, Refus } from "@/lib/file.ts";
import { orgImposee } from "@/lib/hote.ts";
import { enHttps } from "@/lib/session.ts";

const COOKIE = "mt_borne";

export async function activer(_: Retour, f: FormData): Promise<Retour> {
  let jeton: string;
  try {
    const demo = String(f.get("demo") ?? "");
    const org = await orgImposee();
    if (demo && (!enDemo() || (org && org !== demo))) throw new Refus("La démonstration n’est pas disponible ici.");
    jeton = demo ? await activerBorneDemo(demo) : await activerBorne(String(f.get("code") ?? ""), org);
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
  (await cookies()).set(COOKIE, jeton, { httpOnly: true, sameSite: "strict", secure: await enHttps(), path: "/borne", maxAge: 365 * 86_400 });
  redirect("/borne");
}

export type TicketBorne = { jeton: string; numero: string } | { erreur: string };

export async function prendreALaBorne(demarche: number, priorite: string | null, langue: number | null): Promise<TicketBorne> {
  const b = await borneDuJeton((await cookies()).get(COOKIE)?.value);
  if (!b) return { erreur: "Cette borne n’est plus activée. Adressez-vous à l’accueil." };
  const [d] = Number.isSafeInteger(demarche) ? await sql`select 1 from demarches where id = ${demarche} and site_id = ${b.site_id}` : [];
  if (!d) return { erreur: "Cette démarche n’est plus proposée." };
  try {
    const jeton = await prendreTicket(demarche, { priorite: typeof priorite === "string" ? priorite : null, canal: "borne", langue: Number.isSafeInteger(langue) ? langue : null });
    return { jeton, numero: (await lireTicket(jeton))!.numero };
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}
