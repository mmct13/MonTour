// Vidéo 7 : préparer la maison, avec Madame Aya.
const DEBUTS = { "v7-01": 3.7, "v7-02": 11.3, "v7-03": 19.6, "v7-04": 27.5, "v7-05": 39.3, "v7-06": 51.1, "v7-07": 59.2, "v7-08": 66.6, "v7-09": 73.7, "v7-10": 78.1, "v7-11": 86.5 };
const DUREE = 96.6;
const D = (n) => DEBUTS[`v7-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Préparer la maison, avec Madame&nbsp;Aya");

// ---------- 1. Une mairie, deux lieux ----------
const F1 = 10.9, F4 = D("05") - 0.5, F5 = D("06") - 0.5, F6 = D("06") + 4.3, F8 = D("09") - 0.5, F10 = D("11") - 0.6;
scene(3.3, F1, `<div class="plein" style="background:linear-gradient(#cfeaf0,#f8f1df)"></div><div class="abs" style="left:0;top:800px;width:1920px;height:280px;background:#e2b27c"></div><svg class="plein" viewBox="0 0 1920 1080">${palmier(80, 806, 400, "#1f7a52", "#7b5233")}${palmier(1830, 806, 430, "#1f7a52", "#7b5233")}</svg>
  <div class="abs f1" style="left:190px;top:150px;width:450px">${facade("mairie", "Mairie principale")}</div><div class="abs f2" style="left:1270px;top:150px;width:450px">${facade("mairie", "Annexe du marché")}</div>
  <div class="abs aya meme-parle" style="left:800px;top:260px;width:320px">${debout(AYA)}</div>`, (t0, s) => {
  const t = t0 + 3.3; parler(s, t, D("01") + 0.2, D("01") + 6.5); S(s.q(".aya"), { r: Math.sin(t * 1.5) * 0.8 });
  [["f1", D("01") + 3.9], ["f2", D("01") + 5.3]].forEach(([c, a]) => { const k = P(t, a, a + 0.5); S(s.q("." + c), { s: 1 + 0.05 * k }); s.q(`.${c} .vitres`).setAttribute("fill", t > a ? "#ffc760" : "#8fa8ad"); });
});

// ---------- 2 à 4. Les lieux, les services, les démarches ----------
const AP = { ...AYA, gauche: [[60, 286], [40, 300]] }, BLEU = { nom: "Madame Aya", couleur: MARINE };
const COTE = `<div class="abs cote" style="left:0;top:0"><div class="abs aya" style="left:1530px;top:270px;width:270px">${debout(AP)}</div>${meuble(1490, 360, "Administration")}</div>`;
const lettre = (cl, l, mot, y) => `<div class="abs ${cl}" style="left:1430px;top:${y}px;width:420px;padding:22px 28px;border-radius:26px;background:#fff;display:flex;align-items:center;gap:26px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div class="titre" style="font-size:120px;color:#00664a;line-height:1;width:92px;text-align:center">${l}</div><div class="titre" style="font-size:42px">${mot}</div></div>`;
const SITE_AYA = { nom: "Madame Aya", retour: true }, luire = (e, t, a) => { e.style.background = t > a ? `rgb(255 138 31 / ${0.3 * (1 - P(t, a + 0.9, a + 1.6, E.lin))})` : ""; };
scene(F1, F4, `${BUREAU}${COTE}${pages([["sites", pageOrg("Sites", sites([["Annexe du Marché", "Quartier Commerce", 0, "neuf"], ["Mairie principale", "Quartier Administratif", 14]]) + ajoutSite())], ["services", pageSite("Services", services([["A", "État civil", 8], ["B", "Légalisation", 4], ["C", "Mariages", 20]]), SITE_AYA)], ["demarches", pageSite("Démarches", demarches(), SITE_AYA)]])}
  ${lettre("la1", "A", "État civil", 120)}${lettre("la2", "B", "Légalisation", 370)}${lettre("la3", "C", "Mariages", 620)}${carte("k-bebe", IC.bebe, "Naissance", "left:1440px;top:190px;width:390px", 230)}
  ${anneau("n1")}${["t1", "t2"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + F1, d = dans("sites"), m = dans("demarches"), q = D("02") + 6.6, q2 = D("04") + 10.35, pS = D("03") - 0.4, pD = D("04") - 0.4, cree = t > q + 0.4;
  montrer(s, t, [["sites", 0], ["services", pS], ["demarches", pD]]);
  voir(d.getElementById("neuf"), cree); voir(d.getElementById("reussi"), cree); luire(d.getElementById("neuf"), t, q + 0.4);
  ecrire(d, "nom", cree ? "" : "Annexe du Marché", t, D("02") + 4.1, 0.06); ecrire(d, "adresse", cree ? "" : "Quartier Commerce", t, D("02") + 5.3, 0.05);
  parcourir("sites", t, [[D("02") + 1.2, "#contenu", 40]]); presser(d, "creer", q, t); pointer(s, "t1", t, q, "sites", "#creer", 0.8);
  parcourir("services", t, [[pS + 0.6, "#contenu", 90]]);
  ["A", "B", "C"].forEach((x, i) => luire(dans("services").getElementById("sv" + x), t, D("03") + 5.5 + i * 0.35));
  ["la1", "la2", "la3"].forEach((c, i) => paraitre(s, c, t, D("03") + 5.5 + i * 0.35, pD + 0.3));
  // La démarche, champ par champ.
  const mise = t > q2 + 0.4; voir(m.getElementById("neuf"), mise); luire(m.getElementById("neuf"), t, q2 + 0.4);
  ecrire(m, "nom", "Extrait d’acte de naissance", t, D("04") + 0.6, 0.05); ecrire(m, "description", "Obtenir une copie de l’extrait.", t, D("04") + 2.3, 0.045);
  ecrire(m, "pieces", "Ancien extrait ou numéro de l’acte\nPièce d’identité du demandeur", t, D("04") + 4.5, 0.026); m.getElementById("icone").value = t > D("04") + 7.2 ? "Naissance" : "Aucune"; ecrire(m, "prix", "500 F CFA", t, D("04") + 9.3, 0.07);
  parcourir("demarches", t, [[pD + 0.4, "#ajout", 40], [D("04") + 3.7, "#pieces", 180]]); presser(m, "ajouter", q2, t); pointer(s, "t2", t, q2, "demarches", "#ajouter", 0.8);
  entourer(s, "n1", t, D("04") + 6.7, D("04") + 8.9, "demarches", "#icone");
  S(s.q(".cote"), { x: Math.max(P(t, D("03") + 4.8, D("03") + 5.4, E.in) - P(t, pD + 0.4, pD + 1), P(t, D("04") + 6.3, D("04") + 6.9, E.in)) * 700 });
  paraitre(s, "k-bebe", t, D("04") + 7.2, F4 + 0.6);
});

// ---------- 5. L'équipe ----------
const buste = (o) => debout(o).replace('viewBox="0 0 300 620"', 'viewBox="40 20 220 250"').replace('overflow="visible"', 'overflow="hidden"');
const membre = (cl, o, nom, mot, y) => `<div class="abs ${cl}" style="left:1420px;top:${y}px;width:440px;padding:22px 26px;border-radius:28px;background:#fff;display:flex;align-items:center;gap:24px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="width:170px;border-radius:20px;overflow:hidden;background:#e6efe9;line-height:0">${buste(o)}</div><div><div class="titre" style="font-size:38px">${nom}</div><div class="voit" style="font-size:32px;font-weight:700;margin-top:8px;color:#00664a">${mot}</div></div></div>`;
const JEAN = { ...AGENT, objet: '<path d="M150 200l-9 14 9 62 9-62z" fill="#00664a"/>' };
scene(F4, F5, `${BUREAU}${COTE}${fenetre(ecran("equipe", L, H, Z, pageOrg("Équipe", equipe([["Madame Aya", "Administrateur"], ["Madame Bamba", "Agent · Mairie principale · Légalisation, Mariages"], ["Monsieur Jean", "Agent · Mairie principale · État civil, Légalisation", "jean"], ["Madame Koné", "Responsable de site · Mairie principale", "kone"]], ["Agent", "Responsable de site", "Administrateur"], ["Annexe du Marché", "Mairie principale"]))))}
  ${membre("p1", JEAN, "Monsieur Jean", "Son guichet", 130)}${membre("p2", KONE, "Madame Koné", "Son site", 450)}${anneau("n4")}`, (t0, s) => {
  const t = t0 + F4; parcourir("equipe", t, [[F4 + 0.6, "#contenu", 90]]);
  if (t < D("05") + 4.6) entourer(s, "n4", t, D("05") + 2.6, D("05") + 4.5, "equipe", "#jean"); else entourer(s, "n4", t, D("05") + 4.8, D("05") + 6.9, "equipe", "#kone");
  S(s.q(".cote"), { x: P(t, D("05") + 1.9, D("05") + 2.5, E.in) * 700 }); paraitre(s, "p1", t, D("05") + 2.7, F5 + 0.6); paraitre(s, "p2", t, D("05") + 4.9, F5 + 0.6);
  s.qa(".voit").forEach((e, i) => { e.style.opacity = P(t, D("05") + 9 + i * 0.4, D("05") + 9.4 + i * 0.4, E.lin); });
});

// ---------- 6. Le logo, les couleurs, les mots ----------
scene(F5, F6, `${BUREAU}${COTE}${fenetre(ecran("identite", L, H, Z, pageOrg("Nom et logo", identite())))}${anneau("n5")}${doigt("t3")}`, (t0, s) => {
  const t = t0 + F5, d = dans("identite"), a = D("06") + 2.9, q = D("06") + 3.85;
  voir(d.getElementById("logoPose"), t > a); d.getElementById("nomFichier").textContent = t > a ? "logo-mairie.png" : "Aucun fichier choisi"; voir(d.getElementById("reussi"), false);
  parcourir("identite", t, [[F5 + 0.8, "#contenu", 90]]); if (t > a) entourer(s, "n5", t, a + 0.05, q + 0.2, "identite", "#logoPose"); else s.q(".n5").style.opacity = 0;
  presser(d, "enregistrer", q, t); pointer(s, "t3", t, q, "identite", "#enregistrer", 0.8);
});
const G = [1280, 640, 1.38], CADRE = "left:77px;top:36px", LARGE = { large: "max-w-6xl" };
const TV = { org: "Mairie des Lagunes", site: "Mairie principale", heure: "09:12", numero: "A012", guichet: "Guichet 2", appele: false, avant: [["A011", "Guichet 1"], ["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"]], services: [["A", "État civil", "10 à 20 min"], ["B", "Légalisation", "5 à 10 min"], ["C", "Mariages", "Moins de 5 min"]] };
const vuesCouleur = (n) => [["Accueil", cadre(`${n}0`, 390, 780, 0.897, ecranAccueil())], ["Écran TV", cadre(`${n}1`, 1280, 720, 0.4375, ecranTV(TV))]];
const dedans = (d, id) => d.getElementById(id).contentDocument;
const F7 = D("07") - 0.4, F7B = D("08") - 0.4;
scene(F6, F7, `${BUREAU}${pages([["couleurs", pageOrg("Réglages", groupe("apparence", couleurs(), vuesCouleur("ca")), LARGE)], ["mots", pageOrg("Réglages", groupe("general", section("Vocabulaire", `${champ("Une personne", "un", { valeur: "usager" })}${champ("Plusieurs personnes", "des", { valeur: "usagers" })}<div>${champ("Le lieu d’appel", "lieu", { valeur: "guichet" })}${remettre("remMot", "guichet")}</div>`)), { ...LARGE, couleur: MARINE })]], CADRE, G)}${doigt("t4")}${doigt("t5")}`, (t0, s) => {
  const t = t0 + F6, d = dans("couleurs"), m = dans("mots"), k = P(t, D("06") + 4.75, D("06") + 5.25, E.lin), q = D("06") + 5.6, suite = q + 0.55;
  const mix = (a, b) => `#${[1, 3, 5].map((i) => Math.round(mel(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("")}`, c = mix(VERT, MARINE);
  montrer(s, t, [["couleurs", 0], ["mots", suite]]);
  d.getElementById("couleur").value = c; choisirVue(d, 0); poserLogo(dedans(d, "ca0")); teinter(dedans(d, "ca0"), c); voir(d.getElementById("rem"), k > 0); if (t > q + 0.4) teinter(d, MARINE);
  pied(d, k === 0 ? "" : t < q + 0.4 ? "change" : "enregistre"); presser(d, "enregistrer", q, t); parcourir("couleurs", t, [[0, "#apercu", 24]]); pointer(s, "t4", t, q, "couleurs", "#enregistrer", 0.8);
  // Ses mots à elle : « guichet » devient « bureau ».
  const mot = D("06") + 6.5, q2 = D("06") + 7.35; if (t < mot) m.getElementById("lieu").value = "guichet"; else ecrire(m, "lieu", "bureau", t, mot, 0.08);
  voir(m.getElementById("remMot"), t > mot); pied(m, t < mot ? "" : t < q2 + 0.4 ? "change" : "enregistre"); presser(m, "enregistrer", q2, t); parcourir("mots", t, [[0, "#contenu", 10]]); pointer(s, "t5", t, q2, "mots", "#enregistrer", 0.8);
});

// ---------- 7. La borne, l'écran, le ticket ----------
const BL = { ...LARGE, couleur: MARINE }, pB = D("07") + 2.45, pT = D("07") + 4.15;
const G_BORNE = groupe("borne", section("", `${caseOui("Afficher le temps d’attente", "b0", true)}${caseOui("Demander si la personne est prioritaire", "b1", true)}${caseOui("Bouton « Écouter »", "b2", true, "Lit les choix à voix haute.")}`) + section("Textes", `${champ("Bouton de lecture", "lecture", { valeur: "Écouter" })}${champ("Phrase lue après la question", "phrase", { valeur: "Touchez votre choix." })}`), [["Borne", cadre("apB", 900, 1200, 0.583, ecranBorne({ numero: "A021", couleur: MARINE }))]]);
const G_ECRAN = groupe("ecran", section("À l’écran", `${caseOui("Temps d’attente par service", "e0", true)}${caseOui("QR code pour prendre un ticket", "e1", true)}${caseOui("Horloge", "e2", true)}${zone("Messages en bas de l’écran", "messages", "Un par ligne. S’il y en a plusieurs, ils se suivent.", "", 3)}`), [["Écran TV", cadre("apE", 1280, 720, 0.405, ecranTV({ ...TV, couleur: MARINE }))]]);
const G_TICKET = groupe("impression", section("Sur le ticket", `${caseOui("Logo", "i0", false)}${caseOui("Nombre de personnes avant", "i1", true)}${caseOui("Étapes du parcours", "i2", true)}${caseOui("Pièces à préparer", "i3", true)}${caseOui("Priorité", "i4", true)}${caseOui("QR code de suivi", "i5", true)}${caseOui("Date et heure", "i6", true)}`), [["Papier", cadre("apT", 340, 640, 1, `<div id="logoTicket" class="pt-4"><div class="mx-auto size-16">${LOGO_MAIRIE}</div></div>${ecranPapier({ numero: "A012", demarche: "Extrait d’acte de naissance", avant: "3 personnes avant vous", quand: "13 janvier 2027, 09:12", pieces: ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"] })}`)]]);
const seule = (d) => d.querySelectorAll(".etape").forEach((x) => { x.style.display = x.id === "demarches" ? "" : "none"; });
scene(F7, F7B, `${BUREAU}${pages([["gborne", pageOrg("Réglages", G_BORNE, BL)], ["gecran", pageOrg("Réglages", G_ECRAN, BL)], ["gticket", pageOrg("Réglages", G_TICKET, BL)]], CADRE, G)}${anneau("n6")}${doigt("t6")}`, (t0, s) => {
  const t = t0 + F7, b = dans("gborne"), e = dans("gecran"), i = dans("gticket"), msg = "Bienvenue à la mairie.", q = D("07") + 5.2;
  montrer(s, t, [["gborne", 0], ["gecran", pB], ["gticket", pT]]); seule(dedans(b, "apB")); poserLogo(dedans(b, "apB")); poserLogo(dedans(e, "apE"));
  const phrase = "Touchez votre choix.", dit = D("07") + 0.9; if (t < dit) b.getElementById("phrase").value = phrase; else ecrire(b, "phrase", `${phrase} Merci !`, t + phrase.length * 0.07, dit); pied(b, t > dit + 0.1 ? "change" : "");
  ecrire(e, "messages", msg, t, pB + 0.45, 0.03); pied(e, "change"); dedans(e, "apE").querySelector("footer p").textContent = t > pB + 1.15 ? msg : TV.message ?? "Merci de préparer vos pièces avant votre tour.";
  i.getElementById("i0").checked = t > q; pied(i, t > q ? "change" : ""); voir(dedans(i, "apT").getElementById("logoTicket"), t > q + 0.2); pointer(s, "t6", t, q, "gticket", "#i0", 0.5);
  for (const g of ["gborne", "gecran", "gticket"]) parcourir(g, t, [[0, "#apercu", 24]]);
  if (t < pB) entourer(s, "n6", t, D("07") + 0.8, pB, "gborne", "#phrase"); else s.q(".n6").style.opacity = 0;
});

// ---------- 8. Voir avant d'enregistrer, et revenir en arrière ----------
scene(F7B, F8, `${BUREAU}${fenetre(ecran("essai", ...G, pageOrg("Réglages", groupe("apparence", couleurs(), vuesCouleur("cb")), BL)), CADRE)}${doigt("t7")}`, (t0, s) => {
  const t = t0 + F7B, d = dans("essai"), a = D("08") + 0.6, q2 = D("08") + 4.85, essai = t > a && t < q2 + 0.4, c = essai ? "#a4231a" : MARINE;
  d.getElementById("couleur").value = c; choisirVue(d, 0); poserLogo(dedans(d, "cb0")); teinter(dedans(d, "cb0"), c); pied(d, essai ? "change" : "");
  parcourir("essai", t, [[0, "#apercu", 24]]); presser(d, "annuler", q2, t); pointer(s, "t7", t, q2, "essai", "#annuler", 0.85);
});

// ---------- 9 et 10. Les langues et le journal ----------
const MOTS = [["Déclaration de naissance", "Birth registration"], ["Extrait d’acte de naissance", "Birth certificate copy"], ["Légalisation de documents", "Document certification"], ["Dossier de mariage", "Marriage file"], ["État civil", "Civil registry"]];
const NOTES = [["Équipe : Monsieur Jean (agent) modifié", "Madame Koné, 13 janv. 2027, 09:26"], ["Mairie principale : service « Mariages » modifié", "Madame Aya, 13 janv. 2027, 09:21"], ["Réglages « Couleurs et style » modifiés", "Madame Aya, 13 janv. 2027, 09:14"], ["Mairie principale : démarche « Extrait d’acte de naissance » ajoutée", "Madame Aya, 13 janv. 2027, 09:08"], ["Site « Annexe du Marché » créé", "Madame Aya, 13 janv. 2027, 08:57"]];
const petit = (cl, ic, mot, y) => `<div class="abs ${cl}" style="left:1440px;top:${y}px;width:400px;padding:26px 34px;border-radius:26px;background:#fff;display:flex;align-items:center;gap:32px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="width:120px;color:#00664a;line-height:0">${IC[ic]}</div><div class="titre" style="font-size:56px">${mot}</div></div>`;
scene(F8, F10, `${BUREAU}${COTE}${pages([["langues", pageOrg("Langues", langues([["English", "Proposée aux usagers", "92 textes traduits sur 97"]]), BLEU)], ["anglais", pageOrg("Langues", traduire("English", MOTS.map(([x]) => x)), BLEU)], ["journal", pageOrg("Journal", journal(NOTES), BLEU)]])}
  ${petit("w1", "groupe", "Qui", 130)}${petit("w2", "crayon", "Quoi", 370)}${petit("w3", "horloge", "Quand", 610)}${doigt("t8")}`, (t0, s) => {
  const t = t0 + F8, a = dans("anglais"), j = dans("journal"), q = D("09") + 0.75, p = D("10") - 0.4;
  montrer(s, t, [["langues", 0], ["anglais", q + 0.4], ["journal", p]]); parcourir("langues", t, [[0, "#contenu", 90]]); parcourir("anglais", t, [[q, "#contenu", 90]]); parcourir("journal", t, [[p + 0.5, "#contenu", 90]]);
  pointer(s, "t8", t, q, "langues", "#lg0", 0.3); MOTS.forEach(([, m], i) => ecrire(a, `t${i}`, m, t, D("09") + 1.4 + i * 0.5, 0.022));
  // Les lignes les plus récentes arrivent en haut.
  NOTES.forEach((_, i) => { const e = j.getElementById("n" + i), de = i === 1 ? D("10") + 1.7 : i === 0 ? D("10") + 2.7 : 0; voir(e, t > de); if (i < 2) luire(e, t, de); });
  ["w1", "w2", "w3"].forEach((c, i) => paraitre(s, c, t, D("10") + [5.2, 5.75, 6.5][i], F10 + 0.6)); S(s.q(".cote"), { x: P(t, D("10") + 4.5, D("10") + 5.1, E.in) * 700 });
});

// ---------- 11. Elle ferme son ordinateur ----------
scene(F10, 90.6, `${BUREAU}<div class="abs aya meme-parle" style="left:790px;top:270px;width:330px">${debout({ ...AYA, gauche: [[78, 300], [112, 352]], droite: [[222, 300], [188, 352]] })}</div>${meuble(520, 880, "Mairie des Lagunes")}${PORTABLE("left:845px;top:446px;width:220px")}`, (t0, s) => {
  const t = t0 + F10, k = P(t, D("11") + 2.5, D("11") + 3, E.io); parler(s, t, D("11"), D("11") + 3.05); S(s.q(".aya"), { r: Math.sin(t * 1.7) * 0.9 }); s.q(".couvercle").style.transform = `scaleY(${1 - 0.94 * k})`;
});
fermeture(90.6, DUREE);
