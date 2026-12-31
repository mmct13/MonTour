"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Retour } from "@/composants/formulaire.tsx";
import { annulerTicket, donnerAvis, prendreTicket, Refus, revenir } from "@/lib/file.ts";
import { abonnementValide, abonner } from "@/lib/notifications.ts";
import { enHttps } from "@/lib/session.ts";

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
    jeton = await prendreTicket(id, String(f.get("priorite") ?? "") || null, appareil);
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

export async function abonnerTicket(jeton: string, a: unknown) {
  if (typeof jeton !== "string" || !/^[0-9a-f-]{36}$/i.test(jeton) || !abonnementValide(a)) return false;
  return abonner(jeton, a);
}
