// Vidéo 1 : MonTour, c'est quoi ? `DEBUTS` : la seconde où commence chaque réplique (aussi lu par outils/son.mjs).
const DEBUTS = { "v1-01": 1, "v1-02": 8, "v1-03": 12.3, "v1-04": 20.6, "v1-05": 26.6, "v1-06": 35, "v1-07": 43.6, "v1-08": 49.4, "v1-09": 57.1, "v1-10": 63.9, "v1-11": 69 };
const DUREE = 82, SANS_SOUS_TITRE = ["v1-11"];
document.getElementById("film").insertAdjacentHTML("beforeend", MOTIFS);

// ---------- 1. Cinq heures du matin ----------
scene(0, 12.1, `${cour(true)}
  <div class="abs lueur" style="left:380px;top:420px;width:640px;height:420px;background:radial-gradient(closest-side,rgb(255 199 96 / .5),transparent)"></div>
  <div class="abs titre heure" style="right:150px;top:330px;color:#fff;font-size:150px">5 h 00</div>
  <div class="abs meme-parle" style="left:0;top:345px;width:270px">${debout({ ...MEME, objet: SAC })}</div>
  <div class="plein" style="background:#0a1424;pointer-events:none" id="noir1"></div>`, (t, s) => {
  s.qa(".etoile").forEach((e, i) => e.setAttribute("opacity", 0.55 + 0.45 * Math.sin(t * 1.7 + i * 1.9)));
  const l = P(t, 1.3, 1.5, E.lin) * (t < 1.75 && t > 1.6 ? 0.35 : 1);
  s.q(".fenetre-allumee").setAttribute("opacity", l); s.q(".lueur").style.opacity = l;
  S(s.q(".heure"), { y: (1 - P(t, 1, 1.8)) * 40, op: P(t, 1, 1.8) });
  const arrive = P(t, 3.5, 5.3, E.io), part = P(t, 11, 12.6, E.in), m = t < 7 ? marche(t, 3.5, 5.3) : marche(t, 11, 12.6);
  S(s.q(".meme-parle"), { x: 190 + arrive * 760 + part * 620, y: m.y, r: m.r, op: P(t, 3.4, 3.8, E.lin) });
  parler(s, t, 8.3, 11.3);
  s.q("#noir1").style.opacity = 1 - P(t, 0, 1.2, E.lin);
}, { fondu: 0 });

// ---------- 2. Le rang ----------
const PLACES = [1190, 1060, 930, 800, 670, 540, 410, 280, 150];
const RANG = [FOULE[2], FOULE[1], { ...MEME, humeur: "las" }, FOULE[0], FOULE[4], FOULE[3], FOULE[5], FOULE[1], FOULE[2]];
const file = () => RANG.map((p, i) => `<div class="abs gens" style="left:${PLACES[i] - 110}px;top:${470 + (i % 2) * 16}px;width:215px">${debout(p)}</div>`).join("");
scene(12.1, 20.4, `<div class="plein" style="background:linear-gradient(#f4b183,#fbe3c3 70%)"></div><div class="plein midi" style="background:linear-gradient(#8fd0e6,#e8f4ee 70%)"></div>
  <svg class="plein" viewBox="0 0 1920 1080"><circle class="rayon" r="170" fill="#ffc760" opacity=".28"/><circle class="soleil" r="84" fill="#ffb02e"/></svg>${mairie()}${file()}
  <div class="abs titre" style="left:120px;top:90px;padding:20px 44px 24px;border-radius:20px;background:#0f211a;color:#fff;font-size:120px;font-variant-numeric:tabular-nums" id="heure2">5 h 00</div>`, (t, s) => {
  const j = P(t, 0.6, 7.6, E.io), h = 5 + j * 6;
  s.q(".midi").style.opacity = P(j, 0, 0.6, E.lin);
  for (const c of [".soleil", ".rayon"]) { s.q(c).setAttribute("cx", mel(560, 930, j)); s.q(c).setAttribute("cy", mel(620, 150, P(j, 0, 1, E.out))); }
  s.q(".rayon").setAttribute("r", 150 + Math.sin(t * 3) * 14);
  s.q("#heure2").textContent = `${Math.floor(h)} h ${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
  s.qa(".gens").forEach((g, i) => {
    const a = i < 3 ? -1 : (i - 3) * 0.75 + 0.7, k = P(t, a, a + 0.9, E.out), m = marche(t, a, a + 0.75);
    S(g, { x: (1 - k) * -520, y: m.y, r: m.r || Math.sin(t * 1.4 + i * 2) * 1.3, op: P(t, a, a + 0.25, E.lin) });
  });
});

// ---------- 3. Le ticket fait le rang ----------
const NUMEROS = ["A009", "B004", "A010", "C006", "A011", "B005", "A012", "C007", "B006"];
scene(20.4, 26.2, `<div class="plein" style="background:linear-gradient(#8fd0e6,#e8f4ee 70%)"></div>${mairie()}${file()}
  ${NUMEROS.map((n, i) => `<div class="abs billet" style="left:${PLACES[i] - 60}px;top:560px;width:120px;filter:drop-shadow(0 9px 0 rgb(15 33 26 / .22))"><div class="cranté" style="--r:6px;padding:36px 4px;text-align:center"><div style="font-size:15px">Votre numéro</div><div class="titre" style="font-size:39px;margin-top:4px;color:#00664a;letter-spacing:-.03em">${n}</div></div></div>`).join("")}
  <div class="abs vert" style="left:960px;top:540px;width:2300px;height:2300px;margin:-1150px;border-radius:50%;background:#00664a"></div>
  <div class="abs pagne bandeau" style="left:0;top:752px;width:1920px;height:66px"></div>
  <div class="abs marque" style="left:0;top:350px;width:1920px;display:flex;justify-content:center;align-items:center;gap:44px;color:#fff"><div style="width:270px">${logo(true, "")}</div><div class="titre" style="font-size:230px">MonTour</div></div>`, (t, s) => {
  s.qa(".gens").forEach((g, i) => { const a = 1.1 + i * 0.13; S(g, { y: -P(t, a, a + 0.5, E.in) * 70, s: 1 - P(t, a, a + 0.5) * 0.35, op: 1 - P(t, a, a + 0.4, E.lin) }); });
  s.qa(".billet").forEach((g, i) => {
    const a = 1.35 + i * 0.13, k = P(t, a, a + 0.55, E.rebond), v = P(t, 3.05 + i * 0.03, 3.9 + i * 0.03, E.io);
    S(g, { x: v * (960 - PLACES[i]), y: Math.sin(t * 2.6 + i) * 9 - v * 150, r: (i % 2 ? 4 : -4) * k + v * (i - 4) * 16, s: k * (1 - v * 0.45), op: P(t, a, a + 0.12, E.lin) });
  });
  S(s.q(".vert"), { s: P(t, 3.35, 4.1, E.io) });
  S(s.q(".marque"), { y: (1 - P(t, 3.7, 4.4)) * 60, op: P(t, 3.7, 4.2) });
  s.q(".bandeau").style.clipPath = `inset(0 ${(1 - P(t, 4.1, 5, E.io)) * 100}% 0 0)`;
});

// ---------- 4. Avec un téléphone ----------
scene(26.2, 34.7, `${cour(false)}
  <div class="abs meme-assise" style="left:915px;top:378px;width:290px">${assise({ ...MEME, humeur: "content" })}</div>
  <div class="telephone" style="left:1330px;top:44px"><div style="position:relative">${ecran("ticket", 400, 800, 1.04, ecranTicket({ numero: "A012", demarche: "Extrait d’acte de naissance", heure: "7 h 40", avant: "4 personnes avant vous", attente: "25 à 40 min", phrase: "Vous pouvez vous éloigner. Gardez cette page ouverte." }))}
    <div class="abs" style="left:26px;right:26px;top:14px;display:flex;justify-content:space-between;color:#fff;font-size:19px;font-weight:700"><span id="heureTel">7:41</span><svg width="52" height="20" viewBox="0 0 52 20"><path d="M0 18V12h4v6zM6 18V8h4v10zM12 18V4h4v14z" fill="#fff"/><rect x="24" y="4" width="24" height="13" rx="3" fill="none" stroke="#fff" stroke-width="2"/><path d="M27 7h15v7H27zM49 8h2v5h-2z" fill="#fff"/></svg></div>
    <div class="abs avis" style="left:12px;right:12px;top:48px;padding:18px 20px;border-radius:24px;background:#fff;box-shadow:0 14px 34px rgb(0 0 0 / .32);display:flex;gap:16px;align-items:center"><img src="/public/icone-192.png" width="58" height="58" style="border-radius:14px"><div style="line-height:1.25"><div style="font-size:17px;color:#4b5b54">MonTour</div><div style="font-size:22px;font-weight:750">A012 : votre tour approche</div><div style="font-size:18px">Personnes avant vous : 2.<br>Revenez à proximité.</div></div></div></div></div>`, (t, s) => {
  const e = P(t, 0.1, 0.9, E.out5), vibre = t > 5.35 && t < 5.9 ? Math.sin(t * 75) * 5 : 0;
  S(s.q(".telephone"), { x: vibre, y: (1 - e) * 900 });
  S(s.q(".meme-assise"), { r: Math.sin(t * 1.3) * 0.8 });
  const d = dans("ticket"), n = t < 3.6 ? 4 : t < 4.7 ? 3 : 2;
  d.getElementById("avant").textContent = `${n} personnes avant vous`;
  d.getElementById("attente").textContent = { 4: "25 à 40 min", 3: "15 à 30 min", 2: "10 à 20 min" }[n];
  d.getElementById("phrase").textContent = n > 2 ? "Vous pouvez vous éloigner. Gardez cette page ouverte." : "Restez à proximité, votre tour approche.";
  s.q("#heureTel").textContent = { 4: "7:41", 3: "7:55", 2: "8:06" }[n];
  S(s.q(".avis"), { y: (1 - P(t, 5.3, 5.8, E.out5)) * -230, op: P(t, 5.3, 5.45, E.lin) });
});

// ---------- 5. Avec la borne ----------
scene(34.7, 43, `<div class="plein" style="background:#dcebe4"></div><div class="abs" style="left:0;top:842px;width:1920px;height:238px;background:#b9d2c6"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:34px"></div>
  <div class="abs moussa" style="left:330px;top:300px;width:282px">${debout({ ...MOUSSA, droite: [[238, 290], [272, 236]] })}</div>
  <div class="abs" style="left:800px;top:900px;width:420px;height:34px;border-radius:10px;background:#0f211a"></div><div class="abs" style="left:930px;top:790px;width:160px;height:120px;background:#26352e"></div>
  <div class="televiseur" style="left:706px;top:56px;padding:20px;border-radius:34px">${ecran("borne", 860, 1100, 0.7, ecranBorne({ choix: "Dossier de mariage", numero: "C008" }))}</div>
  <svg class="abs ondes" style="left:1330px;top:560px" width="220" height="260" viewBox="0 0 220 260"><g fill="none" stroke="#ff8a1f" stroke-width="16" stroke-linecap="round"><path d="M20 90q32 40 0 80"/><path d="M62 56q62 74 0 148"/><path d="M106 22q92 108 0 216"/></g></svg>
  <div class="abs papier" style="left:1400px;top:120px;filter:drop-shadow(0 16px 0 rgb(15 33 26 / .16))"><div class="cranté">${ecran("papier", 303, 478, 1.3, ecranPapier({ numero: "C008", demarche: "Dossier de mariage", avant: "1 personne avant vous", quand: "12 janvier 2027 à 08:12" }))}</div></div>${doigt("d1")}${doigt("d2")}${doigt("d3")}`, (t, s) => {
  const d = dans("borne"), etape = t < 3.95 ? "demarches" : t < 5 ? "priorites" : "ticket";
  d.querySelectorAll(".etape").forEach((e) => { e.style.display = e.id === etape ? (e.id === "ticket" ? "grid" : "flex") : "none"; });
  const appuye = (id, a, b) => { const e = d.getElementById(id); e.style.background = t > a && t < b ? "#00664a" : ""; e.style.color = t > a && t < b ? "#fff" : ""; };
  appuye("ecouter", 2.55, 2.8); appuye("choix", 3.75, 3.95); appuye("non", 4.8, 5);
  // Position d'un bouton de la borne dans l'image.
  const ou = (id) => { const r = d.getElementById(id).getBoundingClientRect(); return [726 + (r.left + r.width * 0.72) * 0.7, 76 + (r.top + r.height / 2) * 0.7]; };
  toucher(s, "d1", t, 2.55, ...(etape === "demarches" ? ou("ecouter") : [0, 0]));
  toucher(s, "d2", t, 3.75, ...(etape === "demarches" ? ou("choix") : [0, 0]));
  toucher(s, "d3", t, 4.8, ...(etape === "priorites" ? ou("non") : [0, 0]));
  s.qa(".ondes path").forEach((p, i) => p.setAttribute("opacity", t > 2.6 && t < 5 ? borne(Math.sin((t - 2.6) * 7 - i * 0.9) * 0.6 + 0.5) : 0));
  const k = P(t, 5.3, 6.5, E.io);
  S(s.q(".papier"), { x: (1 - k) * -330, y: (1 - k) * 560, r: k * 3, s: 0.45 + k * 0.55, op: P(t, 5.3, 5.5, E.lin) });
  S(s.q(".moussa"), { r: Math.sin(t * 1.5) * 0.7 });
});

// ---------- 6. L'écran de la salle ----------
const ATTENTES = [["A", "État civil", "10 à 20 min"], ["B", "Légalisation", "5 à 10 min"], ["C", "Mariages", "Moins de 5 min"]];
const TV = { org: "Mairie des Lagunes", site: "Mairie principale", heure: "08:21", services: ATTENTES };
scene(43, 48.8, `<div class="plein" style="background:#f6dfb8"></div><div class="abs" style="left:0;top:880px;width:1920px;height:200px;background:#e2b27c"></div>
  <div class="televiseur" style="left:206px;top:34px">${ecran("tv", 1600, 900, 0.92, ecranTV({ ...TV, numero: "A011", guichet: "Guichet 1", appele: false, avant: [["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"], ["B005", "Guichet 1"]] }))}</div>`, (t, s) => {
  const d = dans("tv"), a = 0.55, appel = d.getElementById("appel"), oui = t >= a;
  d.getElementById("numero").textContent = oui ? "A012" : "A011";
  d.getElementById("guichet").textContent = oui ? "Guichet 2" : "Guichet 1";
  appel.className = appel.className.replace(/bg-appel text-sur-appel|bg-white/, oui ? "bg-appel text-sur-appel" : "bg-white");
  // Le clignotement de l'application : 1,1 seconde, cinq fois.
  const c = oui && t < a + 5.5 ? (1 - Math.cos(((t - a) / 1.1) * 2 * Math.PI)) / 2 : 0;
  appel.style.backgroundColor = oui ? `color-mix(in srgb, #ff8a1f ${100 - 18 * c}%, #0f211a)` : "";
  if (oui !== s.oui) { s.oui = oui; d.getElementById("avant").innerHTML = (oui ? [["A011", "Guichet 1"], ["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"]] : [["B006", "Guichet 3"], ["C007", "Guichet 3"], ["A010", "Guichet 2"], ["B005", "Guichet 1"]]).map(casePassee).join(""); }
  const z = 1 + P(t, a, a + 0.25) * 0.025 * (1 - P(t, a + 0.25, a + 0.7));
  S(s.q(".televiseur"), { s: z });
});

// ---------- 7. L'agent, puis la responsable ----------
const FILE = [["A013", "Déclaration de naissance", "État civil", 22], ["B007", "Légalisation de documents", "Légalisation", 19], ["A014", "Extrait d’acte de naissance", "État civil", 15], ["A015", "Extrait d’acte de naissance", "État civil", 11], ["B008", "Légalisation de documents", "Légalisation", 6]];
const HEURES = [[7, 14], [8, 27], [9, 38], [10, 31], [11, 19], [12, 8], [13, 11], [14, 17], [15, 9]];
const fenetre = (cl, contenu) => `<div class="fenetre ${cl}" style="left:267px;top:36px"><div class="haut"><i></i><i></i><i></i></div>${contenu}</div>`;
scene(48.8, 56.6, `<div class="plein" style="background:#dcebe4"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:22px"></div>
  ${fenetre("f-agent", ecran("agent", 1100, 680, 1.26, ecranAgent({ nom: "Monsieur Jean", guichet: "Guichet 2", services: "État civil, Légalisation", file: FILE, demarche: "Déclaration de naissance", service: "État civil" })))}
  ${fenetre("f-stats", ecran("stats", 1100, 680, 1.26, ecranStatistiques({ nom: "Madame Koné", direct: [["23", "personnes en attente"], ["35 min", "attente la plus longue"], ["3", "guichets ouverts"]], heures: HEURES })))}${doigt("d4")}`, (t, s) => {
  const d = dans("agent"), a = 3.3, fait = t >= a + 0.12;
  d.querySelectorAll(".repos").forEach((e) => { e.style.display = fait ? "none" : ""; });
  d.querySelector(".appel").style.display = fait ? "" : "none";
  d.getElementById("premier").style.display = fait ? "none" : "";
  d.getElementById("combien").textContent = fait ? "(4)" : "(5)";
  const sec = Math.max(0, Math.floor(t - a));
  d.getElementById("chrono").textContent = `0 min ${String(sec).padStart(2, "0")}`;
  d.getElementById("absent").textContent = `Absent (dans ${60 - sec} s)`;
  if (!fait) { const r = d.getElementById("suivant").getBoundingClientRect(); s.pos = [267 + (r.left + r.width / 2 + 150) * 1.26, 76 + (r.top + r.height / 2) * 1.26]; }
  if (s.pos) toucher(s, "d4", t, a, ...s.pos);
  const g = P(t, 4.35, 5.05, E.io);
  S(s.q(".f-agent"), { x: -g * 1750, op: 1 }); S(s.q(".f-stats"), { x: (1 - g) * 1750, op: 1 });
  const e = dans("stats");
  e.querySelectorAll(".barre").forEach((b, i) => { b.style.height = `${b.dataset.v * P(t, 5 + i * 0.05, 5.6 + i * 0.05)}%`; });
  document.querySelector("[data-ecran=stats]").contentWindow.scrollTo(0, P(t, 5.1, 5.8, E.io) * 236);
  e.getElementById("pic").style.opacity = P(t, 5.9, 6.2);
});

// ---------- 8. Chacun à sa façon ----------
const HABITS = [
  { ...TV, heure: "08:52", numero: "A018", guichet: "Guichet 1", avant: [["B009", "Guichet 3"], ["A017", "Guichet 2"], ["C010", "Guichet 3"], ["A016", "Guichet 1"]] },
  { couleur: LAGON, org: "Hôpital des Palmiers", site: "Consultations externes", heure: "09:05", numero: "C021", guichet: "Box 2", avant: [["B014", "Caisse"], ["A030", "Accueil"], ["C020", "Box 1"], ["D006", "Prélèvements"]], services: [["A", "Accueil", "5 à 10 min"], ["B", "Caisse", "Moins de 5 min"], ["C", "Médecine générale", "25 à 40 min"], ["D", "Laboratoire", "10 à 20 min"]], message: "En cas d’urgence, signalez-vous immédiatement au personnel." },
  { couleur: MARINE, org: "Centre des impôts du Plateau fleuri", site: "Accueil du public", heure: "10:32", numero: "B027", guichet: "Bureau 2", avant: [["A041", "Bureau 1"], ["C012", "Bureau 3"], ["B026", "Bureau 2"], ["A040", "Bureau 1"]], services: [["A", "Accueil et orientation", "5 à 10 min"], ["B", "Déclarations", "15 à 30 min"], ["C", "Paiements", "Moins de 5 min"]] },
];
const POS = [[60, 70], [990, 70], [525, 500]];
scene(56.6, 63.4, `<div class="plein" style="background:#f6dfb8"></div>${HABITS.map((h, i) => `<div class="televiseur habit" style="left:${POS[i][0]}px;top:${POS[i][1]}px;padding:12px">${ecran("h" + i, 1600, 900, [0.53, 0.53, 0.53][i], ecranTV(h))}</div>`).join("")}`, (t, s) => {
  const quand = [0.65, 1.55, 2.65];
  // Chaque lieu apparaît en grand quand on le nomme, puis les trois se rangent ensemble.
  s.qa(".habit").forEach((e, i) => {
    const k = P(t, quand[i], quand[i] + 0.4, E.out5), r = P(t, 3.75, 4.5, E.io), l = 872, h = 501;
    const cx = 960 - (POS[i][0] + l / 2), cy = 470 - (POS[i][1] + h / 2);
    const fx = [-390, 390, 0][i] + cx, fy = [-222, -222, 216][i] + cy;
    S(e, { x: mel(cx, fx, r), y: mel(cy, fy, r) + (1 - k) * 90, s: mel(1.62, 0.83, r), op: P(t, quand[i], quand[i] + 0.2, E.lin) });
    e.style.zIndex = i;
  });
});

// ---------- 9. Le café de Mémé ----------
const TASSE = `<g><path d="M172 262h48l-6 44h-36z" fill="#fff"/><path d="M218 270q20 2 16 16t-20 10" fill="none" stroke="#fff" stroke-width="7"/><path d="M174 264h44l-1 8h-42z" fill="#5b3420"/><path class="fumee" d="M186 250q-8-14 0-26t0-26M204 250q-8-14 0-26t0-26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
scene(63.4, 68.5, `<div class="plein zoom">${cour(false)}
  <div class="abs" style="left:1290px;top:760px;width:330px;height:26px;border-radius:10px;background:#8a5a34"></div><div class="abs" style="left:1330px;top:786px;width:22px;height:190px;background:#6d4425"></div><div class="abs" style="left:1560px;top:786px;width:22px;height:190px;background:#6d4425"></div>
  <div class="abs" style="left:1380px;top:560px;width:124px;height:204px;border-radius:20px;background:#0f211a;padding:8px;transform:rotate(-5deg)"><div style="height:100%;border-radius:13px;background:#00664a;padding:32px 8px"><div class="cranté" style="--r:4px;padding:18px 0;text-align:center;font-size:13px">Votre numéro<div class="titre" style="font-size:32px;color:#00664a">A012</div></div></div></div>
  <div class="abs meme-parle" style="left:900px;top:330px;width:350px">${assise({ ...MEME, humeur: "content", droite: [[232, 316], [206, 296]], objet: TASSE })}</div></div>`, (t, s) => {
  S(s.q(".zoom"), { s: 1.32 + t * 0.012, x: -190, y: -100 });
  parler(s, t, 0.7, 3.7);
  s.q(".fumee").setAttribute("transform", `translate(${Math.sin(t * 2) * 3} ${-((t * 12) % 14)})`);
  s.q(".fumee").setAttribute("opacity", 0.85 - ((t * 12) % 14) / 22);
  S(s.q(".meme-parle"), { r: Math.sin(t * 2.4) * 1.1 });
});

// ---------- 10. La fin ----------
const PIC = { tel: '<path d="M22 16.920v3a2 2 0 0 1-2.180 2 19.790 19.790 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6 19.790 19.790 0 0 1-3.070-8.670A2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720c.127.960.361 1.903.700 2.810a2 2 0 0 1-.450 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.450c.907.339 1.850.573 2.810.700A2 2 0 0 1 22 16.920z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' };
scene(68.5, 82, `<div class="plein" style="background:#00664a"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:66px"></div><div class="abs pagne" style="left:0;top:1014px;width:1920px;height:66px"></div>
  <div class="abs" style="left:150px;top:0;width:980px;height:1080px;display:flex;flex-direction:column;justify-content:center;color:#fff">
    <div class="e" style="display:flex;align-items:center;gap:30px"><div style="width:150px">${logo(true, "")}</div><div class="titre" style="font-size:140px">MonTour</div></div>
    <div class="e titre" style="font-size:84px;margin-top:44px">Votre tour arrive.</div><div class="e titre" style="font-size:60px;margin-top:14px;font-weight:400">Pas besoin de faire la queue.</div>
    <div class="e" style="display:flex;align-items:center;gap:22px;margin-top:64px;font-size:46px;font-weight:700"><svg width="54" height="54" viewBox="0 0 24 24">${PIC.tel}</svg>+225 07 88 20 78 18</div><div class="e" style="font-size:34px;margin-top:4px;padding-left:76px">Téléphone et WhatsApp</div></div>
  <div class="abs code" style="left:1210px;top:180px;width:540px;border-radius:30px;background:#fff;padding:50px 50px 34px;text-align:center"><div style="line-height:0">${QR.site}</div><div style="font-size:34px;font-weight:700;margin-top:28px">Essayez la démonstration</div><div style="font-size:29px;color:#00664a;font-weight:700;margin-top:6px">montour-ci.onrender.com</div></div>
  <div class="plein" id="noir2" style="background:#0f211a"></div>`, (t, s) => {
  const quand = [0.5, 2.5, 4.1, 5.6, 5.9];
  s.qa(".e").forEach((e, i) => { const k = P(t, quand[i], quand[i] + 0.7, E.out5); S(e, { y: (1 - k) * 50, op: k }); });
  const k = P(t, 0.8, 1.6, E.out5); S(s.q(".code"), { y: (1 - k) * 120, op: k });
  s.q("#noir2").style.opacity = P(t, 13, 13.45, E.lin);
});
