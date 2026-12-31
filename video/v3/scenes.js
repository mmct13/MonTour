// Vidéo 3 : prendre son ticket sans téléphone.
const DEBUTS = { "v3-01": 3.7, "v3-02": 13, "v3-03": 18.8, "v3-04": 27.5, "v3-05": 42.8, "v3-06": 49.3, "v3-07": 57.1, "v3-08": 63, "v3-09": 69.4, "v3-10": 75, "v3-11": 79.6, "v3-12": 86.8 };
const DUREE = 98.9;
const D = (n) => DEBUTS[`v3-${n}`];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);
ouverture(3.3, "Prendre son ticket sans&nbsp;téléphone");
const LIEU = { couleur: MARINE, org: "Centre des impôts du Plateau fleuri", site: "Accueil du public" };
const impots = () => mairie("Centre des impôts", MARINE, "#152c55");

// ---------- 1. La boutique ----------
const PETIT_TEL = '<g transform="rotate(8 268 232)"><rect x="250" y="196" width="36" height="74" rx="8" fill="#0f211a"/><rect x="255" y="203" width="26" height="22" rx="2" fill="#b9d2c6"/><path d="M257 234h22M257 244h22M257 254h22" stroke="#91a39b" stroke-width="5" stroke-dasharray="5 3.500"/></g>';
scene(3.3, 12.6, `${boutique()}<div class="abs meme-parle" style="left:420px;top:330px;width:290px">${debout({ ...MOUSSA, droite: [[238, 290], [268, 240]], objet: PETIT_TEL })}</div>
  <div class="abs bulle" style="left:110px;top:210px;width:290px;height:236px;border-radius:40px;background:#fff;display:flex;align-items:center;justify-content:center;gap:16px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18);transform-origin:100% 100%"><div style="width:140px">${logo(false, "")}</div><div class="titre" style="font-size:130px;color:#ff8a1f">?</div></div>`, (t, s) => {
  parler(s, t, 0.6, 8.9); S(s.q(".meme-parle"), { r: Math.sin(t * 1.6) * 1 });
  const k = P(t, 6.8, 7.2, E.rebond); S(s.q(".bulle"), { s: 0.6 + 0.4 * k, op: P(t, 6.8, 7, E.lin) });
});

// ---------- 2. En route vers les impôts ----------
scene(12.6, 18.4, `<div class="plein" style="background:#8fd0e6"></div>${impots()}<div class="abs moussa" style="left:0;top:352px;width:270px">${debout(MOUSSA)}</div>`, (t, s) => {
  const m = marche(t, 0, 5.2); S(s.q(".moussa"), { x: mel(160, 1130, P(t, 0, 5.2, E.lin)), y: m.y, r: m.r, op: 1 - P(t, 5.1, 5.5, E.lin) });
});

// ---------- 3. La borne ----------
const CHOIX = [["Déposer une déclaration", "Entreprise ou particulier.", "5 à 10 min", "papiers"], ["Payer un impôt ou une taxe", "Régler un avis reçu.", "Moins de 5 min", "caisse"], ["Demander une attestation", "Attestation fiscale.", "15 à 30 min", "tampon"]];
const B0 = 18.4, ONDES = '<g fill="none" stroke="#ff8a1f" stroke-width="16" stroke-linecap="round"><path d="M20 90q32 40 0 80"/><path d="M62 56q62 74 0 148"/><path d="M106 22q92 108 0 216"/></g>';
scene(B0, 62.8, `<div class="plein pres" style="transform-origin:1060px 300px"><div class="plein" style="background:#dfe5f0"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#bcc7db"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:30px;background-color:${MARINE}"></div>
  <div class="abs moussa" style="left:330px;top:300px;width:290px">${debout({ ...MOUSSA, droite: [[238, 290], [272, 236]] })}</div>
  <div class="abs" style="left:825px;top:930px;width:460px;height:30px;border-radius:10px;background:#0f211a"></div><div class="abs" style="left:970px;top:840px;width:170px;height:110px;background:#26352e"></div>
  <div class="televiseur" style="left:700px;top:46px;padding:20px;border-radius:34px">${ecran("borne", 860, 1060, 0.78, ecranBorne({ ...LIEU, demarches: CHOIX, rdv: false, choix: CHOIX[1][0], numero: "C008" }))}</div>
  <svg class="abs ondes" style="left:1440px;top:330px" width="220" height="260" viewBox="0 0 220 260">${ONDES}</svg></div>
  ${["a0", "a1", "a2", "a3", "a4"].map(anneau).join("")}${["d1", "d2", "d3"].map(doigt).join("")}`, (t0, s) => {
  const t = t0 + B0, d = dans("borne"), ecoute = D("04") - 0.5, choix = D("05") + 5.3, non = D("06") + 6.5;
  const etape = t < choix + 0.2 ? "demarches" : t < non + 0.2 ? "priorites" : t < non + 0.75 ? "instant" : "ticket";
  d.querySelectorAll(".etape").forEach((e) => { e.style.display = e.id === etape ? (/ticket|instant/.test(e.id) ? "grid" : "flex") : "none"; });
  // On se rapproche pendant que la borne lit les choix.
  S(s.q(".pres"), { s: 1 + 0.45 * (P(t, D("04") + 2.3, D("04") + 3.3, E.io) - P(t, choix + 0.25, choix + 1, E.io)) });
  const dessin = P(t, D("05") + 1.2, D("05") + 1.8, E.rebond);
  d.querySelectorAll(".icone").forEach((e) => { e.style.display = dessin > 0 ? "" : "none"; e.style.transform = `scale(${dessin})`; });
  const appuye = (id, q) => { const e = d.getElementById(id), o = t > q && t < q + 0.2; e.style.background = o ? MARINE : ""; e.style.color = o ? "#fff" : ""; };
  appuye("ecouter", ecoute); appuye("choix", choix); appuye("non", non);
  const cible = (cl, q, sel, page) => { if (etape === page && t > q - 0.6 && t < q + 0.55) toucher(s, cl, t, q, ...centre("borne", sel, 0.78)); else S(s.q("." + cl), { op: 0 }); };
  cible("d1", ecoute, "#ecouter", "demarches"); cible("d2", choix, "#choix", "demarches"); cible("d3", non, "#non", "priorites");
  entourer(s, "a0", t, D("03") + 5.5, ecoute, "borne", "#ecouter");
  [[3.4, 7.4], [7.4, 11.75], [11.75, 14.8]].forEach(([a, b], i) => entourer(s, "a" + (i + 1), t, D("04") + a, D("04") + b, "borne", `[data-n="${i}"]`));
  if (etape === "priorites") entourer(s, "a4", t, D("06") + 3.3, D("06") + 5.2, "borne", "#ecouter2"); else s.q(".a4").style.opacity = 0;
  const parle = (t > D("04") && t < D("04") + 14.7) || (t > D("07") && t < D("07") + 5.1);
  s.qa(".ondes path").forEach((p, i) => p.setAttribute("opacity", parle ? borne(Math.sin(t * 7 - i * 0.9) * 0.6 + 0.5) : 0));
  S(s.q(".moussa"), { r: Math.sin(t * 1.5) * 0.7 });
});

// ---------- 4. Le ticket en papier ----------
const ZP = 1.38;
scene(62.8, 69.1, `<div class="plein" style="background:#dfe5f0"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#bcc7db"></div>
  <div class="abs moussa" style="left:250px;top:300px;width:290px">${debout({ ...MOUSSA, droite: [[238, 290], [272, 236]] })}</div>
  <div class="abs" style="left:680px;top:92px;width:620px;height:900px;overflow:hidden"><div class="abs papier" style="left:101px;top:0;width:${303 * ZP}px">${ecran("papier", 303, 612, ZP, ecranPapier({ ...LIEU, numero: "C008", demarche: CHOIX[1][0], avant: "1 personne avant vous", pieces: ["Avis d’imposition", "Moyen de paiement"], quand: "12 janvier 2027 à 08:12" }))}</div></div>
  <div class="abs" style="left:640px;top:0;width:700px;height:96px;background:#0f211a;border-radius:0 0 30px 30px"></div><div class="abs" style="left:740px;top:78px;width:500px;height:18px;border-radius:9px;background:#4b5b54"></div>
  ${[["k1", "C008", 200, '<div class="titre" style="font-size:84px;color:#1f3f77">C008</div>', "Ton numéro"], ["k2", "", 470, `<div style="width:120px;height:120px;margin:0 auto;color:#1f3f77;line-height:0">${IC.papiers}</div>`, "Les papiers à&nbsp;préparer"]].map(([c, , y, dessus, x]) => `<div class="abs ${c}" style="left:1410px;top:${y}px;width:360px;padding:26px 20px;border-radius:26px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)">${dessus}<div class="titre" style="font-size:38px;margin-top:10px">${x}</div></div>`).join("")}
  ${anneau("b1")}${anneau("b2")}`, (t, s) => {
  S(s.q(".papier"), { y: -(1 - P(t, 0.3, 3, E.lin)) * 612 * ZP }); S(s.q(".moussa"), { r: Math.sin(t * 1.5) * 0.7 });
  [["k1", 3.5], ["k2", 4.7]].forEach(([c, a]) => S(s.q("." + c), { s: 0.7 + 0.3 * P(t, a, a + 0.4, E.rebond), op: P(t, a, a + 0.2, E.lin) }));
  entourer(s, "b1", t, 3.5, 4.8, "papier", "#numero"); entourer(s, "b2", t, 4.8, 6.6, "papier", "#pieces");
});

// ---------- 5. La salle ----------
const AVANTS = [["A014", "Bureau 1"], ["B011", "Bureau 3"], ["C006", "Bureau 2"], ["A013", "Bureau 1"]];
scene(69.1, 79.2, `<div class="plein" style="background:#e9e3d6"></div><div class="abs" style="left:0;top:850px;width:1920px;height:230px;background:#cdbb95"></div>
  <div class="televiseur" style="left:850px;top:70px">${ecran("tv", 1600, 900, 0.62, ecranTV({ ...LIEU, heure: "08:17", numero: "C007", guichet: "Bureau 2", appele: false, avant: AVANTS, services: [["A", "Accueil et orientation", "5 à 10 min"], ["B", "Déclarations", "15 à 30 min"], ["C", "Paiements", "Moins de 5 min"]] }))}</div>
  <div class="abs" style="left:40px;top:398px;width:262px">${assise({ ...FOULE[4], humeur: "neutre" })}</div><div class="abs" style="left:560px;top:398px;width:262px">${assise({ ...FOULE[5], humeur: "neutre" })}</div>
  <div class="abs moussa" style="left:300px;top:390px;width:266px">${assise({ ...MOUSSA, objet: PAPIER("C008", 150, 336) })}</div><svg class="abs ondes" style="left:1740px;top:660px" width="150" height="180" viewBox="0 0 220 260">${ONDES}</svg>`, (t, s) => {
  const a = D("10") - 69.1 - 0.8, oui = t >= a, d = dans("tv"), ap = d.getElementById("appel");
  d.getElementById("numero").textContent = oui ? "C008" : "C007";
  if (oui) clignoter(ap, t - a); else ap.style.backgroundColor = "#fff";
  d.getElementById("avant").innerHTML = (oui ? [["C007", "Bureau 2"], ...AVANTS.slice(0, 3)] : AVANTS).map(casePassee).join("");
  s.qa(".ondes path").forEach((p, i) => p.setAttribute("opacity", oui && t < a + 4.6 ? borne(Math.sin(t * 7 - i * 0.9) * 0.6 + 0.5) : 0));
  const saut = P(t, a + 0.7, a + 1.3, E.lin); S(s.q(".moussa"), { y: -Math.sin(saut * Math.PI) * 26, r: Math.sin(t * 1.4) * 0.7 });
});

// ---------- 6. L'agent donne le ticket ----------
scene(79.2, 86.4, `<div class="plein" style="background:#dfe5f0"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#bcc7db"></div>
  <div class="abs" style="left:560px;top:270px;width:290px">${debout({ ...AGENT, gauche: [[60, 286], [6, 268]], objet: '<path d="M150 200l-9 14 9 62 9-62z" fill="#1f3f77"/>' })}</div>
  <div class="abs dame" style="left:130px;top:322px;width:284px">${debout({ ...FOULE[4], humeur: "content", droite: [[236, 300], [282, 262]] })}</div>
  <div class="abs" style="left:470px;top:610px;width:520px;height:330px;border-radius:14px 14px 0 0;background:${MARINE}"></div><div class="abs" style="left:446px;top:590px;width:568px;height:34px;border-radius:10px;background:#8a5a34"></div><div class="abs titre" style="left:470px;top:720px;width:520px;text-align:center;color:#fff;font-size:60px">Accueil</div>
  <svg class="abs donne" style="left:0;top:0" width="120" height="130" viewBox="-60 -65 120 130">${PAPIER("C009", 0, 0, 4)}</svg>
  <div class="fenetre" style="left:1120px;top:120px"><div class="haut"><i></i><i></i><i></i></div>${ecran("guichet", 480, 470, 1.4, ecranTicketAccueil({ couleur: MARINE, demarche: CHOIX[1][0], numero: "C009" }))}</div>${doigt("d4")}`, (t, s) => {
  const q = 3, d = dans("guichet");
  d.getElementById("cree").style.visibility = t > q + 0.3 ? "visible" : "hidden"; d.getElementById("creer").style.background = t > q && t < q + 0.2 ? "#152c55" : "";
  if (t < q + 0.6) toucher(s, "d4", t, q, ...centre("guichet", "#creer", 0.75)); else S(s.q(".d4"), { op: 0 });
  const k = P(t, 4, 4.9, E.io); S(s.q(".donne"), { x: mel(500, 340, k), y: mel(480, 500, k) - Math.sin(k * Math.PI) * 26, op: P(t, 3.5, 3.8, E.lin) });
  S(s.q(".dame"), { r: Math.sin(t * 1.4) * 0.7 });
});

// ---------- 7. Moussa repart ----------
scene(86.4, 92.9, `<div class="plein" style="background:#8fd0e6"></div>${impots()}<div class="abs meme-parle" style="left:0;top:340px;width:284px">${debout({ ...MOUSSA, droite: [[238, 290], [260, 214]] })}</div>`, (t, s) => {
  const p = P(t, 3.9, 6.6, E.lin), m = marche(t, 3.9, 6.6);
  S(s.q(".meme-parle"), { x: mel(760, 180, p), y: m.y, r: p > 0 ? m.r : Math.sin(t * 1.8) * 1.4 }); parler(s, t, 0.5, 5.9);
});
fermeture(92.9, DUREE);
