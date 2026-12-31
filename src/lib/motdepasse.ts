import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriver = promisify(scrypt) as (m: string, s: Buffer, n: number) => Promise<Buffer>;

export async function hacher(motDePasse: string) {
  const sel = randomBytes(16);
  return `${sel.toString("hex")}:${(await deriver(motDePasse, sel, 32)).toString("hex")}`;
}

export async function verifier(motDePasse: string, hash: string) {
  const [sel = "", attendu = ""] = hash.split(":");
  const obtenu = await deriver(motDePasse, Buffer.from(sel, "hex"), 32);
  const cible = Buffer.from(attendu, "hex");
  return cible.length === obtenu.length && timingSafeEqual(cible, obtenu);
}

/** Mot de passe provisoire facile à dicter, sans caractères ambigus. */
export function motDePasseProvisoire() {
  const c = "abcdefghjkmnpqrstuvwxyz23456789";
  const bloc = () => Array.from({ length: 4 }, () => c[randomInt(c.length)]).join("");
  return `${bloc()}-${bloc()}-${bloc()}`;
}
