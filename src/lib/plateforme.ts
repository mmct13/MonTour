import { sql, type Requete } from "./db.ts";
import { resoudrePlateforme, type Brut, type Plateforme } from "./catalogue.ts";
import { definirFuseau } from "./domaine/horaires.ts";

export async function lirePlateforme(q: Requete = sql): Promise<Plateforme & { logo: string | null }> {
  const l = await q<{ cle: string; valeur: unknown }[]>`select cle, valeur from parametres where cle in ('plateforme', 'logo')`;
  const lire = (cle: string) => l.find((x) => x.cle === cle)?.valeur;
  const p = resoudrePlateforme((lire("plateforme") ?? {}) as Brut);
  definirFuseau(p.fuseau);
  return { ...p, logo: (lire("logo") as string | undefined) ?? null };
}

/** Efface ce qui n'a plus de raison d'être gardé. */
export async function purger() {
  const { conservation } = await lirePlateforme();
  await sql`update tickets set infos = null where infos is not null and jour < jour_local()`;
  await sql`update rendezvous set appareil = null where appareil is not null and jour < jour_local()`;
  await sql`delete from abonnements_rdv a using rendezvous r where r.id = a.rendezvous_id and (r.statut <> 'pris' or r.jour < jour_local())`;
  if (conservation) {
    await sql`delete from tickets where jour < jour_local() - ${conservation}::int`;
    await sql`delete from rendezvous where jour < jour_local() - ${conservation}::int`;
  }
}
