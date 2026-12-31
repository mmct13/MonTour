import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { langues, voixDe } from "./langues.ts";
import { enHttps } from "./session.ts";
import type { Site } from "./sites.ts";

export const COOKIE_LANGUE = "mt_langue";

const APPAREIL = "mt_appareil";
export const lireAppareil = async () => (await cookies()).get(APPAREIL)?.value;

/** Numéro au hasard gardé par le téléphone, pour retrouver ce qu'il a pris. Prolongé quand il le faut, jamais raccourci. */
export async function marquerAppareil(jours: number) {
  const c = await cookies(), connu = c.get(APPAREIL)?.value, appareil = connu ?? randomUUID();
  if (!connu || jours > 1) c.set(APPAREIL, appareil, { httpOnly: true, sameSite: "lax", secure: await enHttps(), path: "/", maxAge: jours * 86_400 });
  return appareil;
}

/** La voix de l'établissement, dans la langue choisie par le visiteur. */
export async function visiteur(s: Site) {
  const liste = s.o["module.langues"] ? (await langues(s.organisation_id)).map(({ id, nom, code }) => ({ id, nom, code })) : [];
  const choisie = Number((await cookies()).get(COOKIE_LANGUE)?.value);
  const langue = liste.find((l) => l.id === choisie) ?? null;
  return { v: await voixDe(s, langue?.id), langues: liste, langue };
}
