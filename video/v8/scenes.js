// Vidéo 8 : ouvrir MonTour chez vous.
const DEBUTS = { "v8-01": 3.7, "v8-02": 11.4, "v8-03": 20.8, "v8-04": 29.2, "v8-05": 36.9, "v8-06": 46.2, "v8-07": 55.4, "v8-08": 60.6 };
const DUREE = 75.2, SANS_SOUS_TITRE = ["v8-08"]; // cette réplique est écrite à l'image
const D = (n) => DEBUTS[`v8-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Ouvrir MonTour chez&nbsp;vous");

const RUE = `<div class="plein" style="background:linear-gradient(#cfeaf0,#f8f1df)"></div><div class="abs" style="left:0;top:800px;width:1920px;height:280px;background:#e2b27c"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:30px"></div>`;
const maison = (cl, genre, nom, style) => `<div class="abs ${cl}" style="${style};transform-origin:50% 100%">${facade(genre, nom)}</div>`;
const allumer = (e, oui) => e.querySelector(".vitres").setAttribute("fill", oui ? "#ffc760" : "#8fa8ad");
/** La maison qui s'éveille, à droite de l'ordinateur. */
const VOISINE = "left:1440px;top:215px;width:425px";
const luire = (e, t, a) => { e.style.background = t > a ? `rgb(255 138 31 / ${0.3 * (1 - P(t, a + 0.9, a + 1.6, E.lin))})` : ""; };

// ---------- 1. Quatre maisons ----------
const F1 = 11, F2 = 20.4, F3 = 28.8, F4 = 36.5, F5 = 45.8, F6 = 55, F7 = 60.2, F8 = 66.2;
const RUES = [["clinique", 0.96], ["mairie", 1.96], ["banque", 2.92], ["universite", 3.6]];
scene(3.3, F1, `${RUE}${RUES.map(([g], i) => maison("m" + i, g, undefined, `left:${70 + i * 460}px;top:226px;width:400px`)).join("")}
  <div class="abs plaque" style="left:660px;top:64px;width:600px;height:130px;border-radius:30px;background:#00664a;color:#fff;display:flex;align-items:center;justify-content:center;gap:26px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .25)"><div style="width:104px">${logo(true, "")}</div><div class="titre" style="font-size:84px">MonTour</div></div>`, (t0, s) => {
  const t = t0 + 3.3;
  RUES.forEach(([, a], i) => { const e = s.q(".m" + i), q = D("01") + a; allumer(e, t > q); S(e, { s: 1 + 0.06 * (P(t, q, q + 0.25) - P(t, q + 0.5, q + 0.9)) }); });
  paraitre(s, "plaque", t, D("01") + 5.3, F1 + 0.6);
});

// ---------- 2. On ouvre la maison ----------
const MAISONS = [["Centre des impôts du Plateau fleuri", "Impôts, 1 site"], ["Hôpital des Palmiers", "Hôpital, 1 site"], ["Mairie des Lagunes", "Mairie, 2 sites"]];
scene(F1, F2, `${BUREAU}${maison("chez", "clinique", "Clinique du Baobab", VOISINE)}${fenetre(ecran("orgs", L, H, Z, pageMonTour("Organisations", organisations(MAISONS))))}${anneau("n1")}${doigt("t1")}${doigt("t2")}`, (t0, s) => {
  const t = t0 + F1, d = dans("orgs"), q = D("02") + 8.55, choix = D("02") + 3.9;
  parcourir("orgs", t, [[F1 + 1.4, "#ajout", 30], [D("02") + 4.6, "#noms", 110]]);
  pointer(s, "t1", t, choix, "orgs", "#ty0", 0.8); if (t < D("02") + 4.6) entourer(s, "n1", t, choix, D("02") + 4.6, "orgs", "#ty0"); else s.q(".n1").style.opacity = 0;
  ecrire(d, "nom", "Clinique du Baobab", t, D("02") + 4.9, 0.05); ecrire(d, "site", "Siège", t, D("02") + 5.9, 0.06); ecrire(d, "admin", "Docteur Kouamé", t, D("02") + 6.4, 0.05); ecrire(d, "identifiant", "a.kouame", t, D("02") + 7.3, 0.05);
  presser(d, "creer", q, t); pointer(s, "t2", t, q, "orgs", "#creer", 0.85);
  const e = s.q(".chez"); allumer(e, false); S(e, { y: (1 - P(t, D("02") + 1.2, D("02") + 1.9, E.out5)) * 900 });
});

// ---------- 3. Déjà meublée ----------
const CLIN = { nom: "Équipe MonTour", org: "Clinique du Baobab", site: "Siège", couleur: LAGON, retour: true };
const JOUR = ["07:30", "17:00"], SEM = [JOUR, JOUR, JOUR, JOUR, JOUR, JOUR, null];
scene(F2, F3, `${BUREAU}${maison("chez", "clinique", "Clinique du Baobab", VOISINE)}${pages([["services", pageSite("Services", services([["A", "Accueil", 4], ["B", "Caisse", 3], ["C", "Médecine générale", 15], ["D", "Laboratoire", 8]]), CLIN)], ["guichets", pageSite("Guichets", guichets([["Accueil"], ["Caisse"], ["Box 1"], ["Box 2"], ["Prélèvements"]]), CLIN)], ["horaires", pageSite("Site et horaires", horaires(SEM, "Siège", ""), CLIN)]])}`, (t0, s) => {
  const t = t0 + F2, pG = D("03") + 3.65, pH = D("03") + 4.55;
  montrer(s, t, [["services", 0], ["guichets", pG], ["horaires", pH]]);
  parcourir("services", t, [[F2 + 0.6, "#contenu", 90]]); parcourir("guichets", t, [[0, "#contenu", 90]]); parcourir("horaires", t, [[0, "#horaires", 40]]);
  ["A", "B", "C", "D"].forEach((x, i) => luire(dans("services").getElementById("sv" + x), t, D("03") + 1.3 + i * 0.25)); dans("services").getElementById("lettre").value = "E";
  voir(dans("guichets").getElementById("reussi"), false); voir(dans("horaires").getElementById("reussi"), false);
  const e = s.q(".chez"), a = D("03") + 0.7; allumer(e, t > a); S(e, { s: 1 + 0.05 * (P(t, a, a + 0.25) - P(t, a + 0.5, a + 0.9)) });
});

// ---------- 4. Un métier nouveau ----------
scene(F3, F4, `${BUREAU}${maison("chez", "universite", undefined, VOISINE)}${fenetre(ecran("types", L, H, Z, pageMonTour("Types d’établissement", typesEtab([["Hôpital", "3 démarches, 4 services, 5 guichets"], ["Impôts", "3 démarches, 3 services, 3 guichets"], ["Mairie", "4 démarches, 3 services, 3 guichets"], ["Université", "4 démarches, 3 services, 6 guichets", "neuf"]]))))}${doigt("t3")}`, (t0, s) => {
  const t = t0 + F3, d = dans("types"), q = D("04") + 4.9, cree = t > q + 0.4;
  voir(d.getElementById("neuf"), cree); voir(d.getElementById("reussi"), cree); luire(d.getElementById("neuf"), t, q + 0.7);
  ecrire(d, "nom", cree ? "" : "Université", t, D("04") + 2.7, 0.06); ecrire(d, "description", cree ? "" : "Inscriptions, bourses et diplômes.", t, D("04") + 3.5, 0.032);
  parcourir("types", t, [[F3 + 0.5, "#contenu", 90], [D("04") + 1.9, "#ajout", 30], [q + 0.5, "#liste", 60]]); presser(d, "creer", q, t); pointer(s, "t3", t, q, "types", "#creer", 0.85);
  const e = s.q(".chez"); allumer(e, cree); S(e, { y: (1 - P(t, D("04") + 0.3, D("04") + 1, E.out5)) * 900 });
});

// ---------- 5. On allume, on éteint ----------
const OUTILS = [["o0", "accueil", "Borne", 0], ["o1", "calendrier", "Rendez-vous", 6], ["o2", "content", "Avis", 3], ["o3", "tableur", "Statistiques", 4]], DITS = [3.2, 4.08, 5.12, 5.84];
scene(F4, F5, `${BUREAU}${fenetre(ecran("modules", L, H, Z, pageOrg("Réglages", groupe("modules", modules()), { nom: "Équipe MonTour", type: "Hôpital", org: "Clinique du Baobab", adresse: "montour-ci.onrender.com/clinique-du-baobab", couleur: LAGON })))}
  ${OUTILS.map(([cl, ic, mot], i) => `<div class="abs ${cl}" style="left:1420px;top:${80 + i * 186}px;width:440px;height:160px;padding:0 34px;border-radius:26px;background:#fff;display:flex;align-items:center;gap:30px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div class="dessin" style="width:92px;line-height:0">${IC[ic]}</div><div class="titre" style="font-size:42px">${mot}</div></div>`).join("")}${anneau("n5")}${doigt("t5")}${doigt("t6")}`, (t0, s) => {
  const t = t0 + F4, d = dans("modules"), q = D("05") + 7.2, q2 = D("05") + 8.2, etat = { 6: t > q, 3: t < q2 };
  d.getElementById("m6").checked = etat[6]; d.getElementById("m3").checked = etat[3]; pied(d, t > q ? "change" : ""); parcourir("modules", t, [[F4 + 0.6, "#l-m0", 60]]);
  OUTILS.forEach(([cl, , , n], i) => { paraitre(s, cl, t, D("05") + DITS[i], F5 + 0.6); const oui = etat[n] ?? true, e = s.q("." + cl); e.querySelector(".dessin").style.color = oui ? "#00664a" : "#b3c0ba"; e.querySelector(".titre").style.color = oui ? "#0f211a" : "#91a39b"; });
  const k = DITS.findLastIndex((x) => t > D("05") + x); if (k >= 0 && t < D("05") + 6.6) entourer(s, "n5", t, D("05") + DITS[k], D("05") + (DITS[k + 1] ?? 6.6), "modules", "#l-m" + OUTILS[k][3]); else s.q(".n5").style.opacity = 0;
  pointer(s, "t5", t, q, "modules", "#m6", 0.5); pointer(s, "t6", t, q2, "modules", "#m3", 0.5);
});

// ---------- 6. Chaque maison a ses clés ----------
const verrou = (cl, x) => `<div class="abs ${cl}" style="left:${x}px;top:590px;width:190px;height:190px;border-radius:50%;background:#ff8a1f;color:#0f211a;display:grid;place-items:center;line-height:0;box-shadow:0 14px 0 -6px rgb(15 33 26 / .25)"><div style="width:112px">${IC.cadenas}</div></div>`;
scene(F5, F6, `${RUE}<svg class="plein" viewBox="0 0 1920 1080">${palmier(960, 806, 430, "#1f7a52", "#7b5233")}</svg>${maison("ma", "hopital", undefined, "left:250px;top:152px;width:450px")}${maison("mb", "mairie", undefined, "left:1220px;top:152px;width:450px")}${verrou("va", 610)}${verrou("vb", 1120)}`, (t0, s) => {
  const t = t0 + F5, tour = [[2.96, 5.6, "ma", "mb", "vb"], [5.92, 8.6, "mb", "ma", "va"]]; const etats = { ma: 0, mb: 0, va: 0, vb: 0 }, ombre = { ma: 0, mb: 0 };
  for (const [a, b, qui, autre, v] of tour) { const k = P(t, D("06") + a, D("06") + a + 0.4) - P(t, D("06") + b - 0.3, D("06") + b, E.lin); etats[qui] += k * 0.05; ombre[autre] += k; etats[v] += k * (0.18 + 0.05 * Math.sin((t - a) * 7)); }
  for (const m of ["ma", "mb"]) { allumer(s.q("." + m), ombre[m] < 0.5); S(s.q("." + m), { s: 1 + etats[m] }); s.q("." + m).style.filter = `brightness(${1 - 0.35 * ombre[m]})`; }
  ["va", "vb"].forEach((v, i) => { const e = P(t, D("06") + 1.2 + i * 0.35, D("06") + 1.7 + i * 0.35, E.back ?? E.out5); S(s.q("." + v), { s: e * (1 + etats[v]), op: P(t, D("06") + 1.2 + i * 0.35, D("06") + 1.4 + i * 0.35, E.lin) }); });
});

// ---------- 7. Essayez, puis appelez ----------
scene(F6, F7, `${BUREAU}<div class="abs essai" style="left:190px;top:120px;width:700px;height:760px;border-radius:40px;background:#fff;text-align:center;padding-top:52px;box-shadow:0 20px 0 -8px rgb(15 33 26 / .18)"><div style="width:480px;margin:0 auto;line-height:0">${QR.site}</div><div class="titre" style="font-size:46px;margin-top:40px;color:#00664a">montour-ci.onrender.com</div></div>
  <div class="abs appel" style="left:1030px;top:120px;width:700px;height:760px;border-radius:40px;background:#00664a;color:#fff;text-align:center;padding-top:90px;box-shadow:0 20px 0 -8px rgb(15 33 26 / .25)"><div class="rond" style="width:300px;height:300px;margin:0 auto;border-radius:50%;background:#ff8a1f;color:#0f211a;display:grid;place-items:center;line-height:0"><div style="width:170px">${IC.telephone}</div></div><div class="titre" style="font-size:62px;margin-top:66px">+225 07 88 20 78 18</div><div style="font-size:38px;margin-top:10px">Téléphone et WhatsApp</div></div>`, (t0, s) => {
  const t = t0 + F6, a = D("07") + 1.7; S(s.q(".essai"), { y: (1 - P(t, D("07") + 0.05, D("07") + 0.7, E.out5)) * 1000 }); S(s.q(".appel"), { y: (1 - P(t, a, a + 0.7, E.out5)) * 1000 });
  S(s.q(".rond"), { r: t > a + 0.7 && t < a + 1.9 ? Math.sin(t * 34) * 5 : 0 });
});

// ---------- 8. Votre tour arrive ----------
scene(F7, F8, `<div class="plein" style="background:#00664a"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:66px"></div><div class="abs pagne" style="left:0;top:1014px;width:1920px;height:66px"></div>
  <div class="abs l1" style="left:0;top:220px;width:1920px;display:flex;align-items:center;justify-content:center;gap:50px;color:#fff"><div style="width:220px">${logo(true, "")}</div><div class="titre" style="font-size:210px;line-height:1">MonTour</div></div>
  <div class="abs l2 titre" style="left:0;top:540px;width:1920px;text-align:center;color:#ffc760;font-size:84px">Votre tour arrive.</div><div class="abs l3 titre" style="left:0;top:690px;width:1920px;text-align:center;color:#fff;font-size:56px">Pas besoin de faire la queue.</div><div class="abs l4" style="left:0;top:880px;width:1920px;text-align:center;color:#fff;font-size:40px;font-weight:700">Fait en Côte d’Ivoire</div>`, (t0, s) => {
  const t = t0 + F7; [["l1", 0.1], ["l2", 1.9], ["l3", 3.5], ["l4", 4.3]].forEach(([c, a]) => S(s.q("." + c), { y: (1 - P(t, D("08") + a, D("08") + a + 0.6, E.out5)) * 50, op: P(t, D("08") + a, D("08") + a + 0.4) }));
});
fermeture(F8, DUREE);
