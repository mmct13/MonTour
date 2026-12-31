/** Une base de la version précédente garde tous ses réglages. */
import assert from "node:assert/strict";
import { after, test } from "node:test";
import postgres from "postgres";

const serveur = process.env.TEST_DATABASE_URL ?? "postgres://montour:montour@127.0.0.1:5433/montour";
const base = `montour_test_migration_${process.pid}`;
const maitre = postgres(serveur, { max: 1, onnotice: () => {} });
await maitre.unsafe(`create database ${base}`);
process.env.DATABASE_URL = serveur.replace(/\/[^/]+$/, `/${base}`);
const { sql } = await import("../src/lib/db.ts");
const { migrer } = await import("../src/lib/schema.ts");
const { siteParId } = await import("../src/lib/sites.ts");

after(async () => {
  await sql.end();
  await maitre.unsafe(`drop database ${base}`);
  await maitre.end();
});

test("les anciens réglages deviennent des écarts, sans rien perdre", async () => {
  await migrer(4);
  const ancien = {
    vocabulaire: { usager: "patient", usagers: "patients", guichet: "box" }, apparence: { couleur: "#0B5C7A" },
    priorites: [{ cle: "age", libelle: "Personne âgée", avance: 30 }],
    fonctionnement: { delaiAbsent: 60, delaiRetour: 20, horsHoraires: false }, messages: { accueil: "", ecran: "Bonjour", annonce: "Ticket {numero}. {guichet}." },
  };
  const adapte = { ...ancien, fonctionnement: { delaiAbsent: 90, delaiRetour: 20, horsHoraires: true, avis: false }, messages: { ...ancien.messages, ecran: "", accueil: "Urgences au fond" } };
  await sql`insert into types_etablissement (nom, modele) values ('Clinique', ${sql.json({ reglages: ancien, services: [] })})`;
  await sql`insert into organisations (slug, nom, type_nom, reglages) values ('a', 'A', 'Clinique', ${sql.json(adapte)}), ('b', 'B', 'Disparu', ${sql.json(ancien)})`;
  await sql`insert into sites (organisation_id, slug, nom) values (1, 's', 'S'), (2, 's', 'S')`;
  await sql`insert into guichets (site_id, nom) values (1, 'Z'), (1, 'B')`;
  await migrer();

  const [a, b] = [(await siteParId(1))!, (await siteParId(2))!];
  assert.deepEqual(a.org_reglages, { "absence.delai": 90, "ticket.horsHoraires": true, "avis.actif": false, "ecran.messages": [], "accueil.important": "Urgences au fond" });
  assert.deepEqual([a.o["mot.usagers"], a.o["apparence.couleur"], a.o["absence.delai"], a.o.priorites.length], ["patients", "#0b5c7a", 90, 1]);
  assert.deepEqual([b.o["mot.guichet"], b.o["ecran.messages"], b.o["avis.actif"]], ["box", ["Bonjour"], true]);
  assert.deepEqual((await sql`select nom from guichets order by rang`).map((g) => g.nom), ["B", "Z"]);
});
