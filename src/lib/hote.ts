import { headers } from "next/headers";
import { ADRESSE_UNIQUE, adresseDe, orgDeLHote } from "./domaine/adresse.ts";

export const orgImposee = async () => orgDeLHote((await headers()).get("host"));

/** La page des usagers d'une organisation, à donner au public. */
export const pagePublique = async (org: string) => `${await adressePublique(org)}${ADRESSE_UNIQUE ? `/lieu/${org}` : ""}`;

/** L'identifiant à saisir : sans sous-domaine, il faut préciser l'organisation. */
export const identifiantComplet = (identifiant: string, org: string) => (ADRESSE_UNIQUE ? `${identifiant}@${org}` : identifiant);

export async function adressePublique(org: string) {
  const h = await headers();
  return adresseDe(org, h.get("host"), h.get("x-forwarded-proto") === "https");
}
