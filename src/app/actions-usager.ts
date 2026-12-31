"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Retour } from "@/composants/formulaire.tsx";
import { annulerTicket, commenter, donnerAvis, prendreTicket, Refus, revenir } from "@/lib/file.ts";
import { abonnementValide, abonner } from "@/lib/notifications.ts";
import { enHttps } from "@/lib/session.ts";
import { COOKIE_LANGUE } from "@/lib/visiteur.ts";

const APPAREIL = "mt_appareil";

export async function prendre(_: Retour, f: FormData): Promise<Retour> {
  const c = await cookies();
  let appareil = c.get(APPAREIL)?.value;
  if (!appareil) {
    appareil = randomUUID();
    c.set(APPAREIL, appareil, { httpOnly: true, sameSite: "lax", secure: await enHttps(), path: "/", maxAge: 86_400 });
  }
  let jeton: string;
  try {
    const id = Number(f.get("demarche"));
    if (!Number.isSafeInteger(id)) throw new Refus("Cette démarche n’est plus proposée.");
    jeton = await prendreTicket(id, {
      priorite: String(f.get("priorite") ?? "") || null, appareil, langue: Number(c.get(COOKIE_LANGUE)?.value) || null,
      infos: [0, 1, 2, 3, 4].map((i) => String(f.get(`info${i}`) ?? "")),
    });
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
  redirect(`/ticket/${jeton}`);
}

export async function annuler(_: Retour, f: FormData): Promise<Retour> {
  await annulerTicket(String(f.get("jeton")));
  return null;
}

export async function reprendre(_: Retour, f: FormData): Promise<Retour> {
  try {
    await revenir(String(f.get("jeton")));
    return null;
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}

export async function noterVisite(_: Retour, f: FormData): Promise<Retour> {
  try {
    await donnerAvis(String(f.get("jeton")), Number(f.get("note")));
    revalidatePath("/ticket/[jeton]", "page");
    return null;
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}

export async function commenterVisite(_: Retour, f: FormData): Promise<Retour> {
  try {
    await commenter(String(f.get("jeton")), String(f.get("commentaire") ?? ""));
    revalidatePath("/ticket/[jeton]", "page");
    return null;
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}

export async function choisirLangue(f: FormData) {
  const id = Number(f.get("langue"));
  const c = await cookies();
  if (id && Number.isSafeInteger(id)) c.set(COOKIE_LANGUE, String(id), { httpOnly: true, sameSite: "lax", secure: await enHttps(), path: "/", maxAge: 30 * 86_400 });
  else c.delete(COOKIE_LANGUE);
}

export async function abonnerTicket(jeton: string, a: unknown) {
  if (typeof jeton !== "string" || !/^[0-9a-f-]{36}$/i.test(jeton) || !abonnementValide(a)) return false;
  return abonner(jeton, a);
}
