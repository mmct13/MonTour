import { installerTypes } from "./admin.ts";
import { sql } from "./db.ts";
import { animerDemo, completerHistorique, enDemo, installerDemo } from "./demo.ts";
import { hacher, motDePasseProvisoire } from "./motdepasse.ts";
import { envoyer, preparerRappels } from "./notifications.ts";
import { purger } from "./plateforme.ts";
import { migrer } from "./schema.ts";

export async function demarrer() {
  await migrer();
  await installerTypes();
  await premierCompte();
  await purger();
  const g = globalThis as unknown as { __purge?: NodeJS.Timeout; __rappels?: NodeJS.Timeout };
  clearInterval(g.__purge);
  clearInterval(g.__rappels);
  g.__rappels = setInterval(() => void preparerRappels().then(envoyer).catch((e) => console.error("[rappels]", e)), 60_000);
  g.__purge = setInterval(() => void purger().catch((e) => console.error("[purge]", e)), 3_600_000);
  if (enDemo()) {
    await installerDemo();
    await completerHistorique();
    animerDemo();
  }
}

async function premierCompte() {
  if ((await sql`select 1 from utilisateurs where role = 'super' and identifiant <> 'super.demo' limit 1`).length) return;
  const fourni = process.env.ADMIN_MOT_DE_PASSE;
  if (!fourni && enDemo()) return;
  const identifiant = process.env.ADMIN_IDENTIFIANT || "super";
  const mdp = fourni || motDePasseProvisoire();
  await sql`insert into utilisateurs (identifiant, nom, hash, role)
    values (${identifiant}, 'Super-administrateur', ${await hacher(mdp)}, 'super') on conflict do nothing`;
  if (!fourni) console.log(`\n  Premier compte créé.\n  Identifiant : ${identifiant}\n  Mot de passe provisoire : ${mdp}\n  Changez-le dans « Mon compte ».\n`);
}
