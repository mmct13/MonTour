/** Tests sur une vraie base PostgreSQL, dans une base jetable créée pour l'occasion. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import postgres from "postgres";

const serveur = process.env.TEST_DATABASE_URL ?? "postgres://montour:montour@127.0.0.1:5433/montour";
const base = `montour_test_${process.pid}`;
const maitre = postgres(serveur, { max: 1, onnotice: () => {} });
await maitre.unsafe(`create database ${base}`);
process.env.DATABASE_URL = serveur.replace(/\/[^/]+$/, `/${base}`);

const { sql } = await import("../src/lib/db.ts");
const file = await import("../src/lib/file.ts");
const admin = await import("../src/lib/admin.ts");
const { migrer } = await import("../src/lib/schema.ts");

type Lieu = { site: number; agents: number[]; guichets: number[]; demarches: Record<string, number>; services: number[] };
let hopital: Lieu, mairie: Lieu;

async function monter(type: string): Promise<Lieu> {
  const [t] = await sql<{ id: number }[]>`select id from types_etablissement where nom = ${type}`;
  const o = (await admin.creerOrganisation(`${type} test`, t!.id))!;
  o.modele.reglages.fonctionnement = { delaiAbsent: 0, delaiRetour: 20, horsHoraires: true };
  await sql`update organisations set reglages = ${admin.json(o.modele.reglages)} where id = ${o.id}`;
  const { id: site } = await admin.creerSite(o.id, "Siège", "", o.modele);
  const ids = async (table: string) => (await sql<{ id: number }[]>`select id from ${sql(table)} where site_id = ${site} order by id`).map((x) => x.id);
  const services = await ids("services");
  const agents: number[] = [];
  for (const n of [1, 2]) {
    const [u] = await sql<{ id: number }[]>`insert into utilisateurs (organisation_id, site_id, identifiant, nom, hash, role)
      values (${o.id}, ${site}, ${`${type}${n}`}, ${`Agent ${n}`}, 'x:x', 'agent') returning id`;
    for (const s of services) await sql`insert into agent_services values (${u!.id}, ${s})`;
    agents.push(u!.id);
  }
  const d = await sql<{ id: number; nom: string }[]>`select id, nom from demarches where site_id = ${site}`;
  return { site, agents, guichets: await ids("guichets"), services, demarches: Object.fromEntries(d.map((x) => [x.nom, x.id])) };
}

before(async () => {
  await migrer();
  await migrer(); // rejouer ne change rien
  await admin.installerTypes();
  hopital = await monter("Hôpital");
  mairie = await monter("Mairie");
});
after(async () => {
  await sql.end();
  await maitre.unsafe(`drop database ${base}`);
  await maitre.end();
});
const vider = () => sql`delete from tickets`.then(() => sql`delete from postes`);

test("30 demandes simultanées reçoivent 30 numéros différents", async () => {
  await vider();
  const d = mairie.demarches["Légalisation de documents"]!;
  const jetons = await Promise.all(Array.from({ length: 30 }, () => file.prendreTicket(d, null, null)));
  const numeros = await Promise.all(jetons.map(async (j) => (await file.lireTicket(j))!.numero));
  assert.equal(new Set(numeros).size, 30);
});

test("un téléphone garde un seul ticket actif par site, même en double clic", async () => {
  await vider();
  const d = mairie.demarches["Légalisation de documents"]!;
  const [a, b] = await Promise.all([file.prendreTicket(d, null, "tel"), file.prendreTicket(d, null, "tel")]);
  assert.equal(a, b);
});

test("la limite du jour tient sous la charge", async () => {
  await vider();
  const d = mairie.demarches["Dossier de mariage"]!;
  await sql`update demarches set limite_jour = 3 where id = ${d}`;
  const r = await Promise.allSettled(Array.from({ length: 8 }, () => file.prendreTicket(d, null, null)));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 3);
});

test("deux agents n'appellent jamais la même personne, et un double clic n'en appelle qu'une", async () => {
  await vider();
  const [a1, a2] = mairie.agents as [number, number];
  await file.ouvrirPoste(a1, mairie.guichets[0]!);
  await file.ouvrirPoste(a2, mairie.guichets[1]!);
  await assert.rejects(file.ouvrirPoste(a2, mairie.guichets[0]!), /pris par un collègue/);
  const d = mairie.demarches["Extrait d’acte de naissance"]!;
  for (let i = 0; i < 4; i++) await file.prendreTicket(d, null, null);
  const r = await Promise.allSettled([a1, a1, a2, a2].map((a) => file.appelerSuivant(a)));
  const appeles = r.flatMap((x) => (x.status === "fulfilled" ? [x.value] : []));
  assert.equal(appeles.length, 2);
  assert.equal(new Set(appeles).size, 2);
});

test("la priorité fait passer devant, mais pas devant ceux qui attendent depuis longtemps", async () => {
  await vider();
  const [a] = mairie.agents as [number];
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  const d = mairie.demarches["Extrait d’acte de naissance"]!;
  const ancien = await file.prendreTicket(d, null, null);
  await sql`update tickets set entre_a = now() - interval '2 hours' where jeton = ${ancien}`;
  await file.prendreTicket(d, null, null);
  const prioritaire = await file.prendreTicket(d, "enceinte", null);
  await file.appelerSuivant(a);
  assert.equal((await file.ticketDe(a))!.jeton, ancien);
  await file.commencer(a);
  await file.terminer(a);
  await file.appelerSuivant(a);
  assert.equal((await file.ticketDe(a))!.jeton, prioritaire);
});

test("à l'hôpital, le même ticket va de l'accueil à la consultation", async () => {
  await vider();
  const [a] = hopital.agents as [number];
  await file.ouvrirPoste(a, hopital.guichets[0]!);
  const j = await file.prendreTicket(hopital.demarches["Consultation générale"]!, null, null);
  const vus: string[] = [];
  for (let i = 0; i < 3; i++) {
    await file.appelerSuivant(a);
    const t = (await file.ticketDe(a))!;
    assert.equal(t.jeton, j);
    vus.push(t.service);
    await assert.rejects(file.terminer(a), /Confirmez/);
    await file.commencer(a);
    await file.terminer(a);
  }
  assert.deepEqual(vus, ["Accueil", "Caisse", "Médecine générale"]);
  assert.equal((await file.lireTicket(j))!.statut, "termine");
});

test("un absent reprend sa place une seule fois", async () => {
  await vider();
  const [a] = mairie.agents as [number];
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  const j = await file.prendreTicket(mairie.demarches["Légalisation de documents"]!, null, null);
  await file.appelerSuivant(a);
  await file.declarerAbsent(a);
  await file.revenir(j);
  await file.appelerSuivant(a);
  await file.declarerAbsent(a);
  await assert.rejects(file.revenir(j), /délai/);
});

test("un agent ne peut ni s'installer ni transférer sur un autre site", async () => {
  await vider();
  const [a] = mairie.agents as [number];
  await assert.rejects(file.ouvrirPoste(a, hopital.guichets[0]!), /votre site/);
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  await file.prendreTicket(mairie.demarches["Légalisation de documents"]!, null, null);
  await file.appelerSuivant(a);
  await assert.rejects(file.transferer(a, hopital.services[0]!), /ce site/);
});

test("un site réglé peut devenir un type réutilisable", async () => {
  const m = (await admin.modeleDepuisSite(hopital.site))!;
  await sql`insert into types_etablissement (nom, modele) values ('Clinique', ${admin.json(m)})`;
  const copie = await monter("Clinique");
  assert.deepEqual(Object.keys(copie.demarches).sort(), Object.keys(hopital.demarches).sort());
});

test("deux clients peuvent avoir le même identifiant, sans jamais se confondre", async () => {
  const { lireIdentifiant, trouverCompte } = await import("../src/lib/comptes.ts");
  const orgs = await sql<{ id: number; slug: string }[]>`select id, slug from organisations order by id limit 2`;
  const creer = (org: number, identifiant: string, hash: string) =>
    sql`insert into utilisateurs (organisation_id, identifiant, nom, hash, role) values (${org}, ${identifiant}, 'X', ${hash}, 'admin')`;
  for (const o of orgs) await creer(o.id, "accueil", o.slug);
  await assert.rejects(creer(orgs[0]!.id, "ACCUEIL", "x"), { code: "23505" });
  for (const o of orgs) assert.equal((await trouverCompte("accueil", o.slug, false))?.hash, o.slug);
  assert.equal(await trouverCompte("accueil", null, false), undefined);

  assert.deepEqual(lireIdentifiant(" Accueil@Siloe ", null), { identifiant: "accueil", org: "siloe", valide: true });
  assert.deepEqual(lireIdentifiant("accueil", "siloe"), { identifiant: "accueil", org: "siloe", valide: true });
  assert.equal(lireIdentifiant("accueil@autre", "siloe").valide, false);
});

test("les notifications ne partent que vers les services des navigateurs", async () => {
  const { abonnementValide } = await import("../src/lib/notifications.ts");
  const cles = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
  for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/x", "https://wns2-par02p.notify.windows.com/w/?token=x"])
    assert.equal(abonnementValide({ endpoint: ok, ...cles }), true, ok);
  for (const non of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://db:5432/x", "https://fauxfcm.googleapis.com.pirate.ci/x", "https://pirate-push.apple.com.ci/", "https://fcm.googleapis.com:8443/x", "x"])
    assert.equal(abonnementValide({ endpoint: non, ...cles }), false, non);
  assert.equal(abonnementValide(null), false);
});

test("on prévient l'approche une seule fois, puis l'appel, puis on oublie l'adresse", async () => {
  const n = await import("../src/lib/notifications.ts");
  await vider();
  const [a] = mairie.agents as [number];
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  const d = mairie.demarches["Extrait d’acte de naissance"]!;
  const jetons: string[] = [];
  for (let i = 0; i < 5; i++) jetons.push(await file.prendreTicket(d, null, null));
  const dernier = jetons[4]!;
  assert.equal(await n.abonner(dernier, { endpoint: "https://fcm.googleapis.com/x", p256dh: "p", auth: "a" }), true);
  assert.deepEqual(await n.preparerApproche(mairie.site), []); // encore 4 personnes devant
  await sql`update tickets set statut = 'annule' where jeton = any(${jetons.slice(0, 2)})`;
  const [e] = await n.preparerApproche(mairie.site);
  assert.match(e!.texte, /Encore 2 personnes/);
  assert.deepEqual(await n.preparerApproche(mairie.site), []);

  await sql`update tickets set statut = 'annule' where jeton = any(${jetons.slice(2, 4)})`;
  const [t] = await sql<{ id: string }[]>`update tickets set statut = 'appele', guichet_id = ${mairie.guichets[0]!}, agent_id = ${a} where jeton = ${dernier} returning id`;
  assert.match((await n.preparerAppel(t!.id))[0]!.texte, /Guichet 1/);
  await sql`update tickets set statut = 'termine' where jeton = ${dernier}`;
  await n.oublierAbonnements();
  assert.equal((await sql`select 1 from abonnements`).length, 0);
  assert.equal(await n.abonner(dernier, { endpoint: "https://fcm.googleapis.com/x", p256dh: "p", auth: "a" }), false);
});

test("une borne s'active avec un code à usage unique, chez elle seulement", async () => {
  const b = await import("../src/lib/bornes.ts");
  const [r] = await sql<{ id: number }[]>`insert into bornes (site_id, nom) values (${mairie.site}, 'Entrée') returning id`;
  await assert.rejects(b.nouveauCode(r!.id, hopital.site), /n’existe plus/);
  const code = await b.nouveauCode(r!.id, mairie.site);
  await assert.rejects(b.activerBorne(code, "hopital-test"), /Code incorrect/);
  const jeton = await b.activerBorne(code.toUpperCase(), "mairie-test");
  assert.equal((await b.borneDuJeton(jeton))!.site_id, mairie.site);
  await assert.rejects(b.activerBorne(code, null), /Code incorrect/);
  const perime = await b.nouveauCode(r!.id, mairie.site);
  await sql`update bornes set code_expire_a = now() - interval '1 minute'`;
  await assert.rejects(b.activerBorne(perime, null), /expiré/);
  await assert.rejects(b.activerBorneDemo("mairie-test"), /démonstration/);
  await sql`delete from bornes`;
  assert.equal(await b.borneDuJeton(jeton), undefined);
});

test("un avis se donne après la visite, une fois par ticket", async () => {
  await vider();
  const [a] = mairie.agents as [number];
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  const j = await file.prendreTicket(mairie.demarches["Légalisation de documents"]!, null, null);
  await assert.rejects(file.donnerAvis(j, 3), /plus possible/);
  await file.appelerSuivant(a); await file.commencer(a); await file.terminer(a);
  await assert.rejects(file.donnerAvis(j, 4), /trois réponses/);
  await file.donnerAvis(j, 3);
  await file.donnerAvis(j, 1); // la personne change d'avis
  assert.equal((await file.lireTicket(j))!.avis, 1);
  await sql`update organisations set reglages = jsonb_set(reglages, '{fonctionnement,avis}', 'false') where id = (select organisation_id from sites where id = ${mairie.site})`;
  await assert.rejects(file.donnerAvis(j, 3), /plus possible/);
  await sql`update organisations set reglages = reglages #- '{fonctionnement,avis}'`;
});

test("les statistiques comptent juste et restent dans leur site", async () => {
  await vider();
  const st = await import("../src/lib/statistiques.ts");
  const [a] = mairie.agents as [number];
  await file.ouvrirPoste(a, mairie.guichets[0]!);
  const d = mairie.demarches["Légalisation de documents"]!;
  for (let i = 0; i < 4; i++) await file.prendreTicket(d, null, null, i ? "borne" : "mobile");
  await file.prendreTicket(hopital.demarches["Renseignement ou rendez-vous"]!, null, null);
  for (const attente of [10, 20]) {
    await file.appelerSuivant(a); await file.commencer(a);
    await sql`update tickets set entre_a = now() - make_interval(mins => ${attente + 6}), appele_a = now() - interval '6 minutes', debut_a = now() - interval '5 minutes' where agent_id = ${a} and statut = 'en_cours'`;
    await file.terminer(a);
  }
  await file.appelerSuivant(a);
  await sql`update tickets set entre_a = appele_a - interval '30 minutes' where agent_id = ${a} and statut = 'appele'`;
  await file.declarerAbsent(a);
  const jour = await st.aujourdhui();
  const r = await st.resumer([mairie.site], { de: jour, a: jour });
  assert.deepEqual([r.tickets, r.termines, r.appels, r.absents, r.mobile, r.borne], [4, 2, 3, 1, 1, 3]);
  assert.ok(Math.abs(r.attente! - 20) < 0.1, String(r.attente));
  assert.ok(Math.abs(r.duree! - 5) < 0.1, String(r.duree));
  const [g] = await st.parGuichet(mairie.site, { de: jour, a: jour });
  assert.equal(g!.appels, 3);
  assert.equal((await st.parService(mairie.site, { de: jour, a: jour })).length, 1);
  assert.equal((await st.parJour([mairie.site, hopital.site], { de: jour, a: jour }))[0]!.tickets, 5);
  const [v] = await st.enDirect([mairie.site]);
  assert.deepEqual([v!.attente, v!.guichets], [1, 1]);
  const lignes = await st.detail([mairie.site], { de: jour, a: jour });
  assert.equal(lignes.length, 3);
  assert.ok(!JSON.stringify(lignes).includes("Agent 1"));
});

test("fermé, le site refuse les tickets", async () => {
  await sql`update organisations o set reglages = jsonb_set(reglages, '{fonctionnement,horsHoraires}', 'false') from sites s
    where s.organisation_id = o.id and s.id = ${mairie.site}`;
  await sql`update sites set horaires = '{}' where id = ${mairie.site}`;
  await assert.rejects(file.prendreTicket(mairie.demarches["Légalisation de documents"]!, null, null), /Fermé/);
});
