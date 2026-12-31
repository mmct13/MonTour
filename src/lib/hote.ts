import { headers } from "next/headers";
import { adresseDe, orgDeLHote } from "./domaine/adresse.ts";

export const orgImposee = async () => orgDeLHote((await headers()).get("host"));

export async function adressePublique(org: string) {
  const h = await headers();
  return adresseDe(org, h.get("host"), h.get("x-forwarded-proto") === "https");
}
