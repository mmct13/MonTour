// Vidéo 6 : bien organiser son site, avec Madame Koné.
const DEBUTS = { "v6-01": 3.7, "v6-02": 12.3, "v6-03": 20.2, "v6-04": 26.5, "v6-05": 33.6, "v6-06": 42, "v6-07": 49.2, "v6-08": 60.1, "v6-09": 68.3, "v6-10": 74.5 };
const DUREE = 84.9;
const D = (n) => DEBUTS[`v6-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Bien organiser son site, avec Madame&nbsp;Koné");

// ---------- 1. Avant, elle devinait ----------
const F1 = 11.9, F5 = D("06") - 0.4, F6 = D("07") - 0.5, F7 = D("08") - 0.5, F9 = D("10") - 0.6;
const ASSISE = { ...KONE, gauche: [[78, 300], [112, 352]], droite: [[222, 300], [188, 352]] };
const bulle = (cl, dessin, x) => `<div class="abs ${cl}" style="left:${x}px;top:120px;width:330px;height:300px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)">${dessin}</div>`;
scene(3.3, F1, `${BUREAU}<div class="abs kone meme-parle" style="left:790px;top:270px;width:330px">${debout(ASSISE)}</div>${meuble(520, 880, "Mairie principale")}${PORTABLE("left:845px;top:446px;width:220px")}
  ${bulle("avant", '<span class="titre" style="font-size:210px;color:#ff8a1f">?</span>', 330)}${bulle("sait", `<div style="width:180px;color:#00664a;line-height:0">${IC.coche}</div>`, 1260)}`, (t0, s) => {
  const t = t0 + 3.3, a = D("01") + 4.6, b = D("01") + 6.4;
  parler(s, t, D("01") + 0.2, D("01") + 7.7); S(s.q(".kone"), { r: Math.sin(t * 1.5) * 0.7 });
  paraitre(s, "avant", t, a, b + 0.2); paraitre(s, "sait", t, b + 0.1, F1 + 1);
});

// ---------- 2 à 5. Les chiffres, un guichet, un agent ----------
const HEURES = [[7, 9], [8, 31], [9, 36], [10, 28], [11, 17], [12, 3], [13, 12], [14, 16], [15, 11], [16, 4]];
const STATS = statistiques7({
  direct: [[14, "personnes en attente"], ["26 min", "attente la plus longue"], [3, "guichets ouverts"]], dates: "Du mercredi 6 janvier au mardi 12 janvier",
  cartes: [["Attente moyenne avant un appel", "18 min", "3 min de moins que les 7 jours précédents"], ["Tickets pris", "835", "6 % de plus que les 7 jours précédents"], ["Durée moyenne au guichet", "7 min"], ["Absents à l’appel", "4 %", "33 sur 824 appels"]],
  heures: HEURES, avis: [["Satisfait", 76], ["Moyen", 16], ["Pas satisfait", 8]], reponses: "412 réponses pour 791 visites terminées.",
  details: tableau("parservice", "Par service", "La durée prévue se règle dans l’onglet Services.", ["Service", "Appels", "Attente", "Au guichet", "Prévu", "Absents"], [["État civil", 452, "21 min", "7 min", "8 min", "5 %"], ["Légalisation", 289, "15 min", "4 min", "4 min", "3 %"], ["Mariages", 83, "9 min", "16 min", "20 min", "2 %"]]),
});
const MEMBRES = [["Madame Bamba", "Agent · Mairie principale · Légalisation, Mariages"], ["Madame Diallo", "Agent · Mairie principale · État civil, Légalisation", "neuf"], ["Monsieur Jean", "Agent · Mairie principale · État civil, Légalisation"], ["Monsieur Yao", "Agent · Mairie principale · État civil"]];
const KP = { ...KONE, gauche: [[60, 286], [40, 300]] };
const COTE = `<div class="abs kone" style="left:1530px;top:270px;width:270px">${debout(KP)}</div>${meuble(1490, 360, "Responsable")}`;
scene(F1, F5, `${BUREAU}${COTE}${pages([["stats", pageSite("Statistiques", STATS)], ["guichets", pageSite("Guichets", guichets([["Guichet 1"], ["Guichet 2"], ["Guichet 3"], ["Guichet 4", "", "neuf"]], false))], ["equipe", pageSite("Équipe", equipe(MEMBRES))]])}
  ${["n1", "n2"].map(anneau).join("")}${["t1", "t2", "t3", "t4", "t5", "t6", "t7"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + F1, g = dans("guichets"), e = dans("equipe"), q1 = D("04") + 1.6, q2 = D("04") + 3, q3 = D("04") + 5.6, q4 = D("05") + 1, q5 = D("05") + 5, q6 = D("05") + 5.6, q7 = D("05") + 6.6;
  montrer(s, t, [["stats", 0], ["guichets", q1 + 0.4], ["equipe", q4 + 0.4]]);
  monter(dans("stats"), t, D("03") + 3.6); remplir(dans("stats"), [1, 1, 1]);
  parcourir("stats", t, [[D("02") + 1.4, 130], [D("03") - 0.6, "#periodes", 30], [D("03") + 2.8, "#heures", 60], [D("04") + 0.5, 0]]);
  if (t < D("03")) entourer(s, "n1", t, D("02") + 4.4, D("02") + 7.3, "stats", "#k0"); else entourer(s, "n1", t, D("03") + 0.6, D("03") + 2.8, "stats", "#c0");
  if (t < q1) entourer(s, "n2", t, D("03") + 5.1, D("04") + 0.5, "stats", "#pic"); else s.q(".n2").style.opacity = 0;
  pointer(s, "t1", t, q1, "stats", "#o3", 0.6);
  // Un guichet de plus.
  const cree = t > q3 + 0.4;
  g.getElementById("ajout").open = t > q2 + 0.2; voir(g.getElementById("neuf"), cree); voir(g.getElementById("reussi"), cree);
  if (cree) g.getElementById("nom").value = ""; else ecrire(g, "nom", "Guichet 4", t, D("04") + 3.9);
  g.getElementById("neuf").style.background = cree ? `rgb(255 138 31 / ${0.3 * (1 - P(t, q3 + 1.2, q3 + 1.9, E.lin))})` : "";
  parcourir("guichets", t, [[q1 + 0.6, "#liste", 90], [q4 - 1, 0]]); presser(g, "ajouter", q3, t);
  pointer(s, "t2", t, q2, "guichets", "#ouvrir", 0.25); pointer(s, "t3", t, q3, "guichets", "#ajouter", 0.8); pointer(s, "t4", t, q4, "guichets", "#o4", 0.6);
  // Et quelqu'un pour le tenir.
  const compte = t > q7 + 0.4; voir(e.getElementById("neuf"), compte);
  ecrire(e, "nom", compte ? "" : "Madame Diallo", t, D("05") + 2.8); ecrire(e, "identifiant", compte ? "" : "m.diallo", t, D("05") + 3.9);
  e.getElementById("s0").checked = t > q5 && !compte; e.getElementById("s1").checked = t > q6 && !compte; presser(e, "creer", q7, t);
  e.getElementById("neuf").style.background = compte ? `rgb(255 138 31 / ${0.3 * (1 - P(t, q7 + 1.2, q7 + 1.8, E.lin))})` : "";
  parcourir("equipe", t, [[q4 + 0.7, "#ajout", 40], [q7 + 0.4, "#liste", 120]]);
  pointer(s, "t5", t, q5, "equipe", "#s0", 0.6); pointer(s, "t6", t, q6, "equipe", "#s1", 0.6); pointer(s, "t7", t, q7, "equipe", "#creer", 0.8);
  S(s.q(".kone"), { r: Math.sin(t * 1.4) * 0.6 });
});

// ---------- 6. Vendredi, on ferme plus tôt ----------
const PLAGES = [...Array(5).fill(["07:30", "16:00"]), null, null];
scene(F5, F6, `${BUREAU}${fenetre(ecran("horaires", L, H, Z, pageSite("Site et horaires", horaires(PLAGES))))}<div class="abs cote" style="left:0;top:0">${COTE}</div>${telephone([["usager", ecranAccueil(DEMARCHES, "14 h")]], "left:1425px;top:36px")}${anneau("n3")}${anneau("n4")}${doigt("t8")}`, (t0, s) => {
  const t = t0 + F5, d = dans("horaires"), q = D("06") + 4, tel = D("06") + 4.5;
  const h = d.getElementById("h41"); h.value = t > D("06") + 3.2 ? "14:00" : "16:00"; h.style.boxShadow = t > D("06") + 2.7 && t < D("06") + 3.7 ? "0 0 0 4px color-mix(in srgb, var(--marque) 30%, #fff)" : "";
  voir(d.getElementById("reussi"), t > q + 0.4); presser(d, "enregistrer", q, t);
  parcourir("horaires", t, [[F5 - 2, "#j4", 60], [q + 0.3, "#fermetures", 160]]);
  if (t < q) entourer(s, "n3", t, D("06") + 0.8, D("06") + 3.8, "horaires", "#j4 > div > div"); else s.q(".n3").style.opacity = 0;
  pointer(s, "t8", t, q, "horaires", "#enregistrer", 0.8);
  S(s.q(".cote"), { x: P(t, tel - 0.9, tel - 0.3, E.in) * 700 }); s.q(".heureTel").textContent = "9:10"; S(s.q(".telephone"), { y: (1 - P(t, tel - 0.5, tel + 0.1, E.out5)) * 1060 });
  montrer(s, t, [["usager", 0]]);
  if (t > tel) entourer(s, "n4", t, tel + 0.3, F6 + 0.3, "usager", "#ouvert"); else s.q(".n4").style.opacity = 0;
});

// ---------- 7. Une borne à l'entrée ----------
const CODE = "hjkm-4728";
scene(F6, F7, `${BUREAU}${fenetre(ecran("bornes", L, H, Z, pageSite("Bornes", bornes(CODE))))}
  <div class="abs cote" style="left:0;top:0">${COTE}</div><div class="abs tablette" style="left:1395px;top:90px;width:480px;height:900px"><div class="abs" style="left:216px;top:640px;width:48px;height:240px;background:#26352e"></div><div class="abs" style="left:110px;top:868px;width:260px;height:26px;border-radius:13px;background:#26352e"></div>
    <div class="telephone" style="left:0;top:0;border-radius:34px;padding:16px"><div style="position:relative;width:448px;height:630px;border-radius:20px;overflow:hidden">${[["activer", ecranActiver(), 460], ["prete", ecranBorne({ numero: "A021" }), 720]].map(([id, c, l]) => `<div class="abs page" data-page="${id}" style="left:0;top:0">${ecran(id, l, Math.round((630 * l) / 448), 448 / l, c)}</div>`).join("")}</div></div></div>
  ${horloge("quart", "left:960px;top:330px;width:330px")}<div class="abs carton k-quart" style="left:945px;top:690px;width:360px;padding:18px;border-radius:24px;background:#fff;text-align:center"><div class="titre" style="font-size:48px">15 minutes</div></div>${anneau("n5")}${doigt("t9")}${doigt("t10")}`, (t0, s) => {
  const t = t0 + F6, d = dans("bornes"), c = dans("activer"), b = dans("prete"), q = D("07") + 2.7, q2 = D("07") + 5.7, cree = t > q + 0.4, prete = t > q2 + 0.4;
  voir(d.getElementById("vide"), !cree); voir(d.getElementById("borne"), cree); voir(d.getElementById("reussi"), cree); d.getElementById("etat").textContent = prete ? "En service" : "En attente d’activation";
  if (cree) d.getElementById("nom").value = ""; else ecrire(d, "nom", "Entrée principale", t, D("07") + 0.7);
  parcourir("bornes", t, [[F6 - 2, "#contenu", 40]]); presser(d, "ajouter", q, t); pointer(s, "t9", t, q, "bornes", "#ajouter", 0.85);
  if (cree) entourer(s, "n5", t, q + 0.6, D("07") + 4.3, "bornes", "#reussi"); else s.q(".n5").style.opacity = 0;
  const arrive = D("07") + 3.4; S(s.q(".cote"), { x: P(t, arrive - 0.8, arrive - 0.2, E.in) * 700 }); S(s.q(".tablette"), { y: (1 - P(t, arrive - 0.4, arrive + 0.3, E.out5)) * 1100 });
  ecrire(c, "code", CODE, t, D("07") + 4.4, 0.11); presser(c, "activer", q2, t); pointer(s, "t10", t, q2, "activer", "#activer", 0.8);
  b.querySelectorAll(".etape").forEach((x) => { x.style.display = x.id === "demarches" ? "" : "none"; }); montrer(s, t, [["activer", 0], ["prete", q2 + 0.4]]);
  const k = P(t, D("07") + 8.4, D("07") + 9.8, E.io); regler(s, "quart", 600 + 15 * k, 15 * k); paraitre(s, "quart", t, D("07") + 7.8, F7 + 0.6); paraitre(s, "k-quart", t, D("07") + 9, F7 + 0.6);
});

// ---------- 8 et 9. Les avis, puis Excel ----------
const JOURS7 = [["06/01/2027", 171, 162, 4, 169, 7, 19], ["07/01/2027", 158, 150, 5, 156, 6, 16], ["08/01/2027", 149, 142, 3, 147, 5, 14], ["11/01/2027", 188, 178, 5, 185, 9, 22], ["12/01/2027", 169, 159, 4, 167, 6, 18]];
const cellule = (x, tete) => `<td style="border:1px solid #c9d2cd;padding:13px 16px;text-align:${typeof x === "number" ? "right" : "left"};${tete ? "font-weight:750;background:#e6efe9;" : ""}white-space:nowrap">${x}</td>`;
const FEUILLE = `<div class="abs feuille" style="left:190px;top:250px;width:1540px;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 30px 0 -12px rgb(15 33 26 / .3)"><div style="background:#1d7044;color:#fff;padding:16px 26px;display:flex;align-items:center;gap:18px"><div style="width:44px;line-height:0">${IC.tableur}</div><div class="titre" style="font-size:36px">Résumé par jour</div></div><table style="border-collapse:collapse;width:100%;font-size:27px">
  <tr>${["Date", "Site", "Tickets", "Terminés", "Annulés", "Appels", "Absents", "Attente moyenne (min)"].map((x) => cellule(x, true)).join("")}</tr>${JOURS7.map(([j, ...n]) => `<tr>${cellule(j)}${cellule("Mairie principale")}${n.map((x) => cellule(x)).join("")}</tr>`).join("")}</table></div>`;
scene(F7, F9, `${BUREAU}${fenetre(ecran("stats2", L, H, Z, pageSite("Statistiques", STATS)))}<div class="abs cote" style="left:0;top:0">${COTE}</div><div class="abs fiches" style="left:0;top:0">${carte("k-oui", IC.content, "Contents", "left:1450px;top:80px;width:370px")}${carte("k-non", IC.triste, "Pas contents", "left:1450px;top:470px;width:370px")}</div>${anneau("n6")}${doigt("t11")}${FEUILLE}`, (t0, s) => {
  const t = t0 + F7, d = dans("stats2"), q = D("09") + 1.9; monter(d, t, 0);
  remplir(d, [P(t, D("08") + 0.3, D("08") + 1.1), P(t, D("08") + 0.6, D("08") + 1.4), P(t, D("08") + 0.9, D("08") + 1.7)]);
  parcourir("stats2", t, [[F7 - 2, "#avis", 190], [D("09") - 0.2, "#excel", 330]]);
  if (t < D("08") + 4.9) entourer(s, "n6", t, D("08") + 2.8, D("08") + 4.8, "stats2", "#a0"); else entourer(s, "n6", t, D("08") + 5.1, D("08") + 7.5, "stats2", "#a2");
  S(s.q(".cote"), { x: P(t, D("08") + 2.2, D("08") + 2.8, E.in) * 700 }); paraitre(s, "k-oui", t, D("08") + 3, q + 1.2); paraitre(s, "k-non", t, D("08") + 5.3, q + 1.2);
  presser(d, "resume", q, t); pointer(s, "t11", t, q, "stats2", "#resume", 0.75); S(s.q(".feuille"), { y: (1 - P(t, q + 0.7, q + 1.3, E.out5)) * 1000 });
});

// ---------- 10. Le directeur appelle ----------
const COMBINE = '<g transform="translate(212 118) rotate(8)"><rect x="-13" y="-42" width="26" height="84" rx="8" fill="#0f211a"/></g>';
scene(F9, 78.9, `${BUREAU}<div class="abs kone meme-parle" style="left:790px;top:270px;width:330px"><div class="la">${debout(ASSISE)}</div><div class="tel" style="position:absolute;inset:0">${debout({ ...KONE, gauche: [[78, 300], [112, 352]], droite: [[258, 262], [216, 146]], objet: VESTE + COMBINE })}</div></div>${meuble(520, 880, "Mairie principale")}${PORTABLE("left:845px;top:446px;width:220px")}
  <div class="abs sonne" style="left:1230px;top:170px;width:190px;height:190px;border-radius:50%;background:#ff8a1f;color:#0f211a;padding:46px;line-height:0">${IC.telephone}</div>`, (t0, s) => {
  const t = t0 + F9, pris = D("10") + 0.35; s.q(".la").style.visibility = t < pris ? "visible" : "hidden"; s.q(".tel").style.visibility = t < pris ? "hidden" : "visible";
  parler(s, t, D("10") + 0.1, D("10") + 3); S(s.q(".kone"), { r: Math.sin(t * 1.6) * 0.8 });
  S(s.q(".sonne"), { r: t < pris ? Math.sin(t * 40) * 9 : 0, s: P(t, F9, F9 + 0.3, E.rebond), op: 1 - P(t, pris + 0.3, pris + 0.6, E.lin) });
});
fermeture(78.9, DUREE);
