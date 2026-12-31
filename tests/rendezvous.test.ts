/** Rendez-vous : créneaux, réservation, arrivée et place dans la file. */
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import postgres from "postgres";

const serveur = process.env.TEST_DATABASE_URL ?? "postgres://montour:montour@127.0.0.1:5433/montour";
const base = `montour_test_rdv_${process.pid}`;
const maitre = postgres(serveur, { max: 1, onnotice: () => {} });
await maitre.unsafe(`create database ${base}`);
process.env.DATABASE_URL = serveur.replace(/\/[^/]+$/, `/${base}`);

const { sql } = await import("../src/lib/db.ts");
const file = await import("../src/lib/file.ts");
const rdv = await import("../src/lib/rendezvous.ts");
const admin = await import("../src/lib/admin.ts");
const notif = await import("../src/lib/notifications.ts");
const { purger } = await import("../src/lib/plateforme.ts");
const { migrer } = await import("../src/lib/schema.ts");
const { creneauxDuJour, fichierAgenda, jourPlus, placesLibres, placesParService } = await import("../src/lib/domaine/creneaux.ts");
const { maintenant } = await import("../src/lib/domaine/horaires.ts");

const TOUJOURS = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((j) => [j, [["08:00", "12:00"]] as [string, string][]]));
const REGLAGES = { "module.rendezvous": true, "ticket.horsHoraires": true, "absence.delai": 0 };
const aujourdhui = maintenant().jour, demain = jourPlus(aujourdhui, 1);
let org: number, site: number, agent: number, guichet: number, a: number, b: number;

const regler = (r: object) => sql`update organisations set reglages = ${admin.json({ ...REGLAGES, ...r })} where id = ${org}`;
const lieu = async () => (await file.siteParId(site))!;
/** Place un rendez-vous à un nombre de minutes de maintenant, le jour même. */
const caler = (jeton: string, minutes: number) => sql`update rendezvous set jour = jour_local(), prevu_a = now() + make_interval(mins => ${minutes}) where jeton = ${jeton}`;
const arrive = async (demarche: number, heure: string, minutes: number) => {
  const j = await rdv.reserver(demarche, demain, heure);
  await caler(j, minutes);
  return rdv.arriver(j, { canal: "borne" });
};

before(async () => {
  await migrer();
  await admin.installerTypes();
  const [t] = await sql<{ id: number }[]>`select id from types_etablissement where nom = 'Mairie'`;
  const o = (await admin.creerOrganisation("Mairie", t!.id))!;
  org = o.id;
  site = (await admin.creerSite(org, "Siège", "", { ...o.modele, horaires: TOUJOURS })).id;
  const [u] = await sql<{ id: number }[]>`insert into utilisateurs (organisation_id, site_id, identifiant, nom, hash, role) values (${org}, ${site}, 'a', 'A', 'x', 'agent') returning id`;
  agent = u!.id;
  const services = await sql<{ id: number }[]>`select id from services where site_id = ${site}`;
  for (const s of services) await sql`insert into agent_services values (${agent}, ${s.id})`;
  guichet = (await sql<{ id: number }[]>`select id from guichets where site_id = ${site} order by id`)[0]!.id;
  [a, b] = (await sql<{ id: number }[]>`select id from demarches where site_id = ${site} and nom in ('Extrait d’acte de naissance', 'Légalisation de documents') order by id`).map((x) => x.id) as [number, number];
});
beforeEach(async () => {
  await sql`delete from rendezvous`;
  await sql`delete from tickets`;
  await sql`delete from postes`;
  await sql`update services set rdv_places = 2`;
  await sql`update sites set rdv_horaires = null, fermetures = '[]'`;
  await sql`update demarches set rdv = true, horaires = null, champs = '[]'`;
  await regler({});
});
after(async () => {
  await sql.end();
  await maitre.unsafe(`drop database ${base}`);
  await maitre.end();
});

test("la grille suit les horaires, la pause, les heures réservées et les fermetures", () => {
  const r = { site: { 1: [["07:30", "09:00"], ["13:00", "14:10"]] as [string, string][] }, rdv: null, demarche: null, fermetures: [], duree: 30 };
  assert.deepEqual(creneauxDuJour("2027-01-04", r), ["07:30", "08:00", "08:30", "13:00", "13:30"]); // un lundi
  assert.deepEqual(creneauxDuJour("2027-01-05", r), []);
  assert.deepEqual(creneauxDuJour("2027-01-04", { ...r, rdv: { 1: [["08:00", "13:30"]] } }), ["08:00", "08:30", "13:00"]);
  assert.deepEqual(creneauxDuJour("2027-01-04", { ...r, demarche: { 1: [["08:15", "09:00"]] } }), ["08:30"]);
  assert.deepEqual(creneauxDuJour("2027-01-04", { ...r, fermetures: ["01-04"] }), []);
});

test("les places suivent les agents, et l'étape la plus chargée décide", () => {
  const s = [{ id: 1, duree: 10, places: null }, { id: 2, duree: 15, places: null }, { id: 3, duree: 5, places: 0 }, { id: 4, duree: 5, places: null }];
  // Deux agents à plein temps sur 1, un agent partagé entre 1 et 2.
  const p = placesParService(s, [{ services: [1] }, { services: [1] }, { services: [1, 2] }], 5, 30, 50);
  assert.deepEqual([...p.values()], [3, 1, 0, 1]);
  assert.equal(placesParService(s, [{ services: [1] }, { services: [1] }], 1, 30, 100).get(1), 3); // un seul guichet
  const pris = [{ heure: "08:00", etapes: [1, 2] }, { heure: "08:30", etapes: [1] }];
  assert.equal(placesLibres("08:00", 30, [1], p, pris), 2);
  assert.equal(placesLibres("08:00", 30, [1, 2], p, pris), 0);
  assert.equal(placesLibres("08:00", 60, [1], p, pris), 1); // la durée des créneaux a changé depuis
});

test("un créneau n'est jamais donné à plus de personnes que prévu, même en même temps", async () => {
  const r = await Promise.allSettled(Array.from({ length: 8 }, () => rdv.reserver(a, demain, "09:00")));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 2);
  assert.match(String((r.find((x) => x.status === "rejected") as PromiseRejectedResult).reason), /plus libre/);
  const [j] = await rdv.joursLibres(await lieu(), (await file.demarchesOuvertes(site)).find((d) => d.id === a)!, { jour: demain });
  assert.equal(j!.creneaux.find((c) => c.heure === "09:00")!.libre, false);
  assert.equal(j!.creneaux.find((c) => c.heure === "09:30")!.libre, true);
  assert.equal(new Set((await sql`select code from rendezvous`).map((x) => x.code)).size, 2);
});

test("module fermé, démarche retirée, délais et dates fantaisistes sont refusés par le serveur", async () => {
  await assert.rejects(rdv.reserver(a, jourPlus(aujourdhui, 31), "09:00"), /plus libre/);
  for (const [j, h] of [["2020-01-01", "09:00"], [demain, "09:10"], [demain, "20:00"], ["n'importe", "09:00"], [demain, ""]] as const) await assert.rejects(rdv.reserver(a, j, h), file.Refus);
  await sql`update demarches set rdv = false where id = ${a}`;
  await assert.rejects(rdv.reserver(a, demain, "09:00"), /sur rendez-vous/);
  await regler({ "module.rendezvous": false });
  await assert.rejects(rdv.reserver(b, demain, "09:00"), /sur rendez-vous/);
  await regler({ "rdv.avant": 72 });
  await assert.rejects(rdv.reserver(b, demain, "09:00"), /plus libre/);
  assert.ok(await rdv.reserver(b, demain, "09:00", { canal: "accueil" })); // l'accueil n'a pas de délai
});

test("un téléphone a un nombre limité de rendez-vous, et un double clic n'en prend qu'un", async () => {
  const [x, y] = await Promise.all([rdv.reserver(a, demain, "09:00", { appareil: "tel" }), rdv.reserver(a, demain, "09:00", { appareil: "tel" })]);
  assert.equal(x, y);
  await rdv.reserver(a, demain, "10:00", { appareil: "tel" });
  await assert.rejects(rdv.reserver(b, demain, "10:30", { appareil: "tel" }), /déjà 2 rendez-vous/);
  assert.equal((await rdv.rdvDuTelephone(site, "tel")).length, 2);
  await rdv.annulerRdv(x);
  assert.ok(await rdv.reserver(b, demain, "10:30", { appareil: "tel" }));
});

test("déplacer libère l'ancienne place, garde le code et respecte le délai", async () => {
  await sql`update services set rdv_places = 1`;
  const j = await rdv.reserver(a, demain, "09:00"), avant = (await rdv.lireRdv(j))!;
  await assert.rejects(rdv.reserver(a, demain, "09:00"), /plus libre/);
  await rdv.deplacerRdv(j, demain, "09:00"); // sa propre place ne le gêne pas
  await rdv.deplacerRdv(j, demain, "10:00");
  assert.ok(await rdv.reserver(a, demain, "09:00"));
  assert.equal((await rdv.lireRdv(j))!.code, avant.code);
  await caler(j, 60);
  assert.equal((await rdv.lireRdv(j))!.modifiable, false);
  await assert.rejects(rdv.deplacerRdv(j, demain, "11:00"), /ne peut plus/);
  await assert.rejects(rdv.annulerRdv(j), /ne peut plus/);
  // Fermeture imprévue : le changement redevient possible.
  await sql`update sites set fermetures = ${admin.json([aujourdhui])}`;
  assert.deepEqual([(await rdv.lireRdv(j))!.ferme, (await rdv.lireRdv(j))!.modifiable], [true, true]);
  assert.equal(await rdv.rdvSurFermeture(await lieu()), 1);
});

test("on retrouve un rendez-vous par son code, sur son site seulement, et les essais au hasard sont limités", async () => {
  const j = await rdv.reserver(a, demain, "09:00"), s = await lieu(), { code } = (await rdv.lireRdv(j))!;
  assert.equal(await rdv.trouverRdv(s, `${code.slice(0, 3)} ${code.slice(3)}`, "x"), j);
  assert.equal(await rdv.trouverRdv(s, `https://m.montour.ci/rendez-vous/${j}`, "x"), j);
  await assert.rejects(rdv.trouverRdv({ ...s, id: -1 }, code, "x"), /Aucun rendez-vous/);
  for (let i = 0; i < 14; i++) await assert.rejects(rdv.trouverRdv(s, "12", "x"), /Aucun rendez-vous/);
  await assert.rejects(rdv.trouverRdv(s, code, "x"), /Trop d’essais/);
  assert.equal(await rdv.trouverRdv(s, code, "y"), j);
});

test("à l'heure, l'arrivée donne un seul ticket ; trop tôt elle attend, trop tard c'est un ticket normal", async () => {
  const j = await rdv.reserver(a, demain, "09:00");
  await assert.rejects(rdv.arriver(j, { canal: "borne" }), /Votre rendez-vous est/);
  await caler(j, 90);
  await assert.rejects(rdv.arriver(j, { canal: "borne" }), /à partir de/);
  await caler(j, 20);
  const [t1, t2] = await Promise.all([rdv.arriver(j, { canal: "borne" }), rdv.arriver(j, { canal: "mobile" })]);
  assert.equal(t1, t2);
  assert.ok((await file.lireTicket(t1))!.rdv_a);
  assert.equal((await rdv.lireRdv(j))!.ticket, t1);

  const tard = await arrive(b, "09:00", -16);
  assert.equal((await file.lireTicket(tard))!.rdv_a, null);
  assert.deepEqual((await rdv.rdvDuJour(await lieu())).map((x) => [x.situation, x.tard]), [["arrive", true], ["arrive", false]]);
  const annule = await rdv.reserver(a, demain, "10:00");
  await rdv.annulerRdv(annule);
  await assert.rejects(rdv.arriver(annule, { canal: "accueil" }), /annulé/);
});

test("fermé, seule une personne à l'heure de son rendez-vous obtient un ticket", async () => {
  await regler({ "ticket.horsHoraires": false });
  await sql`update sites set horaires = '{}'`;
  try {
    await sql`insert into rendezvous (site_id, demarche_id, code, jour, heure, prevu_a) values (${site}, ${a}, '000001', jour_local(), '09:00', now()), (${site}, ${a}, '000002', jour_local(), '09:00', now() - interval '1 hour')`;
    const [x, y] = await sql<{ jeton: string }[]>`select jeton from rendezvous order by code`;
    assert.ok(await rdv.arriver(x!.jeton, { canal: "mobile" }));
    await assert.rejects(rdv.arriver(y!.jeton, { canal: "mobile" }), /Fermé/);
  } finally {
    await sql`update sites set horaires = ${admin.json(TOUJOURS)}`;
  }
});

test("à son heure, le rendez-vous passe devant ceux qui n'en ont pas, mais pas devant une priorité", async () => {
  const numero = async (j: string) => (await file.lireTicket(j))!.numero;
  const vieillir = (j: string, m: number) => sql`update tickets set entre_a = now() - make_interval(mins => ${m}) where jeton = ${j}`;
  const ancien = await file.prendreTicket(a), recent = await file.prendreTicket(b), enceinte = await file.prendreTicket(a, { priorite: "enceinte" });
  await vieillir(ancien, 30);
  await vieillir(recent, 10);
  const enAvance = await arrive(a, "10:00", 30), second = await arrive(b, "09:30", -2), premier = await arrive(b, "09:00", -10);
  await file.ouvrirPoste(agent, guichet);
  const attendu = await Promise.all([enceinte, premier, second, ancien, recent, enAvance].map(numero));
  assert.deepEqual((await file.prochains(agent)).map((x) => x.numero), attendu);
  assert.deepEqual((await file.etatFile(site)).ordre.length, 6);
  for (const n of attendu) {
    assert.equal(await file.appelerSuivant(agent), n);
    await file.commencer(agent);
    await file.terminer(agent);
  }
  // Venu en avance, il n'a pas « attendu » avant son heure ; les autres comptent normalement.
  assert.equal((await sql`select 1 from passages where appele_a < entre_a`).length, 0);
});

test("les rappels partent une fois, dans l'ordre, et suivent la personne jusqu'à son tour", async () => {
  const abo = { endpoint: "https://fcm.googleapis.com/x", p256dh: "p".repeat(87), auth: "a".repeat(22) };
  const j = await rdv.reserver(a, demain, "09:00");
  assert.equal(await notif.abonnerRdv(j, abo), true);
  const placer = (h: number) => sql`update rendezvous set prevu_a = now() + make_interval(hours => ${h}), cree_a = now() - interval '5 days' where jeton = ${j}`;
  await placer(30);
  assert.equal((await notif.preparerRappels()).length, 0);
  await placer(23);
  const [r] = await notif.preparerRappels();
  assert.match(r!.titre, /^Rendez-vous .+ à 9 h$/);
  assert.equal(r!.lien, `/rendez-vous/${j}`);
  assert.equal((await notif.preparerRappels()).length, 0);
  await placer(1);
  assert.equal((await notif.preparerRappels()).length, 1);
  assert.equal((await notif.preparerRappels()).length, 0);
  // Réservé après l'heure du rappel : on ne dérange pas.
  await sql`update rendezvous set rappel1 = false, rappel2 = false, cree_a = now()`;
  assert.equal((await notif.preparerRappels()).length, 0);
  await caler(j, 5);
  const t = await rdv.arriver(j, { canal: "mobile" });
  assert.equal((await sql`select 1 from abonnements a join tickets t on t.id = a.ticket_id where t.jeton = ${t}`).length, 1);
  assert.equal((await sql`select 1 from abonnements_rdv`).length, 0);
});

test("après le jour venu, il ne reste rien du téléphone", async () => {
  const j = await rdv.reserver(a, demain, "09:00", { appareil: "tel" });
  await sql`update rendezvous set jour = jour_local() - 1, prevu_a = now() - interval '1 day'`;
  await purger();
  assert.equal((await sql`select appareil from rendezvous`)[0]!.appareil, null);
  assert.equal((await rdv.lireRdv(j))!.etat, "passe");
});

test("un modèle garde les réglages de rendez-vous", async () => {
  await sql`update sites set rdv_horaires = ${admin.json({ 1: [["08:00", "10:00"]] })} where id = ${site}`;
  await sql`update demarches set rdv = false where id = ${a}`;
  const m = (await admin.modeleDepuisSite(site))!;
  const { id } = await admin.creerSite(org, "Copie", "", m);
  assert.deepEqual((await file.siteParId(id))!.rdv_horaires, { 1: [["08:00", "10:00"]] });
  assert.deepEqual((await sql`select distinct rdv_places from services where site_id = ${id}`).map((x) => x.rdv_places), [2]);
  assert.equal((await sql`select 1 from demarches where site_id = ${id} and not rdv`).length, 1);
});

test("le fichier d'agenda est lisible par les téléphones", () => {
  const f = fichierAgenda({ uid: "x@montour", debut: new Date("2027-01-04T09:30:00Z"), minutes: 30, titre: "Légalisation, dépôt; suite", lieu: "Mairie", texte: `Code : 482 109\n${"é".repeat(80)}`, lien: "https://m.ci/x", rappel: 24 });
  assert.match(f, /DTSTART:20270104T093000Z\r\nDTEND:20270104T100000Z/);
  assert.match(f, /SUMMARY:Légalisation\\, dépôt\\; suite/);
  assert.match(f, /TRIGGER:-PT24H/);
  assert.ok(f.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(f.replaceAll("\r\n ", "").includes(`\\n${"é".repeat(80)}`));
});
