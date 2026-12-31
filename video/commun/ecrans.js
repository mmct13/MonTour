// Les écrans de l'application, avec ses propres classes et ses propres textes (sources : src/vues et src/composants).
const habiller = (couleur, corps, classe = "") => `<div class="${classe}" data-motif="tisse" style="--marque:${couleur};--sur-marque:#fff;--marque-texte:${couleur};--appel:#ff8a1f;--sur-appel:#0f211a">${corps}</div>`;
const VERT = "#00664a", LAGON = "#0b5c7a", MARINE = "#1f3f77";

const logo = (clair = false, taille = "size-9") => `<svg viewBox="0 0 32 32" class="${taille}"><path d="M4 5h24a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8V7a2 2 0 0 1 2-2z" fill="${clair ? "#fff" : "#00664a"}"/><path d="M10 16l6-6 6 6-6 6z" fill="none" stroke="${clair ? "#00664a" : "#fff"}" stroke-width="2.2"/><path d="M13.500 16l2.500-2.500 2.500 2.500-2.500 2.500z" fill="#ff8a1f"/></svg>`;

/** src/composants/base.tsx, en-tête et pied des pages publiques. `haut` laisse la place à la barre du téléphone. */
const enTete = (titre, sous, retour, plus = "", haut = 40) => `<header><div class="bg-marque text-sur-marque" style="padding-top:${haut}px"><div class="mx-auto max-w-3xl px-5 pt-4 pb-7"><div class="flex flex-wrap items-center justify-between gap-x-6"><span class="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← ${retour}</span></div><div class="mt-3 flex items-center gap-4"><div class="min-w-0"><h1 class="text-3xl sm:text-4xl">${titre}</h1><p class="mt-1 text-xl">${sous}</p></div></div>${plus}</div></div><div class="pagne"></div></header>`;
const PIED = `<footer class="mx-auto max-w-3xl px-5 py-10 text-gris" id="pied">MonTour, les files d’attente sans la file. <span id="prive">Aucun nom ni numéro de téléphone n’est demandé.</span></footer>`;

/** src/vues/accueil.tsx */
const ecranAccueil = (attentes = DEMARCHES, fin = "16 h") => habiller(VERT, `${enTete("Mairie des Lagunes", "Mairie principale", "Autres sites", '<p class="mt-4 text-lg"><strong id="ouvert">Ouvert jusqu’à ' + fin + '</strong> · Quartier Administratif</p>')}
  <main class="mx-auto max-w-3xl px-5 py-8"><h2 class="text-3xl" id="question">Que venez-vous faire ?</h2>
    <ul class="carte mt-5 divide-y divide-trait">${attentes.map(([n, d, a], i) => `<li><a id="d${i}" class="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-5 hover:bg-fond"><span class="min-w-0 flex-1 basis-56"><span class="block text-xl font-bold">${n}</span><span class="block text-gris">${d}</span></span><span class="font-titre text-xl font-bold text-marque-texte">${a}</span></a></li>`).join("")}</ul>
    <p class="mt-4 text-gris">Le temps indiqué est l’attente estimée avant d’être reçu.</p><a class="btn btn-clair btn-grand mt-6">J’ai déjà un rendez-vous</a></main>${PIED}`);

/** src/vues/demarche.tsx et src/vues/creneaux.tsx */
const quand = (rdv) => `<nav class="mb-8 grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1.5 ring-1 ring-trait">${[["Venir maintenant", !rdv], ["Prendre rendez-vous", rdv]].map(([n, ici], i) => `<span id="quand${i}" class="grid min-h-14 place-items-center rounded-lg px-3 py-2 text-center text-xl leading-tight font-bold ${ici ? "bg-marque text-sur-marque" : "hover:bg-fond"}">${n}</span>`).join("")}</nav>`;
const blocPieces = (pieces) => `<section class="mt-9"><h2 class="text-2xl" id="apporter">À apporter</h2><ul class="carte mt-4 divide-y divide-trait">${pieces.map((x) => `<li><label class="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:text-gris"><input type="checkbox" class="size-6 shrink-0 accent-(--marque)">${x}</label></li>`).join("")}</ul></section>`;
const blocPriorite = () => `<fieldset id="priorite"><legend class="font-titre text-2xl font-bold">Êtes-vous prioritaire ?</legend><p class="mt-1 text-gris" id="justificatif">Vous passerez plus tôt. L’agent pourra demander un justificatif.</p>
      <div class="carte mt-4 divide-y divide-trait">${PRIORITES.map((x, i) => `<label class="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:font-bold"><input type="radio" name="p" ${i ? "" : "checked"} class="size-6 shrink-0 accent-(--marque)">${x}</label>`).join("")}</div></fieldset>`;
const ecranDemarche = ({ nom, attente, enAttente, pieces }) => habiller(VERT, `${enTete(nom, "Mairie des Lagunes, Mairie principale", "Autres démarches")}
  <main class="mx-auto max-w-3xl px-5 py-8">${quand(false)}
    <p class="font-titre text-3xl font-bold" id="attente">${attente}</p><p class="text-gris">${enAttente} en attente</p>
    ${blocPieces(pieces)}
    <div class="mt-9">${blocPriorite()}
      <div class="mt-8"><button id="prendre" class="btn btn-grand">Prendre mon ticket</button></div></div></main>${PIED}`);

/** src/composants/avis.tsx */
const visage = (score) => { const c = score * 12 - 6; return `<svg viewBox="0 0 32 32" class="size-14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="16" cy="16" r="13.5"/><path d="M10 ${20.7 - c * 0.29}q6 ${c} 12 0"/><circle cx="11.5" cy="12.5" r="1" fill="currentColor"/><circle cx="20.5" cy="12.5" r="1" fill="currentColor"/></svg>`; };
const avisVisite = () => `<section class="carte mt-5 px-5 py-6 text-center"><h2 class="text-2xl">Comment s’est passée votre visite ?</h2><div class="mt-4 grid auto-cols-fr grid-flow-col gap-2.5">${["Satisfait", "Moyen", "Pas satisfait"].map((c, i) => `<button id="v${i}" class="btn flex-col px-1 py-4 text-base leading-tight btn-clair">${visage(1 - i / 2)}${c}</button>`).join("")}</div><p id="merciAvis" class="mt-4 text-gris">Votre réponse ne contient ni nom ni numéro de téléphone.</p></section>`;

/** src/vues/ticket.tsx. `etat` : attente, absent ou termine. `prevenir` : bouton ou actif. */
const ecranTicket = ({ numero, demarche, heure, avant, attente, phrase, couleur = VERT, org = "Mairie des Lagunes", site = "Mairie principale", etat = "attente", rdv, priorite, etapes, prevenir = "actif", pieces = ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"] }) => habiller(couleur, `
  <div class="bg-marque text-sur-marque"><p class="mx-auto max-w-lg px-5 pt-6 pb-24 text-center text-lg" style="padding-top:58px"><strong class="block text-2xl">${org}</strong>${site}</p></div>
  <main class="mx-auto -mt-18 max-w-lg px-4">
    <div class="ticket-papier px-6 py-10 text-center" id="billet">
      <p class="text-xl font-bold">${demarche}</p>
      <p class="numero mt-4 text-[clamp(4.5rem,25vw,9rem)] ${etat === "attente" ? "text-marque-texte" : "text-gris"}" id="numero">${numero}</p>
      ${rdv ? `<p class="mt-3 text-xl font-bold" id="mention">Rendez-vous de ${rdv}</p>` : ""}<p class="mt-3 text-gris">Pris à ${heure}${priorite ? `<span class="block">Prioritaire : ${priorite}</span>` : ""}</p>
      <div class="my-7 border-t-2 border-dashed border-trait"></div>
      <div><h1 class="text-3xl sm:text-4xl" id="avant">${avant}</h1><p class="mt-3 text-xl"><span class="text-2xl font-bold text-marque-texte" id="attente">${attente ?? ""}</span><span class="${attente === undefined ? "" : "mt-2 "}block" id="phrase">${phrase}</span></p></div>
      ${etapes ? `<ol class="mt-8 space-y-2 text-left">${etapes.map((n, i) => `<li class="etape flex items-center gap-4 rounded-lg px-4 py-2.5 text-xl"><span class="rond numero grid size-9 shrink-0 place-items-center rounded-full text-base">${i + 1}</span>${n}</li>`).join("")}</ol>` : ""}
    </div>
    ${etat === "attente" ? `<div class="mt-5" id="prevenir"><div class="avant" style="display:${prevenir === "bouton" ? "block" : "none"}"><button class="btn btn-grand" id="cloche">Me prévenir quand c’est mon tour</button><p class="mt-2 text-center text-gris">Même si votre téléphone est verrouillé.</p></div><p class="apres carte px-5 py-4 font-bold" style="display:${prevenir === "bouton" ? "none" : "block"}">✓ Vous serez prévenu, même téléphone verrouillé.</p></div>
    <section class="carte mt-5 px-6 py-5"><h2 class="text-xl">À avoir avec vous</h2><ul class="mt-2 list-disc space-y-1 pl-6">${pieces.map((x) => `<li>${x}</li>`).join("")}</ul></section><div class="mt-5 space-y-3"><button class="btn btn-clair w-full">Annuler mon ticket</button></div>` : ""}
    ${etat === "absent" ? '<div class="mt-5 space-y-3"><button class="btn btn-grand" id="revenir">Je suis là, reprendre ma place</button><a class="btn btn-clair w-full">Prendre un nouveau ticket</a></div>' : ""}
    ${etat === "termine" ? `${avisVisite()}<div class="mt-5 space-y-3"><a class="btn btn-clair w-full">Prendre un nouveau ticket</a></div>` : ""}
  </main>${PIED}`);
/** L'étape en cours d'un parcours : mêmes classes que l'application. */
function avancer(d, ici) {
  d.querySelectorAll(".etape").forEach((e, i) => {
    e.className = `etape flex items-center gap-4 rounded-lg px-4 py-2.5 text-xl ${i === ici ? "bg-fond font-bold" : "text-gris"}`;
    const r = e.querySelector(".rond"); r.className = `rond numero grid size-9 shrink-0 place-items-center rounded-full text-base ${i <= ici ? "bg-marque text-sur-marque" : "border-2 border-trait"}`; r.textContent = i < ici ? "✓" : i + 1;
  });
}
/** src/vues/ticket.tsx, au moment de l'appel. */
const ecranAppel = ({ numero, guichet }) => habiller(VERT, `<main id="appel" class="grid min-h-dvh place-items-center bg-appel px-5 py-10 text-center text-sur-appel"><div><h1 class="text-5xl sm:text-7xl">C’est votre tour</h1><p class="numero mt-8 text-[clamp(5rem,28vw,13rem)]">${numero}</p><p class="mt-8 text-2xl">Allez maintenant à</p><p class="mt-2 rounded-xl bg-encre px-8 py-5 font-titre text-4xl font-bold text-white sm:text-6xl">${guichet}</p></div></main>`);
/** Le clignotement de l'application : 1,1 seconde, cinq fois. */
const clignoter = (el, dt) => { const c = dt >= 0 && dt < 5.5 ? (1 - Math.cos((dt / 1.1) * 2 * Math.PI)) / 2 : 0; el.style.backgroundColor = `color-mix(in srgb, #ff8a1f ${100 - 18 * c}%, #0f211a)`; };

/** src/vues/ecran.tsx */
const ecranTV = ({ couleur = VERT, org, site, heure, numero, guichet, appele = true, avant, services, message = "Merci de préparer vos pièces avant votre tour." }) => habiller(couleur, `
  <header class="flex items-center justify-between bg-marque px-[2.5vw] py-[1.4vh] text-sur-marque">
    <p class="font-titre text-[clamp(1.4rem,2.6vw,3.5rem)] leading-tight font-bold">${org}<span class="block text-[0.6em] font-normal">${site}</span></p>
    <p class="numero text-[clamp(2rem,4vw,5rem)]"><span class="tabular-nums">${heure}</span></p>
  </header>
  <div class="pagne shrink-0"></div>
  <main class="grid min-h-0 flex-1 grid-cols-[1.75fr_1fr]">
    <section class="flex min-h-0 flex-col">
      <div id="appel" class="grid min-h-0 flex-1 place-content-center px-[2vw] text-center ${appele ? "bg-appel text-sur-appel" : "bg-white"}">
        <p id="numero" class="numero whitespace-nowrap" style="font-size:min(${84 / Math.max(4, numero.length)}vw,40vh)">${numero}</p>
        <p id="guichet" class="mt-[2vh] font-titre text-[min(6.5vw,12vh)] leading-none font-bold">${guichet}</p>
      </div>
      <ol id="avant" class="grid h-[17vh] shrink-0 gap-px border-t border-trait bg-trait" style="grid-template-columns:repeat(4,minmax(0,1fr))">${avant.map(casePassee).join("")}</ol>
    </section>
    <aside class="flex min-h-0 flex-col justify-between gap-[2vh] border-l border-trait px-[2vw] py-[3vh]">
      <div class="min-h-0 overflow-hidden"><h1 class="text-[min(2.4vw,4.2vh)]">Temps d’attente</h1>
        <ul class="mt-[1.5vh] divide-y divide-trait text-[min(1.55vw,2.8vh)]">${services.map(([l, n, a]) => `<li class="flex items-baseline justify-between gap-3 py-[1.2vh]"><span><strong>${l}</strong> ${n}</span><strong class="shrink-0 text-marque-texte">${a}</strong></li>`).join("")}</ul></div>
      <div class="flex items-center gap-[1.5vw]"><div class="shrink-0 rounded-lg bg-white p-3 [&_svg]:size-full size-[min(11vw,20vh)]">${QR.site}</div><p class="text-[min(1.7vw,3vh)] leading-snug font-bold">Prenez votre ticket avec votre téléphone</p></div>
    </aside>
  </main>
  <footer class="flex min-h-[7vh] shrink-0 items-center justify-between gap-6 bg-encre px-[2.5vw] py-[1.6vh] text-[min(1.7vw,3vh)] text-white"><p>${message}</p></footer>`, "flex h-dvh flex-col overflow-hidden bg-fond");
const casePassee = ([n, g]) => `<li class="grid place-content-center bg-white px-2 text-center"><span class="numero text-[min(4vw,7vh)]">${n}</span><span class="mt-1 truncate text-[min(1.6vw,2.8vh)]">${g}</span></li>`;

/** src/vues/borne.tsx et src/composants/borne.tsx */
const DEMARCHES = [
  ["Déclaration de naissance", "Déclarer un nouveau-né.", "10 à 20 min"], ["Extrait d’acte de naissance", "Obtenir une copie de l’extrait.", "10 à 20 min"],
  ["Légalisation de documents", "Certifier une copie ou une signature.", "5 à 10 min"], ["Dossier de mariage", "Retirer ou déposer un dossier.", "Moins de 5 min"],
];
const PRIORITES = ["Non", "Femme enceinte ou avec un nourrisson", "Personne en situation de handicap", "Personne âgée"];
const ecranBorne = ({ choix, numero, couleur = VERT, org = "Mairie des Lagunes", site = "Mairie principale", demarches = DEMARCHES, rdv = true }) => habiller(couleur, `
  <header class="flex shrink-0 items-center gap-5 bg-marque px-8 py-5 text-sur-marque"><p class="font-titre text-3xl font-bold sm:text-4xl">${org}<span class="block text-xl font-normal">${site}</span></p></header>
  <div class="pagne shrink-0"></div>
  <div class="etape flex min-h-0 flex-1 flex-col" id="demarches">
    <main class="min-h-0 flex-1 overflow-y-auto px-6 py-7 sm:px-10"><h1 class="text-4xl sm:text-5xl">Que venez-vous faire ?</h1>
      <div class="mt-7 grid gap-5 lg:grid-cols-2">${demarches.map(([n, d, a, ic], i) => `<button data-n="${i}" ${n === choix ? 'id="choix"' : ""} class="flex min-h-36 cursor-pointer items-center gap-6 rounded-xl border-2 border-marque bg-white px-7 py-6 text-left">${ic ? `<span class="icone size-16 shrink-0">${IC[ic]}</span>` : ""}<span class="min-w-0"><span class="block font-titre text-3xl font-bold">${n}</span><span class="mt-1 block text-xl">${d}</span><span class="mt-2 block text-xl font-bold">${a}</span></span></button>`).join("")}</div></main>
    <footer class="shrink-0 space-y-4 border-t border-trait bg-white px-6 py-4 sm:px-10"><div class="flex gap-4">${rdv ? '<button class="btn btn-clair btn-grand min-h-20 text-2xl">J’ai un rendez-vous</button>' : ""}<button id="ecouter" class="btn btn-clair btn-grand">Écouter</button></div></footer>
  </div>
  <div class="etape flex min-h-0 flex-1 flex-col" id="priorites">
    <main class="min-h-0 flex-1 overflow-y-auto px-6 py-7 sm:px-10"><h1 class="text-4xl sm:text-5xl">Êtes-vous prioritaire ?</h1><p class="mt-2 text-2xl">${choix}</p>
      <div class="mt-7 grid gap-5">${PRIORITES.map((p, i) => `<button ${i ? "" : 'id="non"'} class="min-h-24 cursor-pointer rounded-xl border-2 border-marque bg-white px-7 py-5 text-left font-titre text-3xl font-bold">${p}</button>`).join("")}</div></main>
    <footer class="shrink-0 space-y-4 border-t border-trait bg-white px-6 py-4 sm:px-10"><div class="flex gap-4"><button id="ecouter2" class="btn btn-clair btn-grand">Écouter</button><button class="btn btn-clair btn-grand">Retour</button></div></footer>
  </div>
  <main class="etape grid min-h-0 flex-1 place-content-center px-8 text-center" id="instant"><h1 class="text-5xl">Un instant…</h1></main>
  <main class="etape grid min-h-0 flex-1 place-content-center px-8 text-center" id="ticket"><h1 class="text-5xl">Votre numéro</h1>
    <p class="numero whitespace-nowrap text-marque-texte" style="font-size:min(34vw,38vh)">${numero}</p><p class="mt-8 text-3xl font-bold">Prenez votre ticket imprimé</p><button class="btn btn-clair btn-grand mt-8">J’ai mon ticket</button></main>`,
  "flex h-dvh flex-col overflow-hidden bg-fond select-none");

/** src/vues/papier.tsx, imprimante de 80 mm */
const ecranPapier = ({ numero, demarche, avant, quand, org = "Mairie des Lagunes", site = "Mairie principale", pieces = [] }) => `<style>body{background:#fff}</style><article class="mx-auto bg-white py-[5mm] text-center leading-snug wrap-break-word text-black w-[80mm] px-[4mm] text-[4mm]">
  <p class="text-[1.25em] font-bold">${org}</p><p>${site}</p>
  <p class="mt-[3mm] border-t border-black pt-[3mm] font-bold">${demarche}</p>
  <p id="numero" class="numero my-[3mm] whitespace-nowrap" style="font-size:26mm">${numero}</p><p class="text-[1.15em] font-bold">${avant}</p>
  ${pieces.length ? `<div id="pieces" class="mt-[3mm] border-t border-black pt-[3mm] text-left"><p class="font-bold">À préparer</p><ul>${pieces.map((x) => `<li>- ${x}</li>`).join("")}</ul></div>` : ""}
  <div class="mt-[3mm] border-t border-black pt-[4mm]"><div class="mx-auto size-[32mm] [&_svg]:size-full">${QR.site}</div><p class="mt-[2mm] font-bold">Suivez votre tour sur votre téléphone</p></div>
  <p class="mt-[3mm] text-[0.85em]">${quand}</p></article>`;

/** src/composants/ticket-accueil.tsx, ouvert */
const ecranTicketAccueil = ({ couleur, demarche, numero, priorite = "Aucune" }) => habiller(couleur, `<div class="px-5 pb-5"><details open class="carte mt-5"><summary class="cursor-pointer px-5 py-4 font-bold hover:bg-fond">Donner un ticket à quelqu’un</summary><div class="space-y-4 border-t border-trait px-5 py-5">
  <label class="block font-bold">Démarche<select class="champ mt-1.5 font-normal"><option>${demarche}</option></select></label><label class="block font-bold">Priorité<select class="champ mt-1.5 font-normal"><option>${priorite}</option></select></label>
  <button id="creer" class="btn w-full">Créer et imprimer</button><div><p id="cree"><strong class="numero text-3xl">${numero}</strong> est dans la file. <span class="underline">Réimprimer</span></p></div></div></details></div>`);

/** src/composants/barre-equipe.tsx */
const barreEquipe = (nom, lieu = "") => `<header><div class="border-b border-trait bg-white"><div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
  <span class="inline-flex items-center gap-2.5 font-titre text-2xl font-extrabold tracking-tight">${logo()}MonTour</span>
  <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-base">${lieu && `<span class="text-gris">${lieu}</span>`}<span class="inline-flex min-h-11 items-center underline underline-offset-4">${nom}</span><button class="btn btn-clair min-h-11 py-1">Se déconnecter</button></div></div></div><div class="pagne"></div></header>`;

/** src/app/agent/page.tsx */
const ecranAgent = ({ nom, guichet, services, file, demarche, service }) => habiller(VERT, `${barreEquipe(nom, "Mairie des Lagunes, Mairie principale")}
  <main class="mx-auto max-w-6xl px-5 py-8"><div class="grid items-start gap-7 lg:grid-cols-[1.7fr_1fr]">
    <section><div class="flex flex-wrap items-center justify-between gap-3"><h1 class="text-3xl">${guichet}</h1><div class="repos flex flex-wrap gap-2"><button class="btn btn-clair min-h-11 py-1">Faire une pause</button><button class="btn btn-clair min-h-11 py-1">Changer de guichet</button></div></div>
      <div class="repos carte mt-5 px-6 py-8 sm:px-10"><p class="text-3xl font-bold">${file.length} personnes en attente</p><p class="mt-2 text-gris">Vos services : ${services}.</p><div class="mt-8"><button id="suivant" class="btn btn-grand min-h-24 text-2xl">Appeler le suivant</button></div></div>
      <div class="appel carte mt-5 px-6 py-8 sm:px-10 border-l-[14px] border-l-appel"><p class="text-xl font-bold">Appelé, en attente de la personne</p><p class="numero mt-4 text-8xl sm:text-9xl">${file[0][0]}</p><p class="mt-4 text-2xl font-bold">${demarche}</p>
        <p class="text-gris">${service} · depuis <span id="chrono" class="tabular-nums">0 min 00</span></p>
        <div class="mt-8 grid gap-3 sm:grid-cols-2"><button class="btn btn-grand sm:col-span-2">La personne est là</button><button class="btn btn-clair">Rappeler</button><button class="btn btn-clair" disabled id="absent">Absent (dans 60 s)</button></div></div>
    </section>
    <section><h2 class="text-2xl">Dans votre file <span class="text-gris" id="combien">(${file.length})</span></h2>
      <ol class="carte mt-5 divide-y divide-trait">${file.map(([n, d, s, m, plus], i) => `<li ${i ? "" : 'id="premier"'} class="flex items-center gap-4 px-5 py-3"><span class="numero w-20 shrink-0 text-2xl">${n}</span><span class="min-w-0 flex-1 text-base leading-snug"><span class="block truncate">${d}</span><span class="text-gris">${s}${plus ? `<strong class="text-encre">, ${plus}</strong>` : ""}</span></span><span class="shrink-0 text-base text-gris">${m} min</span></li>`).join("")}</ol>
    </section></div></main>`);

/** src/app/admin/[org]/[site]/page.tsx, onglet Statistiques */
const ONGLETS = ["Démarches", "Statistiques", "Services", "Guichets", "Équipe", "Bornes", "Site et horaires", "Réglages"];
const ecranStatistiques = ({ nom, direct, heures }) => {
  const haut = 40, pic = heures.reduce((m, x, i) => (x[1] > heures[m][1] ? i : m), 0), n = heures.length;
  const chiffre = ([v, t]) => `<div class="flex flex-col-reverse justify-end"><dt class="text-gris">${t}</dt><dd class="font-titre text-4xl font-bold">${v}</dd></div>`;
  return habiller(VERT, `${barreEquipe(nom)}<main class="mx-auto px-5 py-8 max-w-5xl"><p class="text-gris">Mairie des Lagunes</p><h1 class="text-4xl">Mairie principale</h1>
    <nav class="mt-7 flex gap-1 overflow-x-auto overflow-y-hidden border-b-2 border-trait">${ONGLETS.map((o) => `<span ${o === "Statistiques" ? 'aria-current="page"' : ""} class="inline-flex min-h-12 shrink-0 items-center border-b-4 border-transparent px-4 font-bold text-gris hover:text-encre aria-[current=page]:border-marque aria-[current=page]:text-encre">${o}</span>`).join("")}</nav>
    <div class="mt-7"><section class="carte px-6 py-5"><h2 class="text-2xl">En ce moment</h2><dl class="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-3">${direct.map(chiffre).join("")}</dl></section>
      <figure class="carte px-5 py-5 mt-5"><figcaption><h3 class="text-xl">Les heures de pointe</h3><p class="text-base text-gris">Tickets pris à chaque heure.</p></figcaption>
        <div class="mt-9 flex"><div class="relative h-52 w-9 shrink-0 text-sm text-gris tabular-nums">${[0, 10, 20, 30, 40].map((g) => `<span class="absolute right-2 translate-y-1/2" style="bottom:${(g / haut) * 100}%">${g}</span>`).join("")}</div>
          <div class="min-w-0 flex-1"><div class="relative h-52">${[0, 10, 20, 30, 40].map((g) => `<span class="absolute inset-x-0 h-px ${g ? "bg-trait" : "bg-gris"}" style="bottom:${(g / haut) * 100}%"></span>`).join("")}
            <div class="absolute inset-0 flex items-end">${heures.map(([, v]) => `<span class="flex h-full min-w-0 flex-1 items-end justify-center px-px"><span class="barre w-full max-w-6 rounded-t bg-marque" data-v="${(v / haut) * 100}"></span></span>`).join("")}</div>
            <span id="pic" class="absolute text-base font-bold whitespace-nowrap" style="left:${((pic + 0.5) / n) * 100}%;bottom:${(heures[pic][1] / haut) * 100}%;transform:translateX(-${((pic + 0.5) / n) * 100}%)">${heures[pic][1]} tickets</span></div>
            <div class="relative mt-1.5 h-6 text-sm text-gris">${heures.map(([h], i) => `<span class="absolute -translate-x-1/2 whitespace-nowrap" style="left:${((i + 0.5) / n) * 100}%">${h} h</span>`).join("")}</div></div></div></figure></div></main>`);
};

/** src/vues/creneaux.tsx et src/composants/choix-creneau.tsx. `jours` : [semaine, date] ; choix par `choisirCreneau`. */
const ecranCreneaux = ({ nom, jours, heures, pieces }) => habiller(VERT, `${enTete(nom, "Mairie des Lagunes, Mairie principale", "Autres démarches")}
  <main class="mx-auto max-w-3xl px-5 py-8">${quand(true)}<h2 class="text-2xl" id="jours">Choisissez un jour</h2>
    <ul class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">${jours.map(([j, d], i) => `<li><button data-j="${i}" class="btn btn-clair h-full min-h-16 w-full flex-col gap-0 px-2 leading-tight"><span class="block text-base font-normal first-letter:uppercase">${j}</span><span class="text-xl">${d}</span></button></li>`).join("")}</ul>
    <button class="mt-2 min-h-11 cursor-pointer font-bold underline underline-offset-4">Voir plus de jours</button>
    <fieldset class="mt-8" id="heures"><legend class="font-titre text-2xl font-bold">Choisissez une heure</legend><div class="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">${heures.map((h, i) => `<label data-h="${i}" class="btn btn-clair min-h-14 px-1 text-xl has-checked:border-marque has-checked:bg-marque has-checked:text-sur-marque"><input type="radio" name="heure" class="sr-only">${h}</label>`).join("")}</div></fieldset>
    ${blocPieces(pieces)}<div class="mt-9">${blocPriorite()}</div><div class="mt-8"><button id="confirmer" class="btn btn-grand">Confirmer ce rendez-vous</button></div></main>${PIED}`);
/** `heure` : -1 tant que rien n'est choisi. */
function choisirCreneau(d, jour, heure) {
  d.querySelectorAll("[data-j]").forEach((b, i) => b.classList.toggle("btn-clair", i !== jour));
  d.querySelectorAll("[data-h] input").forEach((x, i) => { x.checked = i === heure; });
}

/** src/vues/rendezvous.tsx. `etat` : avant, heure ou tard. */
const ecranRdv = ({ demarche, jour, heure, code, etat = "avant", pieces }) => habiller(VERT, `
  <div class="bg-marque text-sur-marque"><p class="mx-auto max-w-lg px-5 pt-6 pb-24 text-center text-lg" style="padding-top:58px"><strong class="block text-2xl">Mairie des Lagunes</strong>Mairie principale<span class="block">Quartier Administratif</span></p></div>
  <main class="mx-auto -mt-18 max-w-lg px-4">
    <div class="ticket-papier px-6 py-10 text-center" id="billet"><p class="text-xl font-bold">${demarche}</p><p class="mt-5 text-gris">Votre rendez-vous</p>
      <h1 class="text-3xl sm:text-4xl"><span class="inline-block first-letter:uppercase">${jour}</span><span class="numero mt-2 block text-6xl text-marque-texte">${heure}</span></h1>
      <div class="my-7 border-t-2 border-dashed border-trait"></div><p class="text-gris">Votre code</p><p class="numero mt-2 text-6xl whitespace-nowrap" id="code">${code}</p>
      <div class="mx-auto mt-6 size-40 [&_svg]:size-full">${QR.site}</div><p class="mt-4">Notez-le ou faites une capture d’écran pour ne pas le perdre.</p></div>
    ${etat === "avant" ? `<p class="carte mt-5 px-5 py-4 text-lg">Sur place, confirmez votre arrivée avec ce code. Vous recevrez votre ticket.</p>
    <div class="mt-5" id="prevenir"><div class="avant"><button class="btn btn-grand" id="cloche">Me rappeler ce rendez-vous</button><p class="mt-2 text-center text-gris">Votre téléphone vous préviendra avant l’heure.</p></div><p class="apres carte px-5 py-4 font-bold" style="display:none">✓ Votre téléphone vous rappellera ce rendez-vous.</p></div>`
    : `<div class="mt-5"><button class="btn btn-grand" id="arrive">Je suis arrivé</button>${etat === "tard" ? '<p class="mt-2 text-center">Votre heure est passée : vous recevrez un ticket normal.</p>' : ""}</div>`}
    <section class="carte mt-5 px-6 py-5"><h2 class="text-xl">À apporter</h2><ul class="mt-2 list-disc space-y-1 pl-6">${pieces.map((x) => `<li>${x}</li>`).join("")}</ul></section>
    <div class="mt-5 space-y-3">${etat === "avant" ? '<a class="btn btn-clair w-full">Ajouter à mon agenda</a><a class="btn btn-clair w-full" id="deplacer">Changer de jour ou d’heure</a><button class="btn btn-clair w-full" id="annuler">Annuler ce rendez-vous</button>' : '<p class="text-center text-gris">Ce rendez-vous ne peut plus être déplacé ni annulé.</p>'}</div>
  </main>${PIED}`);

/** src/composants/borne.tsx, SaisieCode. `taper` y écrit les chiffres. */
const ecranBorneCode = ({ couleur = VERT, org = "Mairie des Lagunes", site = "Mairie principale" } = {}) => {
  const touche = (c) => `<button data-c="${c}" class="numero min-h-20 cursor-pointer rounded-xl border-2 border-marque bg-white text-4xl">${c}</button>`;
  return habiller(couleur, `<header class="flex shrink-0 items-center gap-5 bg-marque px-8 py-5 text-sur-marque"><p class="font-titre text-3xl font-bold sm:text-4xl">${org}<span class="block text-xl font-normal">${site}</span></p></header><div class="pagne shrink-0"></div>
  <main class="min-h-0 flex-1 overflow-y-auto px-6 py-7"><div class="mx-auto max-w-xl text-center"><h1 class="text-4xl sm:text-5xl">Entrez votre code de rendez-vous</h1><p id="saisi" class="numero mt-7 text-7xl tracking-normal"></p>
    <div class="mt-8 grid grid-cols-3 gap-3">${[..."123456789"].map(touche).join("")}<button class="btn btn-clair min-h-20 text-2xl">Effacer</button>${touche(0)}<button id="valider" class="btn min-h-20 text-2xl" disabled>Valider</button></div><button class="btn btn-clair btn-grand mt-6">Retour</button></div></main>`, "flex h-dvh flex-col overflow-hidden bg-fond select-none");
};
function taper(d, code, appuyee) {
  d.getElementById("saisi").innerHTML = Array.from({ length: 6 }, (_, i) => `<span class="inline-block w-[1ch] ${i === 3 ? "ml-[0.35em]" : ""} ${code[i] ? "" : "text-trait"}">${code[i] ?? "–"}</span>`).join("");
  d.getElementById("valider").disabled = code.length < 6;
  d.querySelectorAll("[data-c]").forEach((b) => { const o = b.dataset.c === appuyee; b.style.background = o ? "var(--marque)" : ""; b.style.color = o ? "#fff" : ""; });
}

/** src/composants/rendezvous-agent.tsx. `lignes` : [heure, démarche, code]. */
const ecranRdvAgent = ({ lignes, absents, arrives, numero }) => habiller(VERT, `<div class="px-5 pt-5"><h2 class="text-2xl">Rendez-vous du jour</h2><div class="carte mt-5">
  <div class="px-5 py-5"><label class="block font-bold">Une personne arrive : son code</label><div class="mt-1.5 flex gap-3"><input id="saisie" placeholder="123 456" class="champ numero min-w-0 text-xl"><button id="accueillir" class="btn">Accueillir</button></div><p class="mt-3" id="resultat">Ticket <strong class="numero text-3xl">${numero}</strong>, à donner à la personne. <span class="underline underline-offset-4">Imprimer</span></p></div>
  <div class="flex border-t border-trait">${[["Attendus", lignes.length], ["Absents", absents], ["Arrivés", arrives]].map(([n, c], i) => `<button aria-pressed="${!i}" class="min-h-12 flex-1 cursor-pointer border-b-4 border-transparent px-1 text-base text-gris aria-pressed:border-marque aria-pressed:font-bold aria-pressed:text-encre">${n} (<span class="combien">${c}</span>)</button>`).join("")}</div>
  <ul class="divide-y divide-trait">${lignes.map(([h, d, c], i) => `<li ${i ? "" : 'id="premier"'} class="flex items-center gap-4 px-5 py-3"><span class="numero w-20 shrink-0 text-xl">${h}</span><span class="min-w-0 flex-1 text-base leading-snug"><span class="block">${d}</span><span class="text-gris">Code ${c}</span></span><button class="btn btn-clair min-h-11 px-3 py-1 text-base">Arrivé</button></li>`).join("")}</ul></div></div>`);

/** src/app/connexion/page.tsx, à l'adresse d'un établissement. Le mot de passe reste en points. */
const ecranConnexion = () => habiller(VERT, `<div class="bg-marque text-sur-marque"><p class="mx-auto flex max-w-md items-center gap-4 px-5 py-6 font-titre text-2xl font-bold">Mairie des Lagunes</p></div><div class="pagne"></div>
  <main class="mx-auto max-w-md px-5 py-10"><h1 class="text-4xl">Connexion</h1><p class="mt-2 text-gris">Réservée aux agents et aux responsables. Pour prendre un ticket, <span class="underline">allez à l’accueil</span>.</p>
    <div class="mt-7"><label class="block font-bold">Identifiant<input id="identifiant" class="champ mt-1.5 font-normal"></label><label class="mt-5 block font-bold">Mot de passe<input id="secret" type="password" class="champ mt-1.5 font-normal"></label><div class="mt-7"><button id="connecter" class="btn btn-grand">Se connecter</button></div></div></main>`);

/** src/app/agent/page.tsx : la console, redessinée par `console5` selon l'état. */
const ecranConsole = (nom) => habiller(VERT, `${barreEquipe(nom, "Mairie des Lagunes, Mairie principale")}<main class="mx-auto max-w-6xl px-5 py-8" id="corps"></main>`);
const ecranInstaller = (nom, guichets) => habiller(VERT, `${barreEquipe(nom, "Mairie des Lagunes, Mairie principale")}<main class="mx-auto max-w-6xl px-5 py-8"><h1 class="text-4xl">Où êtes-vous installé aujourd’hui ?</h1><p class="mt-2 text-gris">Le nom choisi s’affichera sur l’écran et sur le téléphone des usagers.</p>
  <div class="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${guichets.map(([g, par], i) => `<button id="g${i}" ${par ? "disabled" : ""} class="btn btn-clair min-h-20 flex-col gap-0 text-xl">${g}${par ? `<span class="text-base font-normal">Occupé par ${par}</span>` : ""}</button>`).join("")}</div></main>`);
/** `mode` : repos, pause, appele ou recu. `t` : { numero, demarche, service, priorite, pieces }. `file` : [numéro, démarche, service, minutes, précision]. */
function afficherConsole(d, { mode, t, file, guichet = "Guichet 2", services = "État civil, Légalisation" }) {
  const cle = JSON.stringify([mode, t, file]), corps = d.getElementById("corps");
  if (corps.dataset.cle === cle) return;
  corps.dataset.cle = cle;
  const libre = mode === "repos" || mode === "pause", pause = mode === "pause";
  corps.innerHTML = `<div class="grid items-start gap-7 lg:grid-cols-[1.7fr_1fr]"><section>
    <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="text-3xl">${guichet}</h1><div class="flex flex-wrap gap-2">${libre ? `<button id="pause" class="btn ${pause ? "" : "btn-clair"} min-h-11 py-1">${pause ? "Reprendre" : "Faire une pause"}</button><button class="btn btn-clair min-h-11 py-1">Changer de guichet</button>` : ""}</div></div>
    <div class="carte mt-5 px-6 py-8 sm:px-10 ${mode === "appele" ? "border-l-[14px] border-l-appel" : ""}">${libre
      ? `<p class="text-3xl font-bold" id="etat">${pause ? "Vous êtes en pause" : `${file.length} personnes en attente`}</p><p class="mt-2 text-gris" id="note">${pause ? "Votre guichet n’est plus compté dans les temps d’attente." : `Vos services : ${services}.`}</p><div class="mt-8"><button id="suivant" class="btn btn-grand min-h-24 text-2xl">Appeler le suivant</button></div>`
      : `<p class="text-xl font-bold">${mode === "appele" ? "Appelé, en attente de la personne" : "Reçu à votre guichet"}</p><p class="numero mt-4 text-8xl sm:text-9xl" id="numero">${t.numero}</p><p class="mt-4 text-2xl font-bold" id="demarche">${t.demarche}</p><p class="text-gris">${t.service} · depuis <span class="tabular-nums" id="chrono"></span></p>
        ${t.priorite ? `<p class="mt-4 rounded-lg bg-fond px-4 py-3 font-bold">Prioritaire : ${t.priorite}. À vérifier avec la personne.</p>` : ""}
        ${mode === "recu" ? `<div class="mt-5" id="pieces"><p class="font-bold">Pièces à vérifier</p><ul class="mt-1 list-disc pl-6">${t.pieces.map((x) => `<li>${x}</li>`).join("")}</ul></div>` : ""}
        <div class="mt-8">${mode === "appele" ? `<div class="grid gap-3 sm:grid-cols-2"><button id="la" class="btn btn-grand sm:col-span-2">La personne est là</button><button id="rappeler" class="btn btn-clair">Rappeler</button><button id="absent" class="btn btn-clair"></button></div>` : `<div class="grid gap-3"><button id="enchainer" class="btn btn-grand">Terminer et appeler le suivant</button><button class="btn btn-clair">Terminer seulement</button></div>`}</div>
        <div class="mt-7 border-t border-trait pt-5" id="transfert"><label class="font-bold">Mauvais service ? Transférer vers</label><div class="mt-2 flex gap-3"><select class="champ"><option>${t.vers ?? "Légalisation"}</option></select><button id="transferer" class="btn btn-clair">Transférer</button></div></div>`}</div></section>
    <section><h2 class="text-2xl">Dans votre file <span class="text-gris">(${file.length})</span></h2><ol class="carte mt-5 divide-y divide-trait" id="file">${file.map(([n, x, s, m, plus]) => `<li class="flex items-center gap-4 px-5 py-3"><span class="numero w-20 shrink-0 text-2xl">${n}</span><span class="min-w-0 flex-1 text-base leading-snug"><span class="block truncate">${x}</span><span class="text-gris">${s}${plus ? `<strong class="text-encre">, ${plus}</strong>` : ""}</span></span><span class="shrink-0 text-base text-gris">${m} min</span></li>`).join("")}</ol>
      <details class="carte mt-5"><summary class="cursor-pointer px-5 py-4 font-bold hover:bg-fond">Donner un ticket à quelqu’un</summary></details></section></div>`;
}
/** Le temps depuis l'appel ou l'accueil, et le bouton « Absent » qui attend 60 secondes. */
function chronometrer(d, sec) {
  const s = Math.max(0, Math.floor(sec)), c = d.getElementById("chrono"), a = d.getElementById("absent");
  if (c) c.textContent = `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`;
  if (a) { a.disabled = s < 60; a.textContent = s < 60 ? `Absent (dans ${60 - s} s)` : "Absent"; }
}

/** src/app/agent/rendez-vous/page.tsx, une fois le rendez-vous pris. */
const ecranRdvPris = ({ demarche, quand, code }) => habiller(VERT, `<main class="mx-auto max-w-3xl px-5 py-8"><span class="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← Mon guichet</span><h1 class="mt-2 text-4xl">Rendez-vous pris</h1>
  <div class="carte mt-6 px-6 py-8 text-center"><p class="text-xl font-bold">${demarche}</p><p class="mt-2 text-2xl">${quand}</p><p class="mt-6 text-gris">Code à remettre à la personne</p><p class="numero mt-2 text-7xl" id="code">${code}</p></div>
  <div class="mt-6 grid gap-3 sm:grid-cols-2"><button class="btn btn-clair">Imprimer à nouveau</button><button class="btn">Revenir à mon guichet</button></div></main>`);

/** src/composants/statistiques.tsx, les tableaux « Par service » et « Par guichet ». */
const tableau = (id, titre, note, colonnes, lignes) => `<section class="carte px-6 py-5" id="${id}"><h2 class="text-xl">${titre}</h2>${note ? `<p class="text-base text-gris">${note}</p>` : ""}<div class="mt-3 overflow-x-auto"><table class="w-full text-base"><thead><tr class="border-b-2 border-trait">${colonnes.map((c, i) => `<th class="py-2 align-bottom ${i ? "pl-5 text-right" : "text-left"}">${c}</th>`).join("")}</tr></thead><tbody>${lignes.map((l) => `<tr class="border-b border-trait last:border-0">${l.map((c, i) => (i ? `<td class="py-2.5 pl-5 text-right whitespace-nowrap tabular-nums">${c}</td>` : `<th class="py-2.5 text-left">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div></section>`;
const ecranDetails = ({ services, guichets }) => habiller(VERT, `<main class="mx-auto max-w-5xl space-y-5 px-5 py-8">${tableau("services", "Par service", "La durée prévue se règle dans l’onglet Services.", ["Service", "Appels", "Attente", "Au guichet", "Prévu", "Absents"], services)}${tableau("guichets", "Par guichet", "Les guichets ne traitent pas tous les mêmes démarches : une durée plus longue n’est pas une moins bonne note.", ["Guichet", "Appels", "Au guichet"], guichets)}</main>`);
