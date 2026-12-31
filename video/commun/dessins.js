// Les personnages et les lieux, dessinés à plat, sans image extérieure.
const MOTIFS = `<svg width="0" height="0" style="position:absolute"><defs>
  <pattern id="p-orange" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#ff8a1f"/><path d="M22 4 40 22 22 40 4 22z" fill="none" stroke="#fff3e0" stroke-width="4"/><path d="M22 15l7 7-7 7-7-7z" fill="#00664a"/></pattern>
  <pattern id="p-vert" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#00664a"/><circle cx="20" cy="20" r="9" fill="none" stroke="#ffd9a8" stroke-width="4"/><circle cx="20" cy="20" r="2.500" fill="#ff8a1f"/><circle cx="0" cy="0" r="4" fill="#ffd9a8"/><circle cx="40" cy="0" r="4" fill="#ffd9a8"/><circle cx="0" cy="40" r="4" fill="#ffd9a8"/><circle cx="40" cy="40" r="4" fill="#ffd9a8"/></pattern>
  <pattern id="p-marine" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#1f3f77"/><path d="M0 9h36M0 27h36" stroke="#f5c26b" stroke-width="3" stroke-dasharray="9 9"/></pattern>
  <pattern id="p-prune" width="38" height="38" patternUnits="userSpaceOnUse"><rect width="38" height="38" fill="#7c2d43"/><path d="M0 19 9.500 9 19 19l9.500-10L38 19" fill="none" stroke="#ffd9a8" stroke-width="4"/></pattern>
</defs></svg>`;

const BOUCHES = { content: "M130 137q20 20 40 0", neutre: "M136 142h28", las: "M136 146q14-9 28 0", parle: "M136 136h28q-2 18-14 18t-14-18z" };
/** Tête centrée en 150,110. `humeur` : content, neutre, las. */
function tete({ peau, ombre, coiffe, tissu, age, humeur, boucles }) {
  const cheveux = age ? "#e9e6e1" : "#1d1512";
  const yeux = humeur === "content" ? `<path d="M121 112q9-10 18 0M161 112q9-10 18 0" fill="none" stroke="#1d1512" stroke-width="4.500" stroke-linecap="round"/>`
    : `<circle cx="131" cy="111" r="5" fill="#1d1512"/><circle cx="169" cy="111" r="5" fill="#1d1512"/>${humeur === "las" ? `<path d="M121 106h20M159 106h20" stroke="${ombre}" stroke-width="5" stroke-linecap="round"/>` : ""}`;
  const dessus = {
    foulard: `<path d="M99 102C88 40 122 16 152 18c36 2 58 32 49 84-14-24-30-31-51-31s-38 8-51 31z" fill="${tissu}"/><path d="M186 40c14-28 46-30 44-10-1 12-18 20-36 20 20 2 32 14 25 24-9 12-34-6-37-26z" fill="${tissu}"/><path d="M186 40c3 4 6 7 8 10" stroke="#0f211a" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    court: `<path d="M103 104C94 34 206 34 197 104c-6-22-16-33-47-33s-41 11-47 33z" fill="${cheveux}"/>`,
    tresses: `<path d="M101 108C88 30 212 30 199 108c-6-24-18-36-49-36s-43 12-49 36z" fill="${cheveux}"/><circle cx="150" cy="38" r="25" fill="${cheveux}"/>`,
    afro: `<path d="M101 106C98 58 202 58 199 106c-8-20-24-26-49-26s-41 6-49 26z" fill="${cheveux}"/>`,
    chapeau: `<path d="M106 82c0-56 88-56 88 0z" fill="${tissu}"/><path d="M104 82h92" stroke="#0f211a" stroke-opacity=".25" stroke-width="6"/>`,
  }[coiffe];
  return `<g class="tete">${coiffe === "afro" ? `<circle cx="150" cy="84" r="72" fill="${cheveux}"/>` : ""}<rect x="134" y="150" width="32" height="44" rx="12" fill="${ombre}"/>
    <circle cx="103" cy="115" r="10" fill="${peau}"/><circle cx="197" cy="115" r="10" fill="${peau}"/>
    <path d="M102 104c0-44 96-44 96 0 0 42-20 62-48 62s-48-20-48-62z" fill="${peau}"/>
    ${age && coiffe === "foulard" ? `<path d="M104 104c2-12 6-20 12-26l-2 24zM196 104c-2-12-6-20-12-26l2 24z" fill="${cheveux}"/>` : ""}
    ${dessus}${yeux}
    ${age ? `<path d="M112 121l-5 3M112 127l-4 5M188 121l5 3M188 127l4 5M124 131q-5 7-2 14M176 131q5 7 2 14" stroke="${ombre}" stroke-width="3" fill="none" stroke-linecap="round"/>` : ""}
    <path d="M150 114q6 12-4 13" fill="none" stroke="${ombre}" stroke-width="4" stroke-linecap="round"/>
    <path class="bouche" d="${BOUCHES[humeur]}" fill="none" stroke="#3a1712" stroke-width="4.500" stroke-linecap="round"/><path class="parle" d="${BOUCHES.parle}" fill="none"/>
    ${boucles ? `<circle cx="103" cy="131" r="6" fill="#f5c26b"/><circle cx="197" cy="131" r="6" fill="#f5c26b"/>` : ""}</g>`;
}
/** Un bras : épaule, coude, main. */
const bras = ([ex, ey], [cx, cy], [mx, my], manche, peau) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${ex} ${ey}L${cx} ${cy}L${mx} ${my}" stroke="${peau}" stroke-width="25"/><path d="M${ex} ${ey}L${mel(ex, cx, 0.8)} ${mel(ey, cy, 0.8)}" stroke="${manche}" stroke-width="38"/></g><circle cx="${mx}" cy="${my}" r="16" fill="${peau}"/>`;

/** Un personnage debout, 300 × 620. */
function debout(o) {
  const { robe = false, haut, bas = "#26352e", gauche = [[86, 300], [90, 382]], droite = [[214, 300], [210, 382]], objet = "" } = o;
  const corps = robe
    ? `<ellipse cx="122" cy="594" rx="24" ry="10" fill="${o.ombre}"/><ellipse cx="180" cy="594" rx="24" ry="10" fill="${o.ombre}"/><path d="M104 200q46-30 92 0l40 378q-86 26-172 0z" fill="${haut}"/>`
    : `<path d="M102 370h44l-2 214h-36zM154 370h44l-6 214h-36z" fill="${bas}"/><path d="M96 592q0-16 24-16h24v16zM204 592q0-16-24-16h-24v16z" fill="#1d1512"/><path d="M98 202q52-30 104 0l8 188q-60 14-120 0z" fill="${haut}"/>`;
  return `<svg viewBox="0 0 300 620" class="perso" overflow="visible">${bras([110, 218], ...gauche, haut, o.peau)}${corps}${tete(o)}${bras([190, 218], ...droite, haut, o.peau)}${objet}</svg>`;
}
/** Un personnage assis de face, 300 × 560. */
function assise(o) {
  const { haut, gauche = [[84, 300], [112, 350]], droite = [[216, 300], [188, 350]], objet = "" } = o;
  return `<svg viewBox="0 0 300 560" class="perso" overflow="visible"><rect x="54" y="196" width="192" height="230" rx="22" fill="#8a5a34"/><path d="M72 214v196M112 214v196M188 214v196M228 214v196" stroke="#6d4425" stroke-width="7"/><path d="M62 420v126M238 420v126" stroke="#6d4425" stroke-width="16" stroke-linecap="round"/>
    <ellipse cx="118" cy="540" rx="24" ry="10" fill="${o.ombre}"/><ellipse cx="182" cy="540" rx="24" ry="10" fill="${o.ombre}"/>
    ${o.bas ? `<path d="M88 324h124q34 16 30 74l-10 134h-48l-8-104h-52l-8 104H68L58 398q-4-58 30-74z" fill="${o.bas}"/><path d="M104 200q46-30 92 0l14 146q-60 20-120 0z" fill="${haut}"/>` : `<path d="M104 200q46-30 92 0l12 132q38 14 34 66l-12 128q-80 22-160 0L58 398q-4-52 34-66z" fill="${haut}"/>`}<path d="M92 338q58 26 116 0" fill="none" stroke="#0f211a" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>
    ${tete(o)}${bras([110, 218], ...gauche, haut, o.peau)}${bras([190, 218], ...droite, haut, o.peau)}${objet}</svg>`;
}
const MEME = { peau: "#7a4a2e", ombre: "#5b3420", coiffe: "foulard", tissu: "url(#p-orange)", age: true, boucles: true, robe: true, haut: "url(#p-vert)", humeur: "neutre" };
const SAC = `<path d="M190 392q20-34 40 0" fill="none" stroke="#5b3420" stroke-width="6"/><path d="M178 390h64l8 62h-80z" fill="#8a5a34"/>`;
const FOULE = [
  { peau: "#5a3422", ombre: "#42241a", coiffe: "court", haut: "#d9e4de", bas: "#1f3f77", humeur: "las" },
  { peau: "#8a5637", ombre: "#6b3f27", coiffe: "tresses", haut: "url(#p-prune)", robe: true, humeur: "las", boucles: true },
  { peau: "#6b3f27", ombre: "#4d2b1a", coiffe: "chapeau", tissu: "#f5c26b", haut: "url(#p-marine)", bas: "#3b2b22", humeur: "las", age: true },
  { peau: "#7a4a2e", ombre: "#5b3420", coiffe: "court", haut: "#ffb765", bas: "#26352e", humeur: "las", droite: [[232, 270], [186, 176]] },
  { peau: "#5a3422", ombre: "#42241a", coiffe: "foulard", tissu: "url(#p-marine)", haut: "url(#p-marine)", robe: true, humeur: "las" },
  { peau: "#8a5637", ombre: "#6b3f27", coiffe: "court", haut: "#a4231a", bas: "#26352e", humeur: "las" },
];

const palmier = (x, y, h, feuille, tronc) => `<g transform="translate(${x} ${y})"><path d="M-9 0Q6 ${-h / 2} 0 ${-h}h12Q20 ${-h / 2} 13 0z" fill="${tronc}"/>${[-165, -140, -105, -75, -40, -15].map((a) => `<path transform="translate(6 ${-h}) rotate(${a})" d="M0 0Q70-38 150 14 74 2 0 0z" fill="${feuille}"/>`).join("")}</g>`;

/** La cour de Mémé, de nuit ou de jour. 1920 × 1080. */
function cour(nuit) {
  const c = nuit ? { ciel: "#14284a", ciel2: "#2d4a74", sol: "#24344a", mur: "#4a5a78", ombre: "#3b4a66", toit: "#2a3850", porte: "#1a2438", feuille: "#16283a", tronc: "#101c2c" }
    : { ciel: "#cfeaf0", ciel2: "#f8f1df", sol: "#e2b27c", mur: "#f6dfb8", ombre: "#e8c994", toit: "#b5532f", porte: "#00664a", feuille: "#1f7a52", tronc: "#7b5233" };
  const etoiles = nuit ? Array.from({ length: 46 }, (_, i) => `<circle class="etoile" cx="${(i * 421) % 1920}" cy="${(i * 173) % 470 + 20}" r="${1.6 + (i % 3)}" fill="#fff6dc"/>`).join("") : "";
  return `<svg class="plein" viewBox="0 0 1920 1080"><defs><linearGradient id="c${+nuit}" x2="0" y2="1"><stop stop-color="${c.ciel}"/><stop offset="1" stop-color="${c.ciel2}"/></linearGradient></defs>
    <rect width="1920" height="1080" fill="url(#c${+nuit})"/>${etoiles}
    ${nuit ? `<path d="M1660 120a74 74 0 1 0 60 118 62 62 0 0 1-60-118z" fill="#fff0c4"/>` : `<circle cx="1660" cy="190" r="74" fill="#ffc760"/>`}
    ${palmier(1180, 800, 430, c.feuille, c.tronc)}${palmier(1500, 810, 330, c.feuille, c.tronc)}
    <rect y="790" width="1920" height="290" fill="${c.sol}"/>
    <path d="M130 400h760v400H130z" fill="${c.mur}"/><path d="M130 400h760v46H130z" fill="${c.ombre}"/><path d="M70 410 190 270h640l120 140z" fill="${c.toit}"/>
    <rect x="220" y="520" width="170" height="280" rx="6" fill="${c.porte}"/><circle cx="366" cy="664" r="8" fill="#f5c26b"/>
    <rect x="600" y="520" width="190" height="150" rx="6" fill="${nuit ? "#1a2438" : "#7fc0cf"}"/><rect class="fenetre-allumee" x="600" y="520" width="190" height="150" rx="6" fill="#ffc760" opacity="0"/>
    <path d="M695 520v150M600 595h190" stroke="${c.ombre}" stroke-width="10"/><path d="M588 676h214" stroke="${c.ombre}" stroke-width="16"/>
    <rect y="856" width="1920" height="224" fill="#0f211a" opacity=".05"/></svg>`;
}
/** La mairie, 1920 × 1080. Le ciel est posé derrière, à part. */
const mairie = (nom = "Mairie des Lagunes", c = "#00664a", c2 = "#004d38") => `<svg class="plein" viewBox="0 0 1920 1080">
  ${palmier(1790, 800, 420, "#1f7a52", "#7b5233")}${palmier(90, 800, 340, "#1f7a52", "#7b5233")}
  <rect y="792" width="1920" height="288" fill="#e2b27c"/><rect y="792" width="1920" height="16" fill="#cf9b63"/>
  <path d="M1130 380h560v420h-560z" fill="#fbf0da"/><path d="M1096 380h628v-44h-628z" fill="${c}"/><path d="M1190 336 1410 206l220 130z" fill="#fbf0da"/><path d="M1168 344 1410 200l242 144h-44L1410 226 1212 344z" fill="${c}"/>
  <rect x="1180" y="408" width="460" height="76" rx="6" fill="#0f211a"/><text x="1410" y="461" text-anchor="middle" fill="#fff" font-family="Sansation" font-weight="700" font-size="42">${nom}</text>
  <rect x="1340" y="560" width="140" height="240" fill="${c}"/><path d="M1410 560v240" stroke="${c2}" stroke-width="6"/>
  <g fill="#8fc7d2"><rect x="1196" y="560" width="92" height="120" rx="4"/><rect x="1532" y="560" width="92" height="120" rx="4"/></g>
  <g fill="#ead9b8"><rect x="1140" y="500" width="30" height="300"/><rect x="1304" y="500" width="26" height="300"/><rect x="1490" y="500" width="26" height="300"/><rect x="1650" y="500" width="30" height="300"/></g>
  <path d="M1408 200v-120" stroke="#5b6b64" stroke-width="7"/><path d="M1411 82h32v62h-32z" fill="#ff8a1f"/><path d="M1443 82h32v62h-32z" fill="#fff"/><path d="M1475 82h32v62h-32z" fill="#009a5b"/>
  <rect x="1110" y="796" width="600" height="18" fill="#cdbb95"/></svg>`;
const AWA = { peau: "#8a5637", ombre: "#6b3f27", coiffe: "tresses", haut: "#ffb02e", humeur: "content", boucles: true, gauche: [[84, 300], [128, 346]], droite: [[216, 300], [172, 346]], objet: '<g transform="rotate(-6 150 318)"><rect x="126" y="278" width="50" height="86" rx="9" fill="#0f211a"/><circle cx="151" cy="292" r="4" fill="#4b5b54"/></g>' };
const MOUSSA = { peau: "#5a3422", ombre: "#42241a", coiffe: "chapeau", tissu: "#ff8a1f", haut: "#f5c26b", bas: "#1f3f77", humeur: "content" };
/** Un ticket en papier tenu à la main, avec son numéro. */
const PAPIER = (n, x, y, r = -6) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-36-48h72v92h-72z" fill="#fff"/><path d="M-36-48h72v92h-72z" fill="none" stroke="#0f211a" stroke-opacity=".18" stroke-width="3"/><text y="0" text-anchor="middle" font-family="Sansation" font-weight="700" font-size="25" fill="#0f211a">${n}</text><path d="M-22 14h44M-22 26h44" stroke="#91a39b" stroke-width="4"/></g>`;
/** La boutique de Moussa, 1920 × 1080. */
const boutique = () => {
  const rayon = (y, k) => `<path d="M850 ${y}h720v12H850z" fill="#7b5233"/>` + Array.from({ length: 13 }, (_, i) => { const x = 866 + i * 54, c = ["#ff8a1f", "#00664a", "#a4231a", "#1f3f77", "#f5c26b", "#fff"][(i * 5 + k) % 6]; return (i + k) % 3 ? `<rect x="${x}" y="${y - 62}" width="38" height="62" rx="5" fill="${c}"/><rect x="${x}" y="${y - 44}" width="38" height="18" fill="#fff" opacity=".55"/>` : `<path d="M${x + 4} ${y}v-44q0-8 9-12v-14h12v14q9 4 9 12v44z" fill="${c}"/>`; }).join("");
  return `<svg class="plein" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#cfeaf0"/><circle cx="250" cy="170" r="74" fill="#ffc760"/>${palmier(150, 800, 380, "#1f7a52", "#7b5233")}${palmier(1790, 810, 430, "#1f7a52", "#7b5233")}
    <rect y="790" width="1920" height="290" fill="#e2b27c"/><path d="M810 250h800v550H810z" fill="#b5532f"/><path d="M850 360h720v290H850z" fill="#3b2b22"/>${rayon(480, 0)}${rayon(590, 1)}
    <path d="M826 650h768v34H826z" fill="#8a5a34"/><path d="M850 684h720v116H850z" fill="#f5c26b"/><path d="M850 684h720v116H850z" fill="url(#p-orange)" opacity=".9"/>
    <path d="M780 330h860l44 74H736z" fill="#fff"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${780 + i * 123} 330h61l${mel(-38, 38, i / 6) * 0.2 + (i - 3) * 6} 74h-67z" fill="#00664a"/>`).join("")}
    <rect x="960" y="196" width="500" height="104" rx="10" fill="#0f211a"/><text x="1210" y="268" text-anchor="middle" fill="#fff" font-family="Sansation" font-weight="700" font-size="58">Chez Moussa</text></svg>`;
};
const AGENT = { peau: "#7a4a2e", ombre: "#5b3420", coiffe: "court", haut: "#fff", bas: "#26352e", humeur: "content" };
const VESTE = '<path d="M138 190 150 236l12-46z" fill="#fff"/><path d="M138 190 150 240M162 190 150 240V360" fill="none" stroke="#0f211a" stroke-opacity=".35" stroke-width="4"/>';
/** Madame Koné, responsable de la mairie principale. */
const KONE = { peau: "#6b3f27", ombre: "#4d2b1a", coiffe: "tresses", haut: "#a4231a", bas: "#26352e", humeur: "content", boucles: true, objet: VESTE };
const LUNETTES = '<g fill="#fff" fill-opacity=".25" stroke="#0f211a" stroke-width="5"><circle cx="130" cy="110" r="17"/><circle cx="170" cy="110" r="17"/><path d="M147 108h6M113 107l-10-3M187 107l10-3" fill="none"/></g>';
/** Madame Aya, administratrice de toute la mairie. */
const AYA = { peau: "#8a5637", ombre: "#6b3f27", coiffe: "afro", haut: "url(#p-orange)", robe: true, humeur: "content", boucles: true, objet: LUNETTES };
/** Un ordinateur portable vu de dos ; `ouvert` va de 0 à 1. */
const PORTABLE = (style) => `<svg class="abs portable" viewBox="0 0 320 220" style="${style}" overflow="visible"><g class="couvercle" style="transform-origin:160px 200px"><rect x="20" y="10" width="280" height="190" rx="14" fill="#26352e"/><g transform="translate(132 76) scale(1.75)"><path d="M4 5h24a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8V7a2 2 0 0 1 2-2z" fill="#fff" opacity=".9"/></g></g><rect y="198" width="320" height="16" rx="8" fill="#91a39b"/></svg>`;
/** Une façade, 380 × 560 : clinique, mairie, banque ou université. */
const facade = (genre, nom) => {
  const [c, mot] = { clinique: ["#0b5c7a", "Clinique"], mairie: ["#00664a", "Mairie"], banque: ["#1f3f77", "Banque"], universite: ["#7c2d43", "Université"], hopital: ["#0b5c7a", "Hôpital"] }[genre];
  const haut = { clinique: `<path d="M30 170h320v-34H30z" fill="${c}"/><circle cx="190" cy="84" r="50" fill="#fff"/><path d="M178 54h24v18h18v24h-18v18h-24V96h-18V72h18z" fill="#a4231a"/>`, mairie: `<path d="M20 170 190 50l170 120z" fill="${c}"/><path d="M190 50V4" stroke="#5b6b64" stroke-width="6"/><path d="M193 4h18v34h-18z" fill="#ff8a1f"/><path d="M211 4h18v34h-18z" fill="#fff"/><path d="M229 4h18v34h-18z" fill="#009a5b"/>`, banque: `<path d="M20 170v-40h340v40z" fill="${c}"/><circle cx="190" cy="82" r="44" fill="#ffc760"/><text x="190" y="98" text-anchor="middle" font-family="Sansation" font-weight="700" font-size="42" fill="#1f3f77">F</text>`, universite: `<path d="M20 170h340v-36H20z" fill="${c}"/><path d="M190 26 296 70 190 114 84 70z" fill="#0f211a"/><path d="M134 92v28q56 26 112 0V92l-56 22z" fill="#26352e"/><path d="M288 72v42" stroke="#ff8a1f" stroke-width="6"/>` };
  haut.hopital = haut.clinique;
  return `<svg viewBox="0 0 380 560" class="facade" overflow="visible">${haut[genre]}<path d="M40 170h300v390H40z" fill="#fbf0da"/><rect x="62" y="194" width="256" height="64" rx="8" fill="#0f211a"/><text x="190" y="239" text-anchor="middle" fill="#fff" font-family="Sansation" font-weight="700" font-size="${Math.min(40, Math.round(440 / (nom ?? mot).length))}">${nom ?? mot}</text>
    <g class="vitres" fill="#8fa8ad">${[[72, 290], [158, 290], [244, 290], [72, 400], [244, 400]].map(([x, y]) => `<rect x="${x}" y="${y}" width="64" height="80" rx="5"/>`).join("")}</g><rect x="150" y="410" width="80" height="150" rx="4" fill="${c}"/><circle cx="214" cy="488" r="6" fill="#f5c26b"/><path d="M20 560h340" stroke="#cdbb95" stroke-width="14"/></svg>`;
};
