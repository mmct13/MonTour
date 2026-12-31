// Vidéo 4 : prendre un rendez-vous.
const DEBUTS = { "v4-01": 3.7, "v4-02": 8.2, "v4-03": 19.4, "v4-04": 27.1, "v4-05": 34.2, "v4-06": 42.9, "v4-07": 55.2, "v4-08": 67.6, "v4-09": 75.8 };
const DUREE = 86.2;
const D = (n) => DEBUTS[`v4-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Prendre un rendez-vous");

const NOM = "Extrait d’acte de naissance", PIECES = ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"];
const JOURS = [["vendredi", "8 janvier"], ["lundi", "11 janvier"], ["mardi", "12 janvier"], ["mercredi", "13 janvier"], ["jeudi", "14 janvier"], ["vendredi", "15 janvier"], ["lundi", "18 janvier"], ["mardi", "19 janvier"]];
const HEURES = ["7 h 30", "8 h", "8 h 30", "9 h", "9 h 30", "10 h", "10 h 30", "11 h", "11 h 30", "13 h", "13 h 30", "14 h", "14 h 30", "15 h", "15 h 30", "16 h"];
const RDV = { demarche: NOM, jour: "mardi 12 janvier", heure: "9 h", code: "482 915", pieces: PIECES };
const appuyer = (d, id, q, t, fond = "#004d38") => { d.getElementById(id).style.background = t > q && t < q + 0.25 ? fond : ""; };
const AWA_DEBOUT = { ...AWA, bas: "#1f3f77", gauche: [[84, 300], [90, 382]], droite: [[226, 296], [196, 330]], objet: '<rect x="176" y="280" width="40" height="70" rx="8" fill="#0f211a"/>' };

// ---------- 1 à 5. Awa réserve, chez elle ----------
const T1 = 3.3, F1 = 42.5;
scene(T1, F1, `${cour(false)}<div class="abs awa" style="left:330px;top:400px;width:286px">${assise(AWA)}</div>
  <div class="abs lui" style="left:0;top:352px;width:272px">${debout({ ...FOULE[5], humeur: "content" })}</div>
  ${cartonPetit("k-jour", "calendrier", "Ton jour", 270)}${cartonPetit("k-heure", "horloge", "Ton heure", 460)}
  <div class="abs carton k-code" style="left:900px;top:300px;width:390px;padding:30px 10px 34px;border-radius:26px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)"><div class="titre" style="font-size:38px">Ton code</div><div class="titre" style="font-size:92px;color:#00664a;white-space:nowrap;margin-top:8px">482 915</div></div>
  ${cartonPetit("k-note", "crayon", "Note-le", 270)}${cartonPetit("k-photo", "photo", "Prends une photo", 460)}
  ${carton("k-cloche", "cloche", "La veille, on&nbsp;te&nbsp;prévient")}
  ${carton("k-limite", "horloge", "Au plus tard 2&nbsp;heures avant")}
  <div class="abs place" style="left:0;top:0;width:270px;padding:20px 10px 24px;border-radius:24px;background:#fff;text-align:center;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="font-size:30px;font-weight:700">Mardi 12 janvier</div><div class="titre" style="font-size:84px;color:#00664a">9 h</div></div>
  ${telephone([["demarche", ecranDemarche({ nom: NOM, attente: "10 à 20 min", enAttente: 5, pieces: PIECES })], ["creneaux", ecranCreneaux({ nom: NOM, jours: JOURS, heures: HEURES, pieces: PIECES })], ["rdv", ecranRdv(RDV)]], "left:1330px;top:40px",
    `<div class="plein verrou" style="z-index:5;background:linear-gradient(#0f3d30,#0f211a);color:#fff;text-align:center"><div style="width:52px;margin:270px auto 0;line-height:0">${IC.cadenas}</div><div class="titre" style="font-size:112px;margin-top:22px">9:00</div><div style="font-size:30px">Lundi 11 janvier</div></div>
    <div class="plein" style="z-index:6;pointer-events:none">${avisTel("Rendez-vous mardi 12 janvier à 9 h", "Extrait d’acte de naissance. Pensez à vos pièces.")}</div><div class="plein eclair" style="z-index:7;background:#fff"></div>`)}
  ${["n1", "n2"].map(anneau).join("")}${["t1", "t2", "t3", "t4", "t5"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + T1, onglet = D("02") + 2.5, jour = D("02") + 4.5, heure = D("02") + 8.2, ok = D("02") + 10.1, cloche = D("04") + 1.7, veille = D("04") + 3.1;
  S(s.q(".telephone"), { y: (1 - P(t, T1 + 0.1, T1 + 0.9, E.out5)) * 1050, x: t > veille + 0.6 && t < veille + 1.1 ? Math.sin(t * 75) * 5 : 0 });
  S(s.q(".awa"), { r: Math.sin(t * 1.2) * 0.7 });
  montrer(s, t, [["demarche", 0], ["creneaux", onglet + 0.2], ["rdv", ok + 0.3]]);
  s.q(".heureTel").textContent = t < ok + 0.3 ? "18:12" : t < veille ? "18:13" : t < D("05") - 0.4 ? "9:00" : "19:20";
  const tape = (cl, q, id, sel, de, fx = 0.7) => { if (t > de && t < q + 0.28) toucher(s, cl, t, q, ...centre(id, sel, fx)); else S(s.q("." + cl), { op: 0 }); };

  // La démarche, puis les jours et les heures.
  const a = dans("demarche"), h = s.h ??= { quand: a.getElementById("quand1").getBoundingClientRect().top };
  defiler("demarche", P(t, D("01") + 0.6, D("01") + 1.4, E.io) * (h.quand - 300));
  tape("t1", onglet, "demarche", "#quand1", D("02"), 0.93);
  if (t < onglet) entourer(s, "n1", t, D("01") + 2.7, onglet - 0.5, "demarche", "#quand1");
  const c = dans("creneaux"), g = s.g ??= Object.fromEntries(["jours", "heures", "confirmer"].map((x) => [x, c.getElementById(x).getBoundingClientRect().top]));
  defiler("creneaux", [[onglet + 0.6, onglet + 1.3, g.jours - 110], [jour + 0.5, jour + 1.4, g.heures - 200], [heure + 0.4, heure + 1.3, g.confirmer - 540]].reduce((p, [q, r, v]) => mel(p, v, P(t, q, r, E.io)), 0));
  choisirCreneau(c, t > jour + 0.1 ? 2 : 0, t > heure + 0.1 ? 3 : -1);
  tape("t2", jour, "creneaux", '[data-j="2"]', onglet + 1, 0.92); tape("t3", heure, "creneaux", '[data-h="3"]', jour + 1, 0.9);
  tape("t4", ok, "creneaux", "#confirmer", heure + 1, 0.95); appuyer(c, "confirmer", ok, t);

  // La carte du rendez-vous : le code, le rappel, changer ou annuler.
  const b = dans("rdv"), k = s.k ??= Object.fromEntries(["code", "prevenir", "deplacer"].map((x) => [x, b.getElementById(x).getBoundingClientRect().top])), actif = t > cloche + 0.15;
  b.getElementById("billet").style.transform = `translateY(${(1 - P(t, ok + 0.5, ok + 1.2, E.rebond)) * -420}px)`;
  defiler("rdv", [[D("03") + 0.5, D("03") + 1.3, k.code - 330], [D("04") - 0.5, D("04") + 0.4, k.prevenir - 430], [D("05") + 0.5, D("05") + 1.5, k.deplacer - 420]].reduce((p, [q, r, v]) => mel(p, Math.min(v, b.documentElement.scrollHeight - 784), P(t, q, r, E.io)), 0));
  b.querySelector(".avant").style.display = actif ? "none" : "block"; b.querySelector(".apres").style.display = actif ? "block" : "none";
  tape("t5", cloche, "rdv", "#cloche", D("04") + 0.5, 0.95); appuyer(b, "cloche", cloche, t);
  if (t > D("03")) {
    if (t < D("04")) entourer(s, "n1", t, D("03") + 1.4, D("03") + 4.2, "rdv", "#code"); else entourer(s, "n1", t, D("05") + 1.8, D("05") + 3, "rdv", "#deplacer");
  }
  entourer(s, "n2", t, D("05") + 3.1, D("05") + 5.8, "rdv", "#annuler");
  const photo = D("03") + 6.5; s.q(".eclair").style.opacity = t < photo ? 0 : 0.9 * (1 - P(t, photo, photo + 0.4, E.lin));
  s.q(".verrou").style.opacity = Math.min(P(t, veille, veille + 0.3, E.lin), 1 - P(t, D("05") - 0.6, D("05") - 0.3, E.lin));
  S(s.q(".avis"), { y: (1 - P(t, veille + 0.6, veille + 1.1, E.out5)) * -260, op: Math.min(P(t, veille + 0.6, veille + 0.75, E.lin), 1 - P(t, D("05") - 0.6, D("05") - 0.3, E.lin)) });

  paraitre(s, "k-jour", t, D("01") + 1.2, D("02") - 0.1); paraitre(s, "k-heure", t, D("01") + 1.8, D("02") - 0.1);
  paraitre(s, "k-code", t, D("03") + 0.9, D("03") + 4.4); paraitre(s, "k-note", t, D("03") + 4.7, D("04") - 0.2); paraitre(s, "k-photo", t, D("03") + 5.7, D("04") - 0.2);
  paraitre(s, "k-cloche", t, veille + 0.2, D("05") - 0.3); paraitre(s, "k-limite", t, D("05") + 3.9, D("05") + 5.8);
  // La place libérée va à quelqu'un d'autre.
  const p = D("05") + 5.5, v = P(t, p + 0.9, p + 1.7, E.io), m = marche(t, p, p + 1.1);
  S(s.q(".lui"), { x: mel(1960, 960, P(t, p, p + 1.1, E.out)), y: m.y, r: m.r });
  S(s.q(".place"), { x: mel(340, 960, v), y: mel(250, 130, v) - Math.sin(v * Math.PI) * 60, s: 0.7 + 0.3 * P(t, p, p + 0.4, E.rebond), op: P(t, p, p + 0.2, E.lin) });
});

// ---------- 6. Le jour venu : trois façons de dire « je suis là » ----------
const F2 = D("06") + 7.25;
scene(F1, F2, `<div class="plein" style="background:#8fd0e6"></div><div class="abs" style="left:0;top:792px;width:1920px;height:288px;background:#e2b27c;border-top:16px solid #cf9b63"></div><div class="plein" style="overflow:visible;transform:translateX(-410px)">${mairie()}</div>
  <div class="abs awa" style="left:0;top:350px;width:276px">${debout(AWA_DEBOUT)}</div>${horloge("mur", "left:120px;top:90px;width:210px")}
  ${telephone([["venu", ecranRdv({ ...RDV, etat: "heure" })]], "left:1330px;top:40px")}${doigt("t6")}`, (t, s) => {
  const q = D("06") - F1 + 6.7, m = marche(t, 0, 3), d = dans("venu"), h = s.h ??= d.getElementById("arrive").getBoundingClientRect().top;
  S(s.q(".awa"), { x: mel(-280, 420, P(t, 0, 3, E.lin)), y: m.y, r: m.r }); regler(s, "mur", 8 * 60 + 35);
  S(s.q(".telephone"), { y: (1 - P(t, 1.6, 2.4, E.out5)) * 1050 }); s.q(".heureTel").textContent = "8:35";
  defiler("venu", P(t, 3.6, 4.7, E.io) * (h - 480)); appuyer(d, "arrive", q, t);
  if (t > 4.8) toucher(s, "t6", t, q, ...centre("venu", "#arrive", 0.82)); else S(s.q(".t6"), { op: 0 });
});
const F3 = D("06") + 9.4, SOL = `<div class="plein" style="background:#e6efe9"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#c3d3ca"></div>`;
scene(F2, F3, `${SOL}<div class="abs pagne" style="left:0;top:0;width:1920px;height:30px"></div>
  <div class="abs" style="left:390px;top:300px;width:280px">${debout({ ...AWA_DEBOUT, objet: "", droite: [[238, 290], [276, 236]] })}</div>
  <div class="abs" style="left:965px;top:930px;width:460px;height:30px;border-radius:10px;background:#0f211a"></div><div class="abs" style="left:1110px;top:840px;width:170px;height:110px;background:#26352e"></div>
  <div class="televiseur" style="left:800px;top:46px;padding:20px;border-radius:34px">${ecran("code", 760, 860, 0.98, ecranBorneCode())}</div>${doigt("t7")}`, (t, s) => {
  const n = Math.floor(borne((t - 0.15) / 0.24, 0, 6)), i = (t - 0.15) / 0.24, touche = i >= 0 && i < 6 && i % 1 < 0.6 ? "482915"[Math.floor(i)] : "", d = dans("code");
  taper(d, "482915".slice(0, i < 0 ? 0 : Math.min(6, n + 1)), touche);
  const cle = i < 6 ? `[data-c="${"482915"[Math.max(0, Math.floor(i))]}"]` : "#valider", [x, y] = centre("code", cle, 0.72);
  toucher(s, "t7", t, i < 6 ? 0.15 + Math.max(0, Math.floor(i)) * 0.24 : 1.85, x, y);
  if (i >= 0 && i < 6) S(s.q(".t7"), { x: x - 45, y: y - 45, s: i % 1 < 0.6 ? 0.86 : 1, op: 1 });
  if (t > 1.85) d.getElementById("valider").style.background = "#004d38"; else d.getElementById("valider").style.background = "";
}, { fondu: 0.2 });
const F4 = D("07") - 0.4;
scene(F3, F4, `${SOL}<div class="abs" style="left:560px;top:270px;width:290px">${debout({ ...AGENT, gauche: [[60, 286], [6, 268]], objet: '<path d="M150 200l-9 14 9 62 9-62z" fill="#00664a"/>' })}</div>
  <div class="abs awa" style="left:130px;top:322px;width:276px">${debout(AWA_DEBOUT)}</div>
  <div class="abs" style="left:470px;top:610px;width:520px;height:330px;border-radius:14px 14px 0 0;background:#00664a"></div><div class="abs" style="left:446px;top:590px;width:568px;height:34px;border-radius:10px;background:#8a5a34"></div><div class="abs titre" style="left:470px;top:720px;width:520px;text-align:center;color:#fff;font-size:60px">Accueil</div>
  <div class="abs dit" style="left:200px;top:140px;padding:18px 34px 22px;border-radius:30px;background:#fff;box-shadow:0 14px 0 -8px rgb(15 33 26 / .18);transform-origin:30% 100%"><div class="titre" style="font-size:72px;color:#00664a">482 915</div></div>
  <div class="fenetre" style="left:1090px;top:110px"><div class="haut"><i></i><i></i><i></i></div>${ecran("agent", 500, 560, 1.44, ecranRdvAgent({ numero: "A018", absents: 0, arrives: 3, lignes: [["9 h", NOM, "482 915"], ["9 h 30", "Déclaration de naissance", "730 264"], ["10 h", "Dossier de mariage", "158 607"]] }))}</div>${doigt("t8")}`, (t, s) => {
  const q = 2.1, d = dans("agent"), fait = t > q + 0.25;
  const k = P(t, 0.15, 0.5, E.rebond); S(s.q(".dit"), { s: 0.6 + 0.4 * k, op: P(t, 0.15, 0.3, E.lin) });
  d.getElementById("saisie").value = fait ? "" : "482 915".slice(0, Math.floor(borne((t - 0.6) / 0.14, 0, 7)));
  d.getElementById("resultat").style.display = fait ? "" : "none"; d.getElementById("premier").style.display = fait ? "none" : ""; appuyer(d, "accueillir", q, t);
  const n = d.querySelectorAll(".combien"); n[0].textContent = fait ? 2 : 3; n[2].textContent = fait ? 4 : 3;
  if (t < q + 0.24) toucher(s, "t8", t, q, ...centre("agent", "#accueillir", 0.7)); else S(s.q(".t8"), { op: 0 });
  S(s.q(".awa"), { r: Math.sin(t * 1.4) * 0.7 });
}, { fondu: 0.2 });

// ---------- 7. À son heure, Awa passe devant ----------
const F5 = 67.1, XQ = (i) => 60 + i * 206;
const badge = (texte, ic) => `<div class="badge" style="height:92px;display:inline-flex;align-items:center;gap:10px;padding:0 20px;border-radius:46px;background:#fff;border:6px solid #00664a;color:#00664a">${ic ? `<span style="width:56px;line-height:0">${IC[ic]}</span>` : ""}${texte ? `<span class="titre" style="font-size:42px;white-space:nowrap">${texte}</span>` : ""}</div>`;
const FILE = [["rdv", { ...FOULE[1], humeur: "content" }, badge("8 h 30")], ["prio", { ...FOULE[2], humeur: "neutre" }, badge("", "canne")], ["s1", { ...FOULE[0], humeur: "neutre" }, ""], ["s2", { ...FOULE[4], humeur: "neutre" }, ""], ["s3", { ...FOULE[5], humeur: "neutre" }, ""], ["awa", AWA_DEBOUT, badge("9 h")]];
scene(F4, F5, `${SOL}<div class="abs pagne" style="left:0;top:0;width:1920px;height:30px"></div>${horloge("mur", "left:560px;top:52px;width:200px")}
  ${FILE.map(([cl, p, b]) => `<div class="abs ${cl}" style="left:0;top:388px;width:200px;text-align:center"><div style="height:104px;margin:0 -40px">${b}</div>${debout(p)}</div>`).join("")}
  ${telephone([["billet", ecranTicket({ numero: "A018", demarche: NOM, heure: "8 h 35", rdv: "9 h", avant: "5 personnes avant vous", attente: "15 à 30 min", phrase: "Vous pouvez vous éloigner. Gardez cette page ouverte." })]], "left:1400px;top:40px")}${anneau("n3")}`, (t0, s) => {
  const t = t0 + F4 - D("07"), v = P(t, 3.5, 4.6, E.io), d = dans("billet"), devant = v > 0.6;
  regler(s, "mur", mel(8 * 60 + 35, 540, P(t, 1.7, 3.3, E.io))); s.q(".heureTel").textContent = t < 2.2 ? "8:35" : t < 3.3 ? "8:48" : "9:00";
  FILE.forEach(([cl], i) => {
    const x = cl === "awa" ? mel(XQ(5), XQ(2), v) : i > 1 ? mel(XQ(i), XQ(i + 1), v) : XQ(i), bond = cl === "awa" ? -Math.sin(v * Math.PI) * 130 : 0;
    const vif = (cl === "prio" && t > 8.3 && t < 9.8) || (cl === "rdv" && t > 10 && t < 11.9) || (cl === "awa" && t > 4.4 && t < 6.2);
    S(s.q("." + cl), { x, y: bond, r: Math.sin(t * 1.3 + i) * 0.6 }); s.q("." + cl).style.zIndex = cl === "awa" ? 2 : 1;
    const b = s.q(`.${cl} .badge`); if (b) { b.style.background = vif ? "#ff8a1f" : "#fff"; b.style.color = vif ? "#0f211a" : "#00664a"; b.style.transform = `scale(${vif ? 1.1 + 0.05 * Math.sin(t * 8) : 1})`; }
  });
  d.getElementById("avant").textContent = devant ? "2 personnes avant vous" : "5 personnes avant vous"; d.getElementById("attente").textContent = devant ? "5 à 10 min" : "15 à 30 min";
  d.getElementById("phrase").textContent = devant ? "Restez à proximité, votre tour approche." : "Vous pouvez vous éloigner. Gardez cette page ouverte.";
  if (t < 3.4) entourer(s, "n3", t, 0.9, 3.3, "billet", "#mention"); else entourer(s, "n3", t, 4.7, 6.4, "billet", "#avant");
});

// ---------- 8. En retard ----------
const F6 = 75.3;
scene(F5, F6, `${SOL}<div class="abs pagne" style="left:0;top:0;width:1920px;height:30px"></div>${horloge("mur", "left:640px;top:150px;width:560px")}
  <div class="abs awa" style="left:0;top:322px;width:284px">${debout(AWA_DEBOUT)}</div><div class="abs lui" style="left:0;top:322px;width:284px">${debout({ ...FOULE[3], humeur: "neutre", droite: [[226, 296], [196, 330]], objet: '<rect x="176" y="280" width="40" height="70" rx="8" fill="#0f211a"/>' })}</div>
  <div class="abs plus" style="left:760px;top:735px;width:320px;padding:12px 0 16px;border-radius:24px;background:#ff8a1f;text-align:center"><div class="titre" style="font-size:52px">+ 15 minutes</div></div>
  ${telephone([["tard", ecranRdv({ ...RDV, code: "607 341", etat: "tard" })], ["normal", ecranTicket({ numero: "A026", demarche: NOM, heure: "9 h 18", avant: "7 personnes avant vous", attente: "25 à 40 min", phrase: "Vous pouvez vous éloigner. Gardez cette page ouverte." })]], "left:1350px;top:40px")}${doigt("t9")}`, (t0, s) => {
  const t = t0 + F5 - D("08"), q = 4.7, min = 18 * P(t, 2.7, 4.3, E.io), d = dans("tard"), h = s.h ??= d.getElementById("arrive").getBoundingClientRect().top, m = marche(t, 2.6, 4);
  regler(s, "mur", 540 + min, min); S(s.q(".plus"), { s: 0.7 + 0.3 * P(t, 3.9, 4.3, E.rebond), op: P(t, 3.9, 4.1, E.lin) });
  const n = marche(t, 1.9, 2.8); S(s.q(".awa"), { x: mel(250, -320, P(t, 1.9, 2.8, E.lin)), y: n.y, r: n.r });
  S(s.q(".lui"), { x: mel(-300, 250, P(t, 2.6, 4, E.lin)), y: m.y, r: m.r });
  S(s.q(".telephone"), { y: (1 - P(t, 2.9, 3.7, E.out5)) * 1050 }); s.q(".heureTel").textContent = "9:18";
  defiler("tard", h - 430); appuyer(d, "arrive", q, t); montrer(s, t, [["tard", -9], ["normal", q + 0.25]]);
  if (t > 3.8 && t < q + 0.24) toucher(s, "t9", t, q, ...centre("tard", "#arrive", 0.82)); else S(s.q(".t9"), { op: 0 });
});

// ---------- 9. Mémé, bien habillée ----------
scene(F6, 80.2, `<div class="plein" style="background:#8fd0e6"></div>${mairie()}${horloge("mur", "left:150px;top:130px;width:330px")}
  <div class="abs meme-parle" style="left:600px;top:300px;width:300px">${debout({ ...MEME, humeur: "content", haut: "url(#p-prune)", tissu: "url(#p-prune)", objet: SAC })}</div>`, (t, s) => {
  regler(s, "mur", 540); parler(s, t, D("09") - F6 + 0.3, D("09") - F6 + 3.5); S(s.q(".meme-parle"), { r: Math.sin(t * 1.7) * 1.2 });
});
fermeture(80.2, DUREE);
