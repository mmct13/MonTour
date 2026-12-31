import { cookies } from "next/headers";
import { langues, voixDe } from "./langues.ts";
import type { Site } from "./sites.ts";

export const COOKIE_LANGUE = "mt_langue";

/** La voix de l'établissement, dans la langue choisie par le visiteur. */
export async function visiteur(s: Site) {
  const liste = s.o["module.langues"] ? (await langues(s.organisation_id)).map(({ id, nom, code }) => ({ id, nom, code })) : [];
  const choisie = Number((await cookies()).get(COOKIE_LANGUE)?.value);
  const langue = liste.find((l) => l.id === choisie) ?? null;
  return { v: await voixDe(s, langue?.id), langues: liste, langue };
}
