// Vidéo 2 : prendre son ticket avec un téléphone.
const DEBUTS = { "v2-01": 3.7, "v2-02": 11.1, "v2-03": 16.1, "v2-04": 22.6, "v2-05": 30.7, "v2-06": 40.9, "v2-07": 48, "v2-08": 51.6, "v2-09": 58.6, "v2-10": 67.1, "v2-11": 79.5, "v2-12": 84, "v2-13": 93.6, "v2-14": 103.4, "v2-15": 109.4 };
const DUREE = 120.5;
const D = (n) => DEBUTS[`v2-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Prendre son ticket avec&nbsp;un&nbsp;téléphone");

// ---------- 1. Awa prend le ticket de Mémé ----------
const ATTENTE = "10 à 20 min", PIECES = ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"];
const BILLET = { numero: "A012", demarche: "Extrait d’acte de naissance", heure: "7 h 40", avant: "4 personnes avant vous", attente: ATTENTE, phrase: "Vous pouvez vous éloigner. Gardez cette page ouverte.", priorite: "Personne âgée" };
const T1 = 3.3;
scene(T1, 77.4, `${cour(false)}
  <div class="abs duo" style="left:0;top:0;width:1920px;height:1080px;transform-origin:590px 640px"><div class="abs meme-parle" style="left:290px;top:392px;width:286px">${assise({ ...MEME, humeur: "content" })}</div><div class="abs awa" style="left:610px;top:410px;width:276px">${assise(AWA)}</div></div>
  ${carton("k-attente", "horloge", ATTENTE)}${carton("k-papiers", "papiers", "Les papiers à&nbsp;apporter")}
  ${cartonPetit("k-age", "canne", "Personne âgée", 190)}${cartonPetit("k-enceinte", "enceinte", "Femme enceinte", 370)}${cartonPetit("k-fauteuil", "fauteuil", "Personne handicapée", 550)}
  ${cartonPetit("k-nom", "sansnom", "Pas de nom", 270)}${cartonPetit("k-tel", "sanstel", "Pas de numéro de téléphone", 460)}
  ${carton("k-cloche", "cloche", "On te prévient")}
  <div class="abs carton k-iphone" style="left:930px;top:640px;width:350px;padding:18px 22px;border-radius:20px;background:#0f211a;color:#fff;font-size:27px;line-height:1.3"><strong>Sur iPhone :</strong> ajoutez d’abord la page à l’écran d’accueil.</div>
  <div class="abs carton k-nombre" style="left:960px;top:270px;width:300px;padding:24px 10px 34px;border-radius:30px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)"><div class="titre chiffre" style="font-size:250px;line-height:1;color:#00664a"></div><div class="titre" style="font-size:36px">devant toi</div></div>
  ${telephone([["accueil", ecranAccueil([["Déclaration de naissance", "Déclarer un nouveau-né.", ATTENTE], ["Extrait d’acte de naissance", "Obtenir une copie de l’extrait.", ATTENTE], DEMARCHES[2], DEMARCHES[3]])], ["demarche", ecranDemarche({ nom: "Extrait d’acte de naissance", attente: ATTENTE, enAttente: 5, pieces: PIECES })], ["billet", ecranTicket({ ...BILLET, prevenir: "bouton" })]],
    "left:1330px;top:40px", `${avisTel("A012 : votre tour approche", "Personnes avant vous : 2.<br>Revenez à proximité.")}
    <div class="plein verrou" style="z-index:5;background:linear-gradient(#0f3d30,#0f211a);color:#fff;text-align:center"><div style="width:52px;margin:92px auto 0;line-height:0">${IC.cadenas}</div><div class="titre" style="font-size:112px;margin-top:22px">7:42</div><div style="font-size:26px">Téléphone verrouillé</div></div>`)}
  ${["t1", "t2", "t3", "t4"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + T1, vue = (cl, a, b) => { const k = P(t, a, a + 0.4, E.rebond); S(s.q("." + cl), { s: 0.7 + 0.3 * k, y: 0, op: Math.min(P(t, a, a + 0.2, E.lin), 1 - P(t, b - 0.2, b, E.lin)) }); };
  // On part près des deux femmes, puis on recule quand le téléphone arrive.
  const recul = P(t, D("02") - 0.7, D("02") + 0.5, E.io);
  S(s.q(".plein"), { s: 1 }); S(s.q(".duo"), { s: mel(1.12, 1, recul), x: mel(330, 0, recul) });
  S(s.q(".telephone"), { y: (1 - P(t, D("02") - 0.4, D("02") + 0.5, E.out5)) * 1050, x: t > 75.6 && t < 76.1 ? Math.sin(t * 75) * 5 : 0 });
  S(s.q(".awa"), { r: Math.sin(t * 1.2) * 0.7 }); S(s.q(".meme-parle"), { r: Math.sin(t * 1.5 + 1) * 0.8 + (t > D("07") && t < D("07") + 3.2 ? 3 : 0) });
  parler(s, t, D("07") + 0.2, D("07") + 3);

  const choix = D("03") + 5.2, prise = D("06") + 2.3, cloche = D("09") + 4.3;
  montrer(s, t, [["accueil", 0], ["demarche", choix + 0.25], ["billet", prise + 0.3]]);
  s.qa(".heureTel").forEach((e) => { e.textContent = t < 45 ? "7:38" : t < D("10") + 5 ? "7:40" : t < D("10") + 5.9 ? "7:52" : "8:06"; });

  // La page d'accueil : on descend jusqu'aux démarches.
  const a = dans("accueil"), hq = s.hq ??= a.getElementById("question").getBoundingClientRect().top;
  defiler("accueil", P(t, D("03") + 0.9, D("03") + 2, E.io) * (hq - 92));
  const touche = (d, id, q, fond) => { d.getElementById(id).style.background = t > q && t < q + 0.25 ? fond : ""; };
  touche(a, "d1", choix, "#d3ddd8");
  if (t < choix + 0.2) toucher(s, "t1", t, choix, ...centre("accueil", "#d1", 0.6)); else S(s.q(".t1"), { op: 0 });

  // La démarche : l'attente, les papiers, la priorité, le bouton.
  const d = dans("demarche"), h = s.h ??= Object.fromEntries(["attente", "apporter", "priorite", "prendre"].map((x) => [x, d.getElementById(x).getBoundingClientRect().top]));
  const y = [[D("04") + 0.6, D("04") + 1.4, h.attente - 330], [D("04") + 2.9, D("04") + 3.7, h.apporter - 150], [D("05") - 0.2, D("05") + 0.7, h.priorite - 90], [D("06") + 0.2, D("06") + 1.2, h.prendre - 560]].reduce((p, [q, r, v]) => mel(p, v, P(t, q, r, E.io)), 0);
  defiler("demarche", y);
  d.querySelectorAll("input[type=checkbox]").forEach((c, i) => { c.checked = t > D("04") + 4.5 + i * 0.9; });
  d.querySelectorAll("input[type=radio]").forEach((c, i) => { c.checked = i === (t > D("05") + 5.5 ? 3 : 0); });
  if (t > D("05") && t < D("05") + 7) toucher(s, "t2", t, D("05") + 5.5, ...centre("demarche", "#priorite label:last-child", 0.62)); else S(s.q(".t2"), { op: 0 });
  touche(d, "prendre", prise, "#004d38");
  if (t > D("06") && t < prise + 0.25) toucher(s, "t3", t, prise, ...centre("demarche", "#prendre", 0.78)); else S(s.q(".t3"), { op: 0 });

  // Le ticket.
  const b = dans("billet"), g = s.g ??= { prevenir: b.getElementById("prevenir").getBoundingClientRect().top, pied: b.getElementById("pied").getBoundingClientRect().top };
  const chute = P(t, prise + 0.5, prise + 1.2, E.rebond);
  b.getElementById("billet").style.transform = `translateY(${(1 - chute) * -420}px)`;
  const z = [[D("08") + 0.2, D("08") + 1.4, 9999], [D("09") - 0.3, D("09") + 0.8, g.prevenir - 470], [D("10") - 0.3, D("10") + 0.6, 0]].reduce((p, [q, r, v]) => mel(p, Math.min(v, b.documentElement.scrollHeight - 784), P(t, q, r, E.io)), 0);
  defiler("billet", z);
  b.getElementById("prive").style.cssText = t > D("08") + 1.4 && t < D("09") ? "background:#ffd9b3;color:#0f211a;font-weight:700" : "";
  const actif = t > cloche + 0.15;
  b.querySelector(".avant").style.display = actif ? "none" : "block"; b.querySelector(".apres").style.display = actif ? "block" : "none";
  touche(b, "cloche", cloche, "#004d38");
  if (t > D("09") && t < cloche + 0.14) toucher(s, "t4", t, cloche, ...centre("billet", "#cloche", 0.85)); else S(s.q(".t4"), { op: 0 });
  s.q(".verrou").style.opacity = Math.min(P(t, D("09") + 5.2, D("09") + 5.5, E.lin), 1 - P(t, D("10") - 0.5, D("10") - 0.2, E.lin));
  const n = t < D("10") + 5 ? 4 : t < D("10") + 5.9 ? 3 : 2;
  b.getElementById("avant").textContent = `${n} personnes avant vous`;
  b.getElementById("attente").textContent = { 4: ATTENTE, 3: "5 à 15 min", 2: "5 à 10 min" }[n];
  b.getElementById("phrase").textContent = n > 2 ? BILLET.phrase : "Restez à proximité, votre tour approche.";
  S(s.q(".avis"), { y: (1 - P(t, 75.4, 75.9, E.out5)) * -230, op: P(t, 75.4, 75.55, E.lin) });

  vue("k-attente", D("04") + 0.8, D("04") + 3); vue("k-papiers", D("04") + 3.8, D("05") - 0.2);
  vue("k-age", D("05") + 0.7, D("06") - 0.2); vue("k-enceinte", D("05") + 2.1, D("06") - 0.2); vue("k-fauteuil", D("05") + 3.5, D("06") - 0.2);
  vue("k-nom", D("08") + 2.4, D("09") - 0.2); vue("k-tel", D("08") + 3.5, D("09") - 0.2);
  vue("k-cloche", D("09") + 2.6, D("10") - 0.2); vue("k-iphone", D("09") + 3.2, D("10") - 0.2);
  vue("k-nombre", D("10") + 3.9, 77.8);
  s.q(".chiffre").textContent = n;
  S(s.q(".chiffre"), { s: 1 + 0.16 * (1 - P(t, D("10") + { 4: 3.9, 3: 5, 2: 5.9 }[n], D("10") + { 4: 4.3, 3: 5.4, 2: 6.3 }[n])) });
});

// ---------- 2. L'appel : la salle et le téléphone ----------
const SALLE = { org: "Mairie des Lagunes", site: "Mairie principale", heure: "08:21", services: [["A", "État civil", ATTENTE], ["B", "Légalisation", "5 à 10 min"], ["C", "Mariages", "Moins de 5 min"]] };
const AVANT = [["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"], ["B005", "Guichet 1"]];
scene(77.4, 83.4, `<div class="plein" style="background:#f6dfb8"></div><div class="abs" style="left:0;top:880px;width:1920px;height:200px;background:#e2b27c"></div>
  <div class="televiseur" style="left:70px;top:130px">${ecran("tv", 1600, 900, 0.74, ecranTV({ ...SALLE, numero: "A011", guichet: "Guichet 1", appele: false, avant: AVANT }))}</div>
  ${telephone([["avantAppel", ecranTicket({ ...BILLET, avant: "Vous êtes le prochain", attente: "Moins de 5 min", phrase: "Restez à proximité, votre tour approche." })], ["appele", ecranAppel({ numero: "A012", guichet: "Guichet 2" })]], "left:1390px;top:40px")}`, (t, s) => {
  const a = 0.5, oui = t >= a, d = dans("tv"), ap = d.getElementById("appel");
  d.getElementById("numero").textContent = oui ? "A012" : "A011"; d.getElementById("guichet").textContent = oui ? "Guichet 2" : "Guichet 1";
  if (oui) clignoter(ap, t - a); else ap.style.backgroundColor = "#fff";
  d.getElementById("avant").innerHTML = (oui ? [["A011", "Guichet 1"], ...AVANT.slice(0, 3)] : AVANT).map(casePassee).join("");
  s.qa(".page").forEach((e) => { e.style.visibility = (e.dataset.page === "appele") === oui ? "visible" : "hidden"; });
  clignoter(dans("appele").getElementById("appel"), t - a);
  s.q(".barre").style.background = oui ? dans("appele").getElementById("appel").style.backgroundColor : VERT;
  s.q(".barre").style.color = oui ? "#0f211a" : "#fff"; s.qa(".barre [fill='#fff']").forEach((x) => { x.style.fill = oui ? "#0f211a" : ""; }); s.q(".heureTel").textContent = "8:21";
  S(s.q(".telephone"), { x: oui && t < a + 1.2 ? Math.sin(t * 75) * 6 : 0 });
});

// ---------- 3. Absent, puis de retour ----------
scene(83.4, 92.9, `${cour(false)}
  <div class="abs lui" style="left:0;top:345px;width:276px">${debout({ ...FOULE[3], humeur: "neutre", droite: [[226, 296], [196, 330]], objet: '<rect x="176" y="280" width="40" height="70" rx="8" fill="#0f211a"/>' })}</div>
  <div class="abs minuteur" style="left:860px;top:260px;width:380px;height:380px"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="#fff"/><circle cx="100" cy="100" r="80" fill="none" stroke="#d3ddd8" stroke-width="14"/><circle class="arc" cx="100" cy="100" r="80" fill="none" stroke="#ff8a1f" stroke-width="14" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 100 100)"/><text x="100" y="112" text-anchor="middle" font-family="Sansation" font-weight="700" font-size="62" fill="#0f211a">20</text><text x="100" y="138" text-anchor="middle" font-family="Kumbh" font-weight="700" font-size="20" fill="#0f211a">minutes</text></svg></div>
  ${telephone([["absent", ecranTicket({ ...BILLET, priorite: undefined, numero: "A009", heure: "7 h 26", etat: "absent", avant: "Vous étiez absent à l’appel", attente: undefined, phrase: "Vous pouvez encore reprendre votre place." })], ["revenu", ecranTicket({ ...BILLET, priorite: undefined, numero: "A009", heure: "7 h 26", avant: "Vous êtes le prochain", attente: "Moins de 5 min", phrase: "Restez à proximité, votre tour approche." })]], "left:1330px;top:40px")}${doigt("t5")}`, (t, s) => {
  const q = 6.9, m = marche(t, 0, 1.6), k = P(t, 0, 1.6, E.out);
  S(s.q(".lui"), { x: 1000 - k * 520 - 480 + k * 480 - (1 - k) * 700, y: m.y, r: m.r });
  montrer(s, t, [["absent", -1], ["revenu", q + 0.25]]);
  s.q(".heureTel").textContent = "8:19";
  if (t < q + 0.2) toucher(s, "t5", t, q, ...centre("absent", "#revenir", 0.86)); else S(s.q(".t5"), { op: 0 });
  dans("absent").getElementById("revenir").style.background = t > q && t < q + 0.25 ? "#004d38" : "";
  const v = P(t, 4.9, 5.3, E.rebond); S(s.q(".minuteur"), { s: 0.6 + 0.4 * v, op: P(t, 4.9, 5.1, E.lin) });
  s.q(".arc").setAttribute("stroke-dashoffset", -P(t, 5.3, 9.4, E.lin) * 30);
});

// ---------- 4. À l'hôpital, un seul ticket ----------
const ETAPES = [["accueil", "Accueil"], ["caisse", "Caisse"], ["docteur", "Médecine générale"]], XE = [190, 570, 950];
scene(92.9, 102.8, `<div class="plein" style="background:#d6e8ee"></div><div class="abs" style="left:0;top:850px;width:1920px;height:230px;background:#aecbd6"></div><div class="abs titre" style="left:120px;top:90px;font-size:64px;color:#0b5c7a">Hôpital des Palmiers</div>
  <div class="abs" style="left:290px;top:726px;width:760px;height:14px;border-radius:7px;background:#fff"></div><div class="abs trajet" style="left:290px;top:726px;width:760px;height:14px;border-radius:7px;background:#0b5c7a;transform-origin:0 0"></div>
  ${ETAPES.map(([ic, n], i) => `<div class="abs lieu" style="left:${XE[i] - 70}px;top:300px;width:340px;text-align:center"><div style="width:230px;height:230px;margin:0 auto;padding:50px;border-radius:50%;background:#fff;color:#0b5c7a;line-height:0" class="rondLieu">${IC[ic]}</div><div class="titre" style="font-size:38px;margin-top:20px">${n}</div></div>`).join("")}
  <div class="abs voyage" style="left:0;top:654px;width:200px;filter:drop-shadow(0 9px 0 rgb(15 33 26 / .22))"><div class="cranté" style="--r:7px;padding:34px 6px;text-align:center"><div style="font-size:20px">Votre numéro</div><div class="titre" style="font-size:60px;color:#0b5c7a;letter-spacing:-.03em">A021</div></div></div>
  ${telephone([["hopital", ecranTicket({ couleur: LAGON, org: "Hôpital des Palmiers", site: "Consultations externes", numero: "A021", demarche: "Consultation générale", heure: "8 h 10", avant: "2 personnes avant vous", attente: "5 à 10 min", phrase: "Restez à proximité, votre tour approche.", etapes: ["Accueil", "Caisse", "Médecine générale"], pieces: ["Carnet de santé"] })]], "left:1370px;top:40px")}`, (t, s) => {
  const o = t - 0.7, pos = P(o, 5.1, 5.7, E.io) + P(o, 5.9, 6.5, E.io), ici = o < 5.4 ? 0 : o < 6.2 ? 1 : 2;
  const x = pos < 1 ? mel(XE[0], XE[1], pos) : mel(XE[1], XE[2], pos - 1);
  S(s.q(".voyage"), { x, y: -Math.abs(Math.sin(pos * Math.PI)) * 40, r: Math.sin(t * 2) * 2 });
  S(s.q(".trajet"), { sx: pos / 2, sy: 1 });
  s.qa(".lieu").forEach((e, i) => { const k = P(t, 0.3 + i * 0.2, 0.9 + i * 0.2, E.rebond); S(e, { s: k * (i === ici ? 1.05 : 0.95), op: P(t, 0.3 + i * 0.2, 0.5 + i * 0.2) }); });
  s.qa(".rondLieu").forEach((e, i) => { e.style.background = i <= ici ? "#0b5c7a" : "#fff"; e.style.color = i <= ici ? "#fff" : "#0b5c7a"; });
  avancer(dans("hopital"), ici); s.q(".barre").style.background = LAGON;
  const d = dans("hopital"); d.getElementById("avant").textContent = ici === 2 ? "3 personnes avant vous" : ici ? "1 personne avant vous" : "2 personnes avant vous";
  d.getElementById("attente").textContent = ["5 à 10 min", "Moins de 5 min", "25 à 40 min"][ici]; d.getElementById("phrase").textContent = ici === 2 ? BILLET.phrase : "Restez à proximité, votre tour approche.";
  s.q(".heureTel").textContent = ["8:24", "8:41", "8:52"][ici];
  defiler("hopital", P(t, 3.8, 4.8, E.io) * 190);
});

// ---------- 5. L'avis ----------
scene(102.8, 114.3, `<div class="plein" style="background:#8fd0e6"></div><div class="abs" style="left:0;top:792px;width:1920px;height:288px;background:#e2b27c;border-top:16px solid #cf9b63"></div><div class="plein" style="overflow:visible;transform:translateX(-410px)">${mairie()}</div>
  <div class="abs meme-parle" style="left:120px;top:340px;width:280px">${debout({ ...MEME, humeur: "content", gauche: [[80, 296], [120, 350]], objet: '<g transform="rotate(8 128 340)"><path d="M92 300h74v92H92z" fill="#fff"/><path d="M104 318h50M104 334h50M104 350h34" stroke="#91a39b" stroke-width="5"/></g>' })}</div><div class="abs awa" style="left:410px;top:372px;width:262px">${debout({ ...AWA, robe: false, haut: "#ffb02e", bas: "#1f3f77", gauche: [[84, 300], [90, 382]], droite: [[226, 296], [196, 330]], objet: '<rect x="176" y="280" width="40" height="70" rx="8" fill="#0f211a"/>' })}</div>
  ${telephone([["fini", ecranTicket({ ...BILLET, etat: "termine", avant: "C’est terminé", attente: undefined, phrase: "Merci de votre visite." })]], "left:1330px;top:40px")}${doigt("t6")}`, (t, s) => {
  const q = D("15") - 102.8 + 3.1, d = dans("fini"), mis = t > q + 0.1;
  const h = s.h ??= d.getElementById("v0").getBoundingClientRect().top;
  defiler("fini", P(t, 1.6, 2.7, E.io) * Math.min(h - 430, d.documentElement.scrollHeight - 784));
  d.getElementById("v0").classList.toggle("btn-clair", !mis);
  d.getElementById("merciAvis").textContent = mis ? "Merci, votre avis est enregistré." : "Votre réponse ne contient ni nom ni numéro de téléphone.";
  if (t > 3 && t < q + 0.6) toucher(s, "t6", t, q, ...centre("fini", "#v0", 0.6)); else S(s.q(".t6"), { op: 0 });
  s.q(".heureTel").textContent = "8:34";
  parler(s, t, D("15") - 102.8 + 0.1, D("15") - 102.8 + 3.7);
  S(s.q(".meme-parle"), { r: Math.sin(t * 1.6) * 1 }); S(s.q(".awa"), { r: Math.sin(t * 1.3 + 1) * 0.8 });
});
fermeture(114.3, DUREE);
