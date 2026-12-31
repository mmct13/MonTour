import assert from "node:assert/strict";
import { test } from "node:test";
import { direAttente, estimer } from "../src/lib/domaine/estimation.ts";
import { ouverture } from "../src/lib/domaine/horaires.ts";
import { composerAnnonce, encreSur, slugifier } from "../src/lib/domaine/texte.ts";
import { direEcart, direMinutes, graduations, intervalle, joursEntre, lirePeriode, lundi, versCsv } from "../src/lib/domaine/statistiques.ts";

test("l'estimation répartit la file entre les guichets ouverts", () => {
  const file = ["a", "b", "c"].map((cle) => ({ cle, service: 1, duree: 10 }));
  const r = estimer([{ libreDans: 0, services: [1] }, { libreDans: 4, services: [1] }], file);
  assert.deepEqual([...r.values()], [0, 4, 10]);
});

test("sans guichet compétent, aucune promesse n'est faite", () => {
  const r = estimer([{ libreDans: 0, services: [2] }], [{ cle: "a", service: 1, duree: 5 }]);
  assert.equal(r.get("a"), null);
  assert.equal(direAttente(null), "Aucun guichet ouvert");
});

test("l'attente est dite en fourchettes", () => {
  assert.equal(direAttente(0), "Moins de 5 min");
  assert.equal(direAttente(12), "10 à 15 min");
  assert.equal(direAttente(75), "Environ 1 h 15");
  assert.equal(direAttente(119), "Environ 2 h");
});

test("les horaires gèrent la pause, le week-end et les jours fériés", () => {
  const h = Object.fromEntries([1, 2, 3, 4, 5].map((j) => [j, [["07:30", "12:00"], ["13:00", "16:30"]] as [string, string][]]));
  const le = (iso: string) => ouverture(h, ["2027-01-01"], new Date(iso));
  assert.deepEqual(le("2026-12-30T08:00:00Z"), { ouvert: true, texte: "Ouvert jusqu’à 12 h" });
  assert.deepEqual(le("2026-12-30T12:30:00Z"), { ouvert: false, texte: "Fermé, ouvre à 13 h" });
  assert.deepEqual(le("2026-12-31T18:00:00Z"), { ouvert: false, texte: "Fermé, ouvre lundi à 7 h 30" });
  assert.equal(ouverture({}, []).texte, "Fermé");
});

test("textes", () => {
  assert.equal(slugifier("Mairie de l’Été  n°1"), "mairie-de-l-ete-n-1");
  assert.equal(composerAnnonce("Ticket {numero}. {guichet}.", "A012", "Box 2"), "Ticket A, 12. Box 2.");
  assert.equal(encreSur("#00664a"), "#ffffff");
  assert.equal(encreSur("#ffdd55"), "#0f211a");
});

test("chaque client est cloisonné à son adresse", async () => {
  const { orgDeLHote, horsDeChezElle } = await import("../src/lib/domaine/adresse.ts");
  assert.equal(orgDeLHote("siloe.montour.ci", "montour.ci"), "siloe");
  assert.equal(orgDeLHote("SILOE.montour.ci:3000", "montour.ci"), "siloe");
  for (const h of ["montour.ci", "www.montour.ci", "fauxmontour.ci", null]) assert.equal(orgDeLHote(h, "montour.ci"), null);
  for (const p of ["/lieu/siloe", "/ecran/siloe/siege", "/admin/siloe", "/connexion", "/agent"]) assert.equal(horsDeChezElle(p, "siloe"), false, p);
  for (const p of ["/lieu/autre", "/ecran/autre/x", "/admin/autre", "/super", "/lieu/%E0"]) assert.equal(horsDeChezElle(p, "siloe"), true, p);
});

test("statistiques : jours entiers, période précédente et semaines", () => {
  const p = lirePeriode("7");
  assert.deepEqual(intervalle(p, "2026-03-03"), { de: "2026-02-24", a: "2026-03-02", avant: { de: "2026-02-17", a: "2026-02-23" } });
  assert.deepEqual(intervalle(lirePeriode("jour"), "2026-03-03"), { de: "2026-03-03", a: "2026-03-03", avant: null });
  assert.equal(lirePeriode("n'importe quoi").jours, 7);
  assert.equal(joursEntre("2026-02-27", "2026-03-02").length, 4);
  assert.equal(lundi("2026-03-01"), "2026-02-23"); // un dimanche
  assert.equal(lundi("2026-03-02"), "2026-03-02");
});

test("statistiques : textes et graduations", () => {
  assert.deepEqual([null, 0.4, 12.4, 59.7, 65].map(direMinutes), ["–", "< 1 min", "12 min", "1 h 00", "1 h 05"]);
  assert.equal(direEcart(8, 12, 7, "min"), "4 min de moins que les 7 jours précédents");
  assert.equal(direEcart(150, 100, 30, "%"), "50 % de plus que les 30 jours précédents");
  assert.equal(direEcart(5, null, 7, "min"), null);
  assert.deepEqual(graduations(37), [0, 10, 20, 30, 40]);
  assert.deepEqual(graduations(0), [0, 1]);
  for (const m of [0.3, 1, 7, 99, 100, 1234]) { const g = graduations(m); assert.ok(g.at(-1)! >= m && g.length <= 6, String(m)); }
});

test("l'export s'ouvre dans Excel et n'exécute aucune formule", () => {
  const csv = versCsv(["Nom", "Min"], [["=HYPERLINK(\"x\")", 3.14], ["Accueil; caisse", null]]);
  assert.equal(csv, "\uFEFFNom;Min\r\n\"'=HYPERLINK(\"\"x\"\")\";3,1\r\n\"Accueil; caisse\";\r\n");
});
