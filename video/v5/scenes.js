// Vidéo 5 : au guichet avec Monsieur Jean.
const DEBUTS = { "v5-01": 3.7, "v5-02": 14.7, "v5-03": 24.2, "v5-04": 33.3, "v5-05": 41.9, "v5-06": 50.6, "v5-07": 57.4, "v5-08": 67.6, "v5-09": 75.3, "v5-10": 83.9, "v5-11": 92.1, "v5-12": 98.9 };
const DUREE = 109.3;
const D = (n) => DEBUTS[`v5-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Au guichet avec Monsieur&nbsp;Jean");

const CRAVATE = '<path d="M150 200l-9 14 9 62 9-62z" fill="#00664a"/>';
const JEAN = { ...AGENT, objet: CRAVATE };
const NAISSANCE = "Extrait d’acte de naissance", PIECES = ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"];
const BUREAU = `<div class="plein" style="background:#e6efe9"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#c3d3ca"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:30px"></div>`;
const comptoir = (x, w = 520, mot = "Guichet 2") => `<div class="abs" style="left:${x}px;top:610px;width:${w}px;height:330px;border-radius:14px 14px 0 0;background:#00664a"></div><div class="abs" style="left:${x - 24}px;top:590px;width:${w + 48}px;height:34px;border-radius:10px;background:#8a5a34"></div><div class="abs titre" style="left:${x}px;top:720px;width:${w}px;text-align:center;color:#fff;font-size:${w > 400 ? 60 : 44}px">${mot}</div>`;
const fenetre = (corps, style = "left:50px;top:52px") => `<div class="fenetre" style="${style}"><div class="haut"><i></i><i></i><i></i></div>${corps}</div>`;
const presser = (d, id, q, t, fond) => { const e = d.getElementById(id); if (e) e.style.background = t > q && t < q + 0.4 ? fond : ""; };
/** Un doigt posé sur un bouton de l'écran \`id\`, visible seulement autour de la seconde q. */
const pointer = (s, cl, t, q, id, sel, fx = 0.86) => { if (t > q - 0.6 && t < q + 0.4 && dans(id).querySelector(sel)) s["p" + cl] = centre(id, sel, fx); const p = s["p" + cl]; if (p && t > q - 0.6 && t < q + 0.42) toucher(s, cl, t, q, ...p); else S(s.q("." + cl), { op: 0 }); };

// ---------- 1. Avant : tout le monde criait ----------
const FIN1 = 14.2, CRIS = [["c1", 60, 180, D("01") + 4.7], ["c2", 420, 90, D("01") + 6], ["c3", 730, 200, D("01") + 6.8]];
scene(3.3, FIN1, `${BUREAU}<div class="abs pres" style="left:0;top:0;width:1920px;height:1080px">
  <div class="abs jean meme-parle" style="left:1330px;top:270px;width:290px"><div class="bien">${debout(JEAN)}</div><div class="mal" style="position:absolute;inset:0">${debout({ ...JEAN, humeur: "las", droite: [[238, 276], [188, 150]] })}</div></div>${comptoir(1220)}
  ${[["g1", { ...FOULE[5], droite: [[240, 180], [262, 110]] }, 90], ["g2", { ...FOULE[1], droite: [[240, 180], [262, 110]] }, 430], ["g3", { ...FOULE[0], droite: [[240, 180], [262, 110]] }, 770]].map(([c, p, x]) => `<div class="abs gens ${c}" style="left:${x}px;top:360px;width:270px">${debout({ ...p, humeur: "neutre" })}</div>`).join("")}
  ${CRIS.map(([c, x, y]) => `<div class="abs cri ${c}" style="left:${x}px;top:${y}px;padding:20px 34px 26px;border-radius:34px;background:#ff8a1f;box-shadow:0 14px 0 -8px rgb(15 33 26 / .2)"><div class="titre" style="font-size:56px;white-space:nowrap">C’est à moi !</div></div>`).join("")}</div>
  <div class="plein nuit" style="background:#14284a"></div>`, (t0, s) => {
  const t = t0 + 3.3, foule = D("01") + 4, soir = D("01") + 8.1, mal = t > soir;
  parler(s, t, D("01") + 0.3, D("01") + 10.1);
  s.q(".bien").style.visibility = mal ? "hidden" : "visible"; s.q(".mal").style.visibility = mal ? "visible" : "hidden";
  S(s.q(".jean"), { r: Math.sin(t * 1.5) * 0.7 });
  s.qa(".gens").forEach((e, i) => { const a = foule + i * 0.12, k = P(t, a, a + 0.8, E.out), m = marche(t, a, a + 0.8), part = P(t, soir - 0.2, soir + 0.5, E.in); S(e, { x: (1 - k) * -1100 - part * 1200, y: m.y + (t > a + 0.8 && !mal ? -Math.abs(Math.sin(t * 7 + i * 2)) * 16 : 0), r: Math.sin(t * 9 + i) * 1.6 }); });
  s.qa(".gens .parle").forEach((e, i) => { const o = t > D("01") + 4.7 && !mal && Math.sin(t * 15 + i * 2) > -0.3; e.setAttribute("fill", o ? "#3a1712" : "none"); });
  CRIS.forEach(([c, , , a], i) => S(s.q("." + c), { s: 0.5 + 0.5 * P(t, a, a + 0.3, E.rebond) + 0.04 * Math.sin(t * 14 + i), r: [-5, 3, 6][i], op: Math.min(P(t, a, a + 0.4, E.lin), 1 - P(t, soir - 0.2, soir, E.lin)) }));
  s.q(".nuit").style.opacity = 0.42 * P(t, soir - 0.1, soir + 0.7, E.lin);
});

// ---------- 2 et 3. Il se connecte, choisit son guichet, et il est prêt ----------
const FILE = [["A012", NAISSANCE, "État civil", 41, "prioritaire"], ["A013", "Déclaration de naissance", "État civil", 34], ["A014", NAISSANCE, "État civil", 27], ["B007", "Légalisation de documents", "Légalisation", 19], ["A015", NAISSANCE, "État civil", 11]];
const TICKETS = {
  A012: { numero: "A012", demarche: NAISSANCE, service: "État civil", priorite: "Personne âgée", pieces: PIECES }, A013: { numero: "A013", demarche: "Déclaration de naissance", service: "État civil", pieces: [] },
  A014: { numero: "A014", demarche: NAISSANCE, service: "État civil", pieces: PIECES, vers: "Mariages" },
};
const L = 1100, H = 640, Z = 1.19, F2 = D("04") + 1.7, JP = { ...JEAN, gauche: [[60, 286], [40, 300]] };
scene(FIN1, F2, `${BUREAU}<div class="abs jean" style="left:1530px;top:270px;width:270px">${debout(JP)}</div>${comptoir(1490, 360)}
  ${fenetre(`<div style="position:relative;width:${L * Z}px;height:${H * Z}px;overflow:hidden">${[["connexion", ecranConnexion()], ["installer", ecranInstaller("Monsieur Jean", [["Guichet 1", "Madame Bamba"], ["Guichet 2"], ["Guichet 3"]])], ["consoleA", ecranConsole("Monsieur Jean")]].map(([id, c]) => `<div class="abs page" data-page="${id}" style="left:0;top:0">${ecran(id, L, H, Z, c)}</div>`).join("")}</div>`)}
  ${["n1", "n2"].map(anneau).join("")}${["t1", "t2", "t3"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + FIN1, entre = D("02") + 2.9, choix = D("02") + 8, appel = D("04") + 0.75, c = dans("connexion"), g = dans("installer"), k = dans("consoleA");
  montrer(s, t, [["connexion", 0], ["installer", entre + 0.25], ["consoleA", choix + 0.3]]);
  const ecrit = (id, mot, a) => { c.getElementById(id).value = mot.slice(0, Math.floor(borne((t - a) / 0.09, 0, mot.length))); };
  ecrit("identifiant", "jean", FIN1 + 0.6); ecrit("secret", "••••••••••", FIN1 + 1.2); defiler("connexion", P(t, FIN1 + 0.4, FIN1 + 1, E.io) * 60);
  presser(c, "connecter", entre, t, "#004d38"); presser(g, "g1", choix, t, "#d3ddd8"); g.getElementById("g1").style.background = t > choix ? "#d3ddd8" : "";
  afficherConsole(k, t < appel + 0.4 ? { mode: "repos", file: FILE } : { mode: "appele", t: TICKETS.A012, file: FILE.slice(1) }); chronometrer(k, t - appel);
  presser(k, "suivant", appel, t, "#004d38");
  pointer(s, "t1", t, entre, "connexion", "#connecter"); pointer(s, "t2", t, choix, "installer", "#g1", 0.78); pointer(s, "t3", t, appel, "consoleA", "#suivant", 0.84);
  if (t > D("03")) { if (t < appel) entourer(s, "n1", t, D("03") + 1.9, D("03") + 5.5, "consoleA", "#suivant"); else s.q(".n1").style.opacity = 0; if (t < appel) entourer(s, "n2", t, D("03") + 5.8, D("03") + 8.6, "consoleA", "#file"); else s.q(".n2").style.opacity = 0; } else s.qa(".n1,.n2").forEach((e) => { e.style.opacity = 0; });
  S(s.q(".jean"), { r: Math.sin(t * 1.4) * 0.6 });
});

// ---------- 4. Le numéro s'affiche partout ----------
const SALLE = { org: "Mairie des Lagunes", site: "Mairie principale", heure: "08:21", services: [["A", "État civil", "10 à 20 min"], ["B", "Légalisation", "5 à 10 min"], ["C", "Mariages", "Moins de 5 min"]] };
const AVANT = [["A011", "Guichet 1"], ["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"]], F4 = D("05") - 0.4;
scene(F2, F4, `<div class="plein" style="background:#f6dfb8"></div><div class="abs" style="left:0;top:880px;width:1920px;height:200px;background:#e2b27c"></div>
  <div class="televiseur" style="left:60px;top:150px">${ecran("tv", 1600, 900, 0.72, ecranTV({ ...SALLE, numero: "A012", guichet: "Guichet 2", avant: AVANT }))}</div>
  ${telephone([["appele", ecranAppel({ numero: "A012", guichet: "Guichet 2" })]], "left:1390px;top:40px")}
  <div class="abs carton k-muet" style="left:905px;top:330px;width:430px;padding:36px 20px 32px;border-radius:30px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .3)"><div style="width:190px;height:190px;margin:0 auto;color:#00664a;line-height:0">${IC.muet}</div><div class="titre" style="font-size:50px;margin-top:14px">Pas besoin de&nbsp;crier</div></div>`, (t0, s) => {
  const t = t0 + F2, a = F2 + 0.35, tel = D("04") + 4;
  clignoter(dans("tv").getElementById("appel"), t - a); clignoter(dans("appele").getElementById("appel"), t - tel);
  s.q(".barre").style.background = dans("appele").getElementById("appel").style.backgroundColor; s.q(".barre").style.color = "#0f211a"; s.qa(".barre [fill='#fff']").forEach((x) => { x.style.fill = "#0f211a"; }); s.q(".heureTel").textContent = "8:21";
  S(s.q(".telephone"), { y: (1 - P(t, tel - 0.4, tel + 0.3, E.out5)) * 1050, x: t > tel + 0.3 && t < tel + 1.4 ? Math.sin(t * 75) * 6 : 0 });
  paraitre(s, "k-muet", t, D("04") + 6.3, F4 + 0.6);
});

// ---------- 5 à 8. Recevoir, enchaîner, rappeler, orienter ----------
const F8 = D("09") - 0.4;
scene(F4, F8, `${BUREAU}<div class="abs meme" style="left:0;top:432px;width:225px">${debout({ ...MEME, humeur: "content", objet: PAPIER("A012", 214, 392) })}</div><div class="abs perdu" style="left:0;top:432px;width:225px">${debout({ ...FOULE[5], humeur: "neutre", objet: PAPIER("A014", 212, 392) })}</div>
  <div class="abs jean" style="left:1660px;top:270px;width:236px">${debout(JP)}</div>${comptoir(1650, 290)}
  ${fenetre(ecran("consoleC", L, H, Z, ecranConsole("Monsieur Jean")))}
  <div class="abs k-absent" style="left:1420px;top:470px;width:190px;height:392px;border:8px dashed #7f9189;border-radius:95px;display:flex;align-items:center;justify-content:center"><span class="titre" style="font-size:130px;color:#7f9189">?</span></div>
  <div class="abs k-vers" style="left:1395px;top:150px;width:480px;padding:22px 28px;border-radius:26px;background:#fff;display:flex;align-items:center;gap:22px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="width:84px;color:#00664a;line-height:0">${IC.fleche}</div><div class="titre" style="font-size:52px">Mariages</div></div>
  ${["n3", "n4", "n5"].map(anneau).join("")}${["t4", "t5", "t6", "t7", "t8", "t9", "t10"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + F4, d = dans("consoleC");
  const la = D("05") + 4.2, fini = D("06") + 4.3, rappel = D("07") + 1.9, absent = D("07") + 6.7, suivant = D("07") + 8.35, la2 = D("08") + 0.7, vers = D("08") + 3.8;
  const [mode, tk, file] = t < la + 0.4 ? ["appele", "A012", FILE.slice(1)] : t < fini + 0.4 ? ["recu", "A012", FILE.slice(1)] : t < absent + 0.4 ? ["appele", "A013", FILE.slice(2)] : t < suivant + 0.4 ? ["repos", "", FILE.slice(2)] : t < la2 + 0.4 ? ["appele", "A014", FILE.slice(3)] : t < vers + 0.4 ? ["recu", "A014", FILE.slice(3)] : ["repos", "", FILE.slice(3)];
  afficherConsole(d, { mode, t: TICKETS[tk], file });
  // Le temps passe vite pendant « au bout d'une minute ».
  const depart = t < la + 0.4 ? D("04") + 0.75 : t < fini + 0.4 ? la : t < absent + 0.4 ? fini : t < la2 + 0.4 ? suivant : la2;
  chronometrer(d, t - depart + (tk === "A013" ? P(t, D("07") + 3, D("07") + 5.3, E.io) * 54 : 0));
  // On descend pour montrer les papiers, les boutons, puis le transfert.
  const bas = (sel) => { const e = d.querySelector(sel); return e ? Math.max(0, e.getBoundingClientRect().bottom + d.defaultView.scrollY - H + 24) : 0; };
  let y = 0;
  if (mode === "appele") y = bas("#absent");
  if (tk === "A012" && mode === "recu") y = mel(0, bas("#enchainer"), P(t, D("05") + 6, D("05") + 6.9, E.io)) + 0;
  if (tk === "A014" && mode === "recu") y = mel(0, bas("#transfert"), P(t, la2 + 0.5, la2 + 1.5, E.io));
  defiler("consoleC", y);
  presser(d, "la", t < fini ? la : la2, t, "#004d38"); presser(d, "enchainer", fini, t, "#004d38"); presser(d, "rappeler", rappel, t, "#d3ddd8"); presser(d, "absent", absent, t, "#d3ddd8"); presser(d, "suivant", suivant, t, "#004d38"); presser(d, "transferer", vers, t, "#d3ddd8");
  pointer(s, "t4", t, la, "consoleC", "#la"); pointer(s, "t5", t, fini, "consoleC", "#enchainer", 0.9); pointer(s, "t6", t, rappel, "consoleC", "#rappeler"); pointer(s, "t7", t, absent, "consoleC", "#absent"); pointer(s, "t8", t, suivant, "consoleC", "#suivant"); pointer(s, "t9", t, la2, "consoleC", "#la"); pointer(s, "t10", t, vers, "consoleC", "#transferer", 0.92);
  if (mode === "recu" && tk === "A012") { entourer(s, "n3", t, D("05") + 5, D("05") + 6.3, "consoleC", "#demarche"); entourer(s, "n4", t, D("05") + 6.6, D("05") + 8.3, "consoleC", "#pieces"); } else s.qa(".n3,.n4").forEach((e) => { e.style.opacity = 0; });
  if (tk === "A014" && mode === "recu") entourer(s, "n5", t, D("08") + 2.4, vers + 0.1, "consoleC", "#transfert"); else s.q(".n5").style.opacity = 0;
  // Les personnes devant le guichet.
  const visite = (cl, a, b) => { const e = s.q("." + cl), va = t < b, m = marche(t, va ? a : b, (va ? a : b) + 1.5); S(e, { x: va ? mel(1980, 1405, P(t, a, a + 1.5, E.lin)) : mel(1405, 1980, P(t, b, b + 1.5, E.lin)), y: m.y, r: m.r }); e.style.zIndex = 3; };
  visite("meme", F4 + 0.2, fini + 0.3); visite("perdu", suivant + 0.1, vers + 0.6);
  paraitre(s, "k-absent", t, D("07") + 0.1, absent + 0.5); paraitre(s, "k-vers", t, vers + 0.1, F8 + 0.6);
  S(s.q(".jean"), { r: Math.sin(t * 1.4) * 0.6 });
});

// ---------- 9. Il aide une vieille maman ----------
const F9 = D("10") - 0.5;
scene(F8, F9, `${BUREAU}<div class="abs jean" style="left:560px;top:270px;width:290px">${debout({ ...JEAN, gauche: [[60, 286], [6, 268]] })}</div>
  <div class="abs maman" style="left:130px;top:322px;width:284px">${debout({ ...FOULE[4], age: true, tissu: "url(#p-prune)", haut: "url(#p-prune)", humeur: "content", droite: [[236, 300], [282, 262]] })}</div>${comptoir(470)}
  <svg class="abs donne" style="left:0;top:0" width="120" height="130" viewBox="-60 -65 120 130">${PAPIER("A019", 0, 0, 4)}</svg>
  <div class="abs f1">${fenetre(ecran("accueil", 480, 480, 1.46, ecranTicketAccueil({ couleur: VERT, demarche: NAISSANCE, numero: "A019", priorite: "Personne âgée" })), "left:1110px;top:90px")}</div><div class="abs f2">${fenetre(ecran("pris", 660, 640, 1.16, ecranRdvPris({ demarche: "Légalisation de documents", quand: "Jeudi 14 janvier à 10 h", code: "306 748" })), "left:1080px;top:90px")}</div>${doigt("t11")}${anneau("n6")}`, (t0, s) => {
  const t = t0 + F8, q = D("09") + 3.3, page = D("09") + 4.9, d = dans("accueil"), g = P(t, page, page + 0.5, E.io);
  d.getElementById("cree").style.visibility = t > q + 0.25 ? "visible" : "hidden"; presser(d, "creer", q, t, "#004d38");
  pointer(s, "t11", t, q, "accueil", "#creer", 0.84); S(s.q(".f1"), { x: -g * 0, y: -g * 1100 }); S(s.q(".f2"), { y: (1 - g) * 1100 });
  const k = P(t, q + 0.7, q + 1.4, E.io); S(s.q(".donne"), { x: mel(500, 345, k), y: mel(480, 500, k) - Math.sin(k * Math.PI) * 26, op: P(t, q + 0.35, q + 0.6, E.lin) });
  if (t > page + 0.5) entourer(s, "n6", t, page + 0.7, F9 + 0.3, "pris", "#code"); else s.q(".n6").style.opacity = 0;
  S(s.q(".maman"), { r: Math.sin(t * 1.4) * 0.7 });
});

// ---------- 10. La pause ----------
const F10 = D("11") - 0.5, TASSE = '<g transform="translate(206 318)"><path d="M-20-22h40v34q0 12-12 12h-16q-12 0-12-12z" fill="#ff8a1f"/><path d="M20-14q18 0 18 12t-18 12" fill="none" stroke="#ff8a1f" stroke-width="7"/><path d="M-20-10h40" stroke="#fff" stroke-width="7"/></g>';
scene(F9, F10, `${BUREAU}<div class="abs jean" style="left:1530px;top:270px;width:270px"><div class="la">${debout(JP)}</div><div class="cafe" style="position:absolute;inset:0">${debout({ ...JEAN, droite: [[232, 290], [196, 318]], objet: CRAVATE + TASSE })}</div></div>${comptoir(1490, 360)}
  ${fenetre(ecran("consoleP", L, H, Z, ecranConsole("Monsieur Jean")))}${doigt("t12")}${anneau("n7")}
  <div class="abs k-tasse" style="left:1530px;top:60px;width:270px;padding:16px;border-radius:26px;background:#fff;text-align:center;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="width:96px;margin:0 auto;color:#00664a;line-height:0">${IC.tasse}</div><div class="titre" style="font-size:42px;margin-top:6px">Pause</div></div>`, (t0, s) => {
  const t = t0 + F9, q = D("10") + 3.4, d = dans("consoleP"), oui = t > q + 0.4;
  afficherConsole(d, { mode: oui ? "pause" : "repos", file: FILE.slice(3) }); presser(d, "pause", q, t, "#d3ddd8"); pointer(s, "t12", t, q, "consoleP", "#pause", 0.88);
  s.q(".la").style.visibility = oui ? "hidden" : "visible"; s.q(".cafe").style.visibility = oui ? "visible" : "hidden";
  if (oui) entourer(s, "n7", t, D("10") + 4.8, F10 + 0.3, "consoleP", "#note"); else s.q(".n7").style.opacity = 0;
  paraitre(s, "k-tasse", t, q + 0.2, F10 + 0.6); S(s.q(".jean"), { r: Math.sin(t * 1.4) * 0.6 });
});

// ---------- 11. Des chiffres sans aucun nom ----------
const F11 = D("12") - 0.4;
scene(F10, F11, `${BUREAU}${fenetre(ecran("details", 900, 560, 1.45, ecranDetails({ services: [["État civil", 64, "18 min", "7 min", "8 min", "5 %"], ["Légalisation", 41, "9 min", "4 min", "5 min", "2 %"], ["Mariages", 12, "4 min", "11 min", "10 min", "0 %"]], guichets: [["Guichet 1", 43, "6 min"], ["Guichet 2", 39, "7 min"], ["Guichet 3", 35, "6 min"]] })), "left:60px;top:40px")}
  <div class="abs k-nom" style="left:1430px;top:250px;width:430px;padding:40px 24px 38px;border-radius:30px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)"><div style="width:210px;height:210px;margin:0 auto;color:#00664a;line-height:0">${IC.sansnom}</div><div class="titre" style="font-size:54px;margin-top:18px">Aucun nom d’agent</div></div>${anneau("n8")}`, (t0, s) => {
  const t = t0 + F10; defiler("details", P(t, D("11") + 2.7, D("11") + 3.7, E.io) * 400);
  paraitre(s, "k-nom", t, D("11") + 1.2, F11 + 0.6);
});

// ---------- 12. Le calme ----------
scene(F11, 103.3, `${BUREAU}${[[FOULE[1], 80], [FOULE[2], 400], [FOULE[5], 720]].map(([p, x]) => `<div class="abs gens" style="left:${x}px;top:390px;width:262px">${assise({ ...p, droite: undefined, humeur: "content" })}</div>`).join("")}
  <div class="abs jean meme-parle" style="left:1330px;top:270px;width:290px">${debout({ ...JEAN, droite: [[238, 290], [262, 214]] })}</div>${comptoir(1220)}`, (t, s) => {
  parler(s, t, D("12") - F11 + 0.2, D("12") - F11 + 3.5); S(s.q(".jean"), { r: Math.sin(t * 1.7) * 1 }); s.qa(".gens").forEach((e, i) => S(e, { r: Math.sin(t * 1.2 + i) * 0.5 }));
});
fermeture(103.3, DUREE);
