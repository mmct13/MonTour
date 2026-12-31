/** La remise à zéro de la démonstration, sur une base jetable. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import postgres from "postgres";

const serveur = process.env.TEST_DATABASE_URL ?? "postgres://montour:montour@127.0.0.1:5433/montour";
const base = `montour_test_demo_${process.pid}`;
const maitre = postgres(serveur, { max: 1, onnotice: () => {} });
await maitre.unsafe(`create database ${base}`);
process.env.DATABASE_URL = serveur.replace(/\/[^/]+$/, `/${base}`);

const { sql } = await import("../src/lib/db.ts");
const admin = await import("../src/lib/admin.ts");
const demo = await import("../src/lib/demo.ts");
const st = await import("../src/lib/statistiques.ts");
const { intervalle, lirePeriode } = await import("../src/lib/domaine/statistiques.ts");
const { migrer } = await import("../src/lib/schema.ts");

before(async () => {
  await migrer();
  await admin.installerTypes();
  await demo.installerDemo();
  await demo.completerHistorique();
});
after(async () => {
  await sql.end();
  await maitre.unsafe(`drop database ${base}`);
  await maitre.end();
});

test("la démonstration a un passé crédible", async () => {
  const sites = (await sql<{ id: number }[]>`select id from sites`).map((s) => s.id);
  const r = await st.resumer(sites, intervalle(lirePeriode("30"), await st.aujourdhui()));
  assert.ok(r.tickets > 1500, `tickets ${r.tickets}`);
  assert.ok(r.attente! > 5 && r.attente! < 60, `attente ${r.attente}`);
  assert.ok(r.absents / r.appels < 0.1);
  assert.equal((await sql`select 1 from tickets where jour >= current_date`).length, 0);
  assert.equal((await sql`select 1 from passages where fin_a < debut_a or appele_a < entre_a`).length, 0);
});

test("chaque service de l'historique passe par un guichet plausible", async () => {
  const { repartir } = await import("../src/lib/historique.ts");
  const nommer = (l: string[]) => l.map((nom, i) => ({ id: i + 1, nom }));
  const r = repartir(nommer(["Accueil", "Caisse", "Médecine", "Laboratoire"]), nommer(["Accueil", "Caisse", "Box 1", "Box 2", "Prélèvements"]));
  assert.deepEqual([...r.values()], [[1], [2], [3, 4], [5]]);
  assert.deepEqual([...repartir(nommer(["A", "B", "C"]), nommer(["G"])).values()], [[1], [1], [1]]);
});

test("la remise à zéro efface les essais des visiteurs, jamais une vraie organisation", async () => {
  const [t] = await sql<{ id: number }[]>`select id from types_etablissement where nom = 'Mairie'`;
  const vraie = (await admin.creerOrganisation("Clinique réelle", t!.id))!;
  const { id: site } = await admin.creerSite(vraie.id, "Siège", "", vraie.modele);
  await admin.creerOrganisation("Essai de visiteur", t!.id, false, true);
  await sql`insert into types_etablissement (nom, modele, ephemere) select 'Type de visiteur', modele, true from types_etablissement limit 1`;
  await sql`update organisations set nom = 'Nom abîmé', actif = false where slug = 'mairie-des-lagunes'`;

  const deux = await Promise.all([demo.remettreAZero(), demo.remettreAZero()]);
  assert.deepEqual(deux.sort(), [false, true]); // jamais deux en même temps

  const noms = (await sql<{ nom: string }[]>`select nom from organisations where actif order by nom`).map((o) => o.nom);
  assert.deepEqual(noms, ["Centre des impôts du Plateau fleuri", "Clinique réelle", "Hôpital des Palmiers", "Mairie des Lagunes"]);
  assert.equal((await sql`select 1 from sites where id = ${site}`).length, 1);
  assert.equal((await sql`select 1 from types_etablissement`).length, 3);
  assert.equal((await sql`select 1 from utilisateurs where identifiant in ('agent.mairie', 'admin.hopital', 'super.demo')`).length, 3);
  assert.ok((await sql`select 1 from tickets limit 1`).length);
});

test("elle est due une fois par nuit, et n'efface rien à la première mise à jour", async () => {
  await sql`delete from parametres where cle = 'demo_raz'`;
  assert.equal(await demo.razDue(), false);
  await sql`update parametres set valeur = to_jsonb('2026-05-10T14:00:00Z'::text) where cle = 'demo_raz'`;
  assert.equal(await demo.razDue(new Date("2026-05-11T02:59:00Z")), false);
  assert.equal(await demo.razDue(new Date("2026-05-11T03:01:00Z")), true);
  assert.equal(await demo.razDue(new Date("2026-05-13T01:00:00Z")), true);
});
