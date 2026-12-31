/**
 * Catalogue de tout ce qui se règle. Ajouter une ligne ici suffit : le champ apparaît dans l'administration,
 * il est vérifié à l'enregistrement, hérité (type → organisation → site) et traduisible s'il s'agit d'un texte.
 */

export type Priorite = { cle: string; libelle: string; avance: number };
/** Contacts : ils deviennent des liens cliquables, donc leur écriture est vérifiée. */
const FORMES = {
  lien: [/^https:\/\/[^\s"<>]+$/, "doit être une adresse qui commence par https://"],
  telephone: [/^\+\d[\d ]{6,20}$/, "doit commencer par +, puis l’indicatif du pays"],
  courriel: [/^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/, "n’est pas une adresse e-mail valide"],
} as const;
type Forme = keyof typeof FORMES;
type Commun = {
  groupe: string; section?: string; libelle: string; aide?: string;
  /** Pas d'exception possible par site. */ org?: true;
  /** Réservé au super-administrateur. */ reserve?: true;
  /** Rangé sous « Réglages avancés ». */ avance?: true;
};
export type Def = Commun & (
  | { type: "oui"; defaut: boolean }
  | { type: "nombre"; defaut: number; min: number; max: number; unite?: string }
  | { type: "texte"; defaut: string; max: number; vars?: string[]; requis?: true; long?: true; fixe?: true; forme?: Forme }
  | { type: "choix"; defaut: string; options: [string, string][] }
  | { type: "couleur"; defaut: string }
  | { type: "lignes"; defaut: string[]; min: number; max: number; long: number }
  | { type: "nombres"; defaut: number[]; min: number; max: number; combien: number }
  | { type: "dates"; defaut: string[] }
  | { type: "priorites"; defaut: Priorite[] }
);
type ValeurDe<D> = D extends { type: "oui" } ? boolean : D extends { type: "nombre" } ? number : D extends { type: "lignes" | "dates" } ? string[]
  : D extends { type: "nombres" } ? number[] : D extends { type: "priorites" } ? Priorite[] : string;

/* Raccourcis d'écriture. */
type Plus = Omit<Commun, "groupe" | "libelle">;
const groupe = (g: string, commun: Plus = {}) => ({
  oui: (libelle: string, defaut: boolean, plus: Plus = {}) => ({ type: "oui" as const, groupe: g, libelle, defaut, ...commun, ...plus }),
  nombre: (libelle: string, defaut: number, min: number, max: number, plus: Plus & { unite?: string } = {}) => ({ type: "nombre" as const, groupe: g, libelle, defaut, min, max, ...commun, ...plus }),
  choix: (libelle: string, defaut: string, options: [string, string][], plus: Plus = {}) => ({ type: "choix" as const, groupe: g, libelle, defaut, options, ...commun, ...plus }),
  couleur: (libelle: string, defaut: string, plus: Plus = {}) => ({ type: "couleur" as const, groupe: g, libelle, defaut, ...commun, ...plus }),
  lignes: (libelle: string, defaut: string[], min: number, max: number, long: number, plus: Plus = {}) => ({ type: "lignes" as const, groupe: g, libelle, defaut, min, max, long, ...commun, ...plus }),
  nombres: (libelle: string, defaut: number[], min: number, max: number, combien: number, plus: Plus = {}) => ({ type: "nombres" as const, groupe: g, libelle, defaut, min, max, combien, ...commun, ...plus }),
  dates: (libelle: string, defaut: string[], plus: Plus = {}) => ({ type: "dates" as const, groupe: g, libelle, defaut, ...commun, ...plus }),
  /** Texte vu par l'usager. `fixe` : non traduisible. */
  texte: (libelle: string, defaut: string, plus: Plus & { max?: number; vars?: string[]; requis?: true; long?: true; fixe?: true; forme?: Forme } = {}) =>
    ({ type: "texte" as const, groupe: g, libelle, defaut, max: 120, ...commun, ...plus }),
});

export const GROUPES: { cle: string; nom: string; aide: string; vues?: string[] }[] = [
  { cle: "modules", nom: "Modules", aide: "Ce qui est ouvert à ce client. Un module coupé disparaît de ses pages et de ses réglages." },
  { cle: "general", nom: "Vocabulaire et priorités", aide: "Les mots de votre établissement, et qui passe plus tôt." },
  { cle: "tickets", nom: "Tickets et absences", aide: "Les règles de distribution des tickets.", vues: ["ticket"] },
  { cle: "rdv", nom: "Rendez-vous", aide: "Les créneaux, les délais, les rappels et les textes.", vues: ["creneaux", "rendezvous", "papierrdv"] },
  { cle: "telephone", nom: "Textes du téléphone", aide: "Toutes les phrases lues par les personnes sur leur téléphone.", vues: ["accueil", "demarche", "ticket", "appel"] },
  { cle: "avis", nom: "Avis après la visite", aide: "La question posée quand la visite est terminée.", vues: ["avis"] },
  { cle: "borne", nom: "Borne d’accueil", aide: "L’écran tactile à l’entrée.", vues: ["borne"] },
  { cle: "impression", nom: "Ticket imprimé", aide: "Ce qui figure sur le papier.", vues: ["papier"] },
  { cle: "ecran", nom: "Écran TV", aide: "L’écran de la salle d’attente et ses annonces.", vues: ["ecran"] },
  { cle: "notif", nom: "Notifications", aide: "Les messages reçus téléphone verrouillé." },
  { cle: "guichet", nom: "Guichets", aide: "Ce que les agents peuvent faire." },
  { cle: "horaires", nom: "Horaires communs", aide: "Valables pour tous les sites. Les horaires de chaque jour se règlent dans le site." },
  { cle: "apparence", nom: "Couleurs et style", aide: "Appliqués à toutes les pages.", vues: ["accueil", "ecran", "borne"] },
  { cle: "stats", nom: "Statistiques", aide: "Les périodes, l’objectif et les blocs affichés." },
  { cle: "droits", nom: "Droits des responsables", aide: "Ce qu’un responsable peut modifier sur son site. L’administrateur peut toujours tout faire." },
  { cle: "securite", nom: "Sécurité", aide: "Les minimums de sécurité ne peuvent pas être abaissés." },
];

const mod = groupe("modules", { org: true, reserve: true });
const gen = groupe("general");
const tic = groupe("tickets");
const rdv = groupe("rdv");
const tel = groupe("telephone");
const avi = groupe("avis");
const bor = groupe("borne");
const imp = groupe("impression");
const ecr = groupe("ecran");
const not = groupe("notif");
const gui = groupe("guichet");
const hor = groupe("horaires", { org: true });
const app = groupe("apparence", { org: true });
const sta = groupe("stats", { org: true });
const dro = groupe("droits", { org: true });
const sec = groupe("securite", { org: true });

const VITESSES: [string, string][] = [["0.75", "Lente"], ["0.88", "Normale"], ["1.05", "Rapide"]];
const A = { section: "Page d’accueil" }, D = { section: "Avant de prendre le ticket" }, T = { section: "Le ticket" }, O = { section: "Attente et horaires" };
const TX = { section: "Textes" };
const RC = { section: "Créneaux" }, RA = { section: "Arrivée sur place" }, RR = { section: "Rappels" }, RT = { section: "Textes du choix" }, RV = { section: "Textes du rendez-vous" };

const DEFINITIONS = {
  "module.borne": mod.oui("Borne d’accueil", true),
  "module.impression": mod.oui("Ticket imprimé", true),
  "module.notifications": mod.oui("Notifications sur téléphone", true),
  "module.avis": mod.oui("Avis après la visite", true),
  "module.statistiques": mod.oui("Statistiques et export", true),
  "module.langues": mod.oui("Plusieurs langues", true),
  "module.rendezvous": mod.oui("Rendez-vous", false, { aide: "Chaque site choisit ensuite ses démarches, ses heures et ses places." }),

  "mot.usager": gen.texte("Une personne", "usager", { section: "Vocabulaire", max: 30, requis: true }),
  "mot.usagers": gen.texte("Plusieurs personnes", "usagers", { section: "Vocabulaire", max: 30, requis: true }),
  "mot.guichet": gen.texte("Le lieu d’appel", "guichet", { section: "Vocabulaire", max: 30, requis: true }),
  "priorites": {
    type: "priorites" as const, groupe: "general", section: "Priorités", libelle: "Personnes prioritaires",
    aide: "Chaque priorité fait gagner des minutes sur l’heure d’arrivée. Les autres avancent quand même.",
    defaut: [
      { cle: "enceinte", libelle: "Femme enceinte ou avec un nourrisson", avance: 45 },
      { cle: "handicap", libelle: "Personne en situation de handicap", avance: 45 },
      { cle: "age", libelle: "Personne âgée", avance: 30 },
    ] as Priorite[],
  },

  "ticket.horsHoraires": tic.oui("Accepter des tickets en dehors des horaires", false, { section: "Distribution" }),
  "ticket.parAppareil": tic.nombre("Tickets actifs par téléphone", 1, 1, 10, { section: "Distribution", aide: "Au-delà, le téléphone retrouve son dernier ticket." }),
  "numero.lettre": tic.oui("Commencer par la lettre du service", true, { section: "Numéro", aide: "Sans lettre, tout le site partage la même suite de numéros." }),
  "numero.separateur": tic.choix("Entre la lettre et le nombre", "", [["", "Rien : A012"], ["-", "Un tiret : A-012"], [" ", "Une espace : A 012"]], { section: "Numéro" }),
  "numero.chiffres": tic.nombre("Nombre de chiffres", 3, 1, 4, { section: "Numéro" }),
  "numero.depart": tic.nombre("Premier numéro du jour", 1, 1, 9000, { section: "Numéro", avance: true }),
  "absence.delai": tic.nombre("Délai avant de pouvoir déclarer une absence", 60, 0, 600, { section: "Absences", unite: "secondes" }),
  "absence.retour": tic.nombre("Temps pour reprendre sa place", 20, 0, 240, { section: "Absences", unite: "minutes", aide: "0 : jamais." }),
  "absence.retours": tic.nombre("Nombre de retours possibles", 1, 0, 5, { section: "Absences" }),

  "rdv.duree": rdv.nombre("Durée d’un créneau", 30, 5, 240, { ...RC, unite: "minutes" }),
  "rdv.part": rdv.nombre("Part des places ouverte aux rendez-vous", 50, 5, 100, { ...RC, unite: "%", aide: "Le reste est gardé pour les personnes sans rendez-vous. Un nombre fixe peut être donné dans chaque service." }),
  "rdv.avant": rdv.nombre("Réserver au plus tard", 2, 0, 336, { ...RC, unite: "heures avant" }),
  "rdv.horizon": rdv.nombre("Réserver au plus tôt", 30, 1, 180, { ...RC, unite: "jours avant" }),
  "rdv.annuler": rdv.nombre("Déplacer ou annuler au plus tard", 2, 0, 336, { ...RC, unite: "heures avant" }),
  "rdv.parAppareil": rdv.nombre("Rendez-vous à venir par téléphone", 2, 1, 20, RC),
  "rdv.tot": rdv.nombre("Confirmer son arrivée au plus tôt", 60, 0, 720, { ...RA, unite: "minutes avant" }),
  "rdv.retard": rdv.nombre("Retard accepté", 15, 0, 240, { ...RA, unite: "minutes", aide: "Au-delà, la personne reçoit un ticket normal." }),
  "rdv.rappel": rdv.nombre("Premier rappel", 24, 0, 168, { ...RR, unite: "heures avant", aide: "0 : pas de rappel. Seulement pour les personnes qui l’acceptent sur leur téléphone." }),
  "rdv.rappel2": rdv.nombre("Second rappel", 2, 0, 48, { ...RR, unite: "heures avant", aide: "0 : pas de second rappel." }),
  "rdv.rappelTitre": rdv.texte("Titre du rappel", "Rendez-vous {jour} à {heure}", { ...RR, vars: ["jour", "heure"], requis: true }),
  "rdv.rappelTexte": rdv.texte("Texte du rappel", "{demarche}. Pensez à vos pièces.", { ...RR, max: 200, requis: true, aide: "{demarche} est remplacé par le nom de la démarche." }),
  "rdv.prevenir": rdv.texte("Bouton du rappel", "Me rappeler ce rendez-vous", { ...RR, requis: true }),
  "rdv.sousPrevenir": rdv.texte("Sous le bouton du rappel", "Votre téléphone vous préviendra avant l’heure.", { ...RR, max: 200, avance: true }),
  "rdv.prevenu": rdv.texte("Une fois le rappel activé", "Votre téléphone vous rappellera ce rendez-vous.", { ...RR, max: 200, avance: true }),
  "rdv.rappelRefus": rdv.texte("Si le téléphone bloque", "Les notifications sont bloquées sur ce téléphone. Ajoutez le rendez-vous à votre agenda.", { ...RR, max: 200, avance: true }),

  "rdv.maintenant": rdv.texte("Choix sans rendez-vous", "Venir maintenant", { ...RT, requis: true }),
  "rdv.prendre": rdv.texte("Choix du rendez-vous", "Prendre rendez-vous", { ...RT, requis: true }),
  "rdv.choisirJour": rdv.texte("Titre des jours", "Choisissez un jour", { ...RT, requis: true }),
  "rdv.choisirHeure": rdv.texte("Titre des heures", "Choisissez une heure", { ...RT, requis: true }),
  "rdv.plusdejours": rdv.texte("Voir la suite", "Voir plus de jours", { ...RT, requis: true, avance: true }),
  "rdv.aucun": rdv.texte("Aucun créneau", "Aucun créneau n’est libre pour le moment.", { ...RT, max: 200, requis: true }),
  "rdv.confirmer": rdv.texte("Bouton de confirmation", "Confirmer ce rendez-vous", { ...RT, requis: true }),
  "rdv.pris": rdv.texte("Créneau déjà pris", "Ce créneau n’est plus libre. Choisissez-en un autre.", { ...RT, max: 200, requis: true, avance: true }),
  "rdv.trop": rdv.texte("Trop de rendez-vous", "Vous avez déjà {n} rendez-vous à venir. Annulez-en un pour en prendre un autre.", { ...RT, max: 200, vars: ["n"], requis: true, avance: true }),
  "rdv.date": rdv.texte("Écriture de la date", "{jour} {n} {mois}", { ...RT, vars: ["jour", "n", "mois"], requis: true, avance: true }),
  "rdv.heure": rdv.texte("Écriture de l’heure", "{heure}", { ...RT, vars: ["heure"], requis: true, avance: true }),
  "rdv.mois": rdv.texte("Les mois, séparés par des virgules", "janvier, février, mars, avril, mai, juin, juillet, août, septembre, octobre, novembre, décembre", { ...RT, max: 200, requis: true, avance: true }),

  "rdv.deja": rdv.texte("Lien sur la page d’accueil", "J’ai déjà un rendez-vous", { ...RV, requis: true }),
  "rdv.saisir": rdv.texte("Demande du code", "Entrez votre code de rendez-vous", { ...RV, requis: true }),
  "rdv.ouvrir": rdv.texte("Bouton après le code", "Continuer", { ...RV, requis: true, avance: true }),
  "rdv.siens": rdv.texte("Rendez-vous retrouvés sur ce téléphone", "Pris avec ce téléphone", { ...RV, avance: true }),
  "rdv.inconnu": rdv.texte("Code inconnu", "Aucun rendez-vous ne correspond à ce code.", { ...RV, max: 200, requis: true }),
  "rdv.titre": rdv.texte("Au-dessus de la date", "Votre rendez-vous", { ...RV, requis: true }),
  "rdv.code": rdv.texte("Au-dessus du code", "Votre code", { ...RV, requis: true }),
  "rdv.garder": rdv.texte("Sous le code", "Notez-le ou faites une capture d’écran pour ne pas le perdre.", { ...RV, max: 200 }),
  "rdv.agenda": rdv.texte("Bouton de l’agenda", "Ajouter à mon agenda", { ...RV, requis: true }),
  "rdv.deplacer": rdv.texte("Bouton pour déplacer", "Changer de jour ou d’heure", { ...RV, requis: true }),
  "rdv.annulerBouton": rdv.texte("Bouton pour annuler", "Annuler ce rendez-vous", { ...RV, requis: true }),
  "rdv.sur": rdv.texte("Confirmation d’annulation", "Annuler ce rendez-vous ? Le créneau sera donné à quelqu’un d’autre.", { ...RV, max: 200, requis: true, avance: true }),
  "rdv.fige": rdv.texte("Trop tard pour changer", "Ce rendez-vous ne peut plus être déplacé ni annulé.", { ...RV, max: 200, requis: true, avance: true }),
  "rdv.annule": rdv.texte("Rendez-vous annulé", "Rendez-vous annulé", { ...RV, requis: true, avance: true }),
  "rdv.passe": rdv.texte("Rendez-vous passé", "Ce rendez-vous est passé", { ...RV, requis: true, avance: true }),
  "rdv.ferme": rdv.texte("Fermeture imprévue", "L’établissement sera fermé ce jour-là. Choisissez un autre créneau.", { ...RV, max: 200, requis: true, avance: true }),
  "rdv.nouveau": rdv.texte("Bouton de fin", "Revenir à l’accueil", { ...RV, requis: true, avance: true }),
  "rdv.surplace": rdv.texte("Avant le jour venu", "Sur place, confirmez votre arrivée avec ce code. Vous recevrez votre ticket.", { ...RV, max: 200 }),
  "rdv.arrive": rdv.texte("Bouton d’arrivée", "Je suis arrivé", { ...RV, requis: true }),
  "rdv.tropTot": rdv.texte("Arrivée trop tôt", "Vous pourrez confirmer votre arrivée à partir de {heure}.", { ...RV, max: 200, vars: ["heure"], requis: true }),
  "rdv.autrejour": rdv.texte("Arrivée un autre jour", "Votre rendez-vous est {jour} à {heure}.", { ...RV, max: 200, vars: ["jour", "heure"], requis: true, avance: true }),
  "rdv.tard": rdv.texte("Arrivée en retard", "Votre heure est passée : vous recevrez un ticket normal.", { ...RV, max: 200, avance: true }),
  "rdv.mention": rdv.texte("Sur le ticket", "Rendez-vous de {heure}", { ...RV, vars: ["heure"], requis: true }),

  "accueil.important": tel.texte("Message important", "", { ...A, max: 240, long: true, aide: "Affiché en haut de la page et sur la borne. Vide : rien ne s’affiche." }),
  "accueil.question": tel.texte("Question d’accueil", "Que venez-vous faire ?", { ...A, requis: true }),
  "accueil.sites": tel.texte("Choix du site", "Choisissez le site le moins chargé", A),
  "accueil.attente": tel.texte("Explication de l’attente", "Le temps indiqué est l’attente estimée avant d’être reçu.", { ...A, max: 200 }),
  "accueil.vide": tel.texte("Aucune démarche", "Aucune démarche n’est proposée pour le moment.", { ...A, avance: true }),
  "accueil.enattente": tel.texte("Sous le nombre de personnes", "en attente", { ...A, avance: true }),
  "accueil.autres": tel.texte("Lien vers les autres sites", "Autres sites", { ...A, avance: true }),
  "pied": tel.texte("Bas de page", "{produit}, les files d’attente sans la file.", { ...A, max: 200, aide: "{produit} est remplacé par le nom du produit." }),
  "pied.prive": tel.texte("Vie privée", "Aucun nom ni numéro de téléphone n’est demandé.", { ...A, max: 200, aide: "Masqué si une démarche demande des informations." }),

  "demarche.parcours": tel.texte("Titre du parcours", "Votre parcours", D),
  "demarche.memeticket": tel.texte("Sous le parcours", "Vous gardez le même ticket jusqu’au bout.", { ...D, max: 200 }),
  "demarche.pieces": tel.texte("Titre des pièces", "À apporter", D),
  "demarche.priorite": tel.texte("Question sur la priorité", "Êtes-vous prioritaire ?", D),
  "demarche.justificatif": tel.texte("Sous la question", "Vous passerez plus tôt. L’agent pourra demander un justificatif.", { ...D, max: 200 }),
  "demarche.non": tel.texte("Réponse non", "Non", { ...D, requis: true }),
  "demarche.prendre": tel.texte("Bouton principal", "Prendre mon ticket", { ...D, requis: true }),
  "demarche.autres": tel.texte("Lien de retour", "Autres démarches", { ...D, avance: true }),
  "demarche.prix": tel.texte("Prix indicatif", "Prix indicatif : {prix}", { ...D, vars: ["prix"], avance: true }),
  "demarche.champs": tel.texte("Titre des informations demandées", "Vos informations", { ...D, avance: true }),
  "demarche.effacees": tel.texte("Sous les informations demandées", "Elles servent uniquement à votre visite et sont effacées quand votre ticket est clos.", { ...D, max: 200, avance: true }),
  "refus.complet": tel.texte("Plus de ticket aujourd’hui", "Tous les tickets du jour ont été distribués pour cette démarche.", { ...D, max: 200, avance: true }),

  "ticket.appel": tel.texte("Quand on est appelé", "C’est votre tour", { ...T, requis: true }),
  "ticket.allez": tel.texte("Au-dessus du guichet", "Allez maintenant à", T),
  "ticket.prochain": tel.texte("Quand on est le prochain", "Vous êtes le prochain", { ...T, requis: true }),
  "ticket.avant.un": tel.texte("Une personne avant", "{n} personne avant vous", { ...T, vars: ["n"], requis: true }),
  "ticket.avant": tel.texte("Plusieurs personnes avant", "{n} personnes avant vous", { ...T, vars: ["n"], requis: true }),
  "ticket.proche": tel.texte("Quand le tour approche", "Restez à proximité, votre tour approche.", { ...T, max: 200 }),
  "ticket.loin": tel.texte("Quand il reste du temps", "Vous pouvez vous éloigner. Gardez cette page ouverte.", { ...T, max: 200 }),
  "ticket.recu": tel.texte("Au guichet", "On s’occupe de vous", T),
  "ticket.fini": tel.texte("Visite terminée", "C’est terminé", T),
  "ticket.merci": tel.texte("Remerciement", "Merci de votre visite.", { ...T, max: 200 }),
  "ticket.absent": tel.texte("Absent à l’appel", "Vous étiez absent à l’appel", T),
  "ticket.reprendre": tel.texte("Retour possible", "Vous pouvez encore reprendre votre place.", { ...T, max: 200 }),
  "ticket.jesuisla": tel.texte("Bouton de retour", "Je suis là, reprendre ma place", { ...T, requis: true }),
  "ticket.liberee": tel.texte("Place libérée", "Votre place a été libérée.", { ...T, max: 200 }),
  "ticket.annule": tel.texte("Ticket annulé", "Ticket annulé", { ...T, avance: true }),
  "ticket.perime": tel.texte("Ticket d’un autre jour", "Ce ticket n’est plus valable", { ...T, avance: true }),
  "ticket.pris": tel.texte("Heure du ticket", "Pris à {heure}", { ...T, vars: ["heure"], avance: true }),
  "ticket.prioritaire": tel.texte("Mention de priorité", "Prioritaire : {priorite}", { ...T, vars: ["priorite"], avance: true }),
  "ticket.pieces": tel.texte("Rappel des pièces", "À avoir avec vous", { ...T, avance: true }),
  "ticket.annuler": tel.texte("Bouton d’annulation", "Annuler mon ticket", { ...T, requis: true, avance: true }),
  "ticket.confirmer": tel.texte("Confirmation d’annulation", "Annuler votre ticket ? Vous perdrez votre place.", { ...T, requis: true, avance: true }),
  "ticket.nouveau": tel.texte("Bouton de fin", "Prendre un nouveau ticket", { ...T, requis: true, avance: true }),

  "attente.aucun": tel.texte("Aucun guichet", "Aucun guichet ouvert", { ...O, requis: true }),
  "attente.moins": tel.texte("Attente courte", "Moins de 5 min", { ...O, requis: true }),
  "attente.entre": tel.texte("Attente en minutes", "{a} à {b} min", { ...O, vars: ["a", "b"], requis: true }),
  "attente.environ": tel.texte("Attente en heures", "Environ {duree}", { ...O, vars: ["duree"], requis: true }),
  "horaire.ouvert": tel.texte("Ouvert", "Ouvert jusqu’à {heure}", { ...O, vars: ["heure"], requis: true }),
  "horaire.toujours": tel.texte("Hors horaires, tickets acceptés", "Tickets disponibles", { ...O, requis: true }),
  "horaire.fini": tel.texte("Après le dernier ticket", "Plus de ticket pour le moment, fermeture à {heure}", { ...O, vars: ["heure"], requis: true }),
  "horaire.a": tel.texte("Ouvre aujourd’hui", "Fermé, ouvre à {heure}", { ...O, vars: ["heure"], requis: true }),
  "horaire.demain": tel.texte("Ouvre demain", "Fermé, ouvre demain à {heure}", { ...O, vars: ["heure"], requis: true }),
  "horaire.jour": tel.texte("Ouvre un autre jour", "Fermé, ouvre {jour} à {heure}", { ...O, vars: ["jour", "heure"], requis: true }),
  "horaire.ferme": tel.texte("Fermé", "Fermé", { ...O, requis: true }),
  "horaire.jours": tel.texte("Les jours, séparés par des virgules", "lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche", { ...O, requis: true, avance: true, max: 200 }),

  "avis.actif": avi.oui("Demander un avis", true),
  "avis.question": avi.texte("Question", "Comment s’est passée votre visite ?", { requis: true }),
  "avis.choix": avi.lignes("Réponses", ["Satisfait", "Moyen", "Pas satisfait"], 2, 5, 30, { aide: "De la meilleure à la moins bonne, une par ligne. Entre 2 et 5." }),
  "avis.commentaire": avi.oui("Permettre un commentaire écrit", false, { aide: "Les commentaires apparaissent dans les statistiques, sans numéro de ticket." }),
  "avis.invite": avi.texte("Au-dessus du commentaire", "Voulez-vous ajouter quelque chose ?", { avance: true }),
  "avis.envoyer": avi.texte("Bouton du commentaire", "Envoyer", { avance: true, requis: true }),
  "avis.note": avi.texte("Sous la question", "Votre réponse ne contient ni nom ni numéro de téléphone.", { max: 200, avance: true }),
  "avis.merci": avi.texte("Remerciement", "Merci, votre avis est enregistré.", { max: 200, requis: true }),

  "borne.attente": bor.oui("Afficher le temps d’attente", true),
  "borne.priorites": bor.oui("Demander si la personne est prioritaire", true),
  "borne.voix": bor.oui("Bouton « Écouter »", true, { aide: "Lit les choix à voix haute." }),
  "borne.vitesse": bor.choix("Vitesse de la voix", "0.88", VITESSES),
  "borne.apresTicket": bor.nombre("Retour à l’accueil après un ticket", 15, 5, 120, { unite: "secondes" }),
  "borne.inactif": bor.nombre("Retour si personne ne touche l’écran", 45, 15, 300, { unite: "secondes" }),
  "borne.ecouter": bor.texte("Bouton de lecture", "Écouter", { ...TX, requis: true }),
  "borne.touchez": bor.texte("Phrase lue après la question", "Touchez votre choix.", TX),
  "borne.numero": bor.texte("Titre du ticket", "Votre numéro", TX),
  "borne.prenez": bor.texte("Sous le numéro", "Prenez votre ticket imprimé", TX),
  "borne.retenez": bor.texte("Sous le numéro, sans imprimante", "Retenez votre numéro", { ...TX, avance: true }),
  "borne.dit": bor.texte("Phrase dite avec le ticket", "Votre numéro est {numero}.", { ...TX, vars: ["numero"] }),
  "borne.merci": bor.texte("Bouton de fin", "J’ai mon ticket", { ...TX, requis: true }),
  "borne.retour": bor.texte("Bouton de retour", "Retour", { ...TX, requis: true, avance: true }),
  "borne.rdv": bor.texte("Bouton des rendez-vous", "J’ai un rendez-vous", { ...TX, requis: true }),
  "borne.valider": bor.texte("Bouton après le code", "Valider", { ...TX, requis: true, avance: true }),
  "borne.effacer": bor.texte("Touche pour corriger", "Effacer", { ...TX, requis: true, avance: true }),
  "borne.instant": bor.texte("Pendant la préparation", "Un instant…", { ...TX, avance: true }),
  "borne.erreur": bor.texte("En cas d’échec", "Ticket non délivré", { ...TX, avance: true }),
  "borne.recommencer": bor.texte("Bouton après un échec", "Recommencer", { ...TX, requis: true, avance: true }),
  "borne.fermee": bor.texte("Quand c’est fermé", "Les tickets seront disponibles à l’ouverture.", { ...TX, max: 200, avance: true }),

  "impression.largeur": imp.choix("Largeur du papier", "80", [["80", "80 mm"], ["58", "58 mm"]]),
  "impression.logo": imp.oui("Logo", false, { section: "Sur le ticket" }),
  "impression.attente": imp.oui("Nombre de personnes avant", true, { section: "Sur le ticket" }),
  "impression.etapes": imp.oui("Étapes du parcours", true, { section: "Sur le ticket" }),
  "impression.pieces": imp.oui("Pièces à préparer", true, { section: "Sur le ticket" }),
  "impression.priorite": imp.oui("Priorité", true, { section: "Sur le ticket" }),
  "impression.qr": imp.oui("QR code de suivi", true, { section: "Sur le ticket" }),
  "impression.date": imp.oui("Date et heure", true, { section: "Sur le ticket" }),
  "impression.titrePieces": imp.texte("Titre des pièces", "À préparer", TX),
  "impression.suivez": imp.texte("Sous le QR code", "Suivez votre tour sur votre téléphone", TX),
  "impression.message": imp.texte("Message en bas", "", { ...TX, max: 300, long: true }),

  "ecran.attente": ecr.oui("Temps d’attente par service", true, { section: "À l’écran" }),
  "ecran.qr": ecr.oui("QR code pour prendre un ticket", true, { section: "À l’écran" }),
  "ecran.horloge": ecr.oui("Horloge", true, { section: "À l’écran" }),
  "ecran.appels": ecr.nombre("Appels précédents affichés", 4, 0, 8, { section: "À l’écran" }),
  "ecran.messages": ecr.lignes("Messages en bas de l’écran", ["Merci de préparer vos pièces avant votre tour."], 0, 10, 160, { section: "À l’écran", aide: "Un par ligne. S’il y en a plusieurs, ils se suivent." }),
  "ecran.duree": ecr.nombre("Durée de chaque message", 10, 3, 120, { section: "À l’écran", unite: "secondes" }),
  "ecran.carillon": ecr.oui("Carillon à chaque appel", true, { section: "Son" }),
  "ecran.voix": ecr.oui("Annonce vocale", true, { section: "Son" }),
  "ecran.annonce": ecr.texte("Phrase annoncée", "Ticket {numero}. {guichet}.", { section: "Son", vars: ["numero", "guichet"], requis: true, max: 200 }),
  "ecran.repetitions": ecr.nombre("Nombre de fois", 1, 1, 3, { section: "Son" }),
  "ecran.vitesse": ecr.choix("Vitesse de la voix", "0.88", VITESSES, { section: "Son" }),
  "ecran.bienvenue": ecr.texte("Avant le premier appel", "Bienvenue", TX),
  "ecran.titreAttente": ecr.texte("Titre des temps d’attente", "Temps d’attente", TX),
  "ecran.invitation": ecr.texte("À côté du QR code", "Prenez votre ticket avec votre téléphone", TX),

  "notif.approche": not.nombre("Prévenir quand il reste", 2, 0, 20, { unite: "personnes ou moins", aide: "0 : prévenir seulement à l’appel." }),
  "notif.appelTitre": not.texte("Titre de l’appel", "C’est votre tour : {numero}", { ...TX, vars: ["numero"], requis: true }),
  "notif.appelTexte": not.texte("Texte de l’appel", "Allez maintenant à : {guichet}.", { ...TX, vars: ["guichet"], requis: true }),
  "notif.approcheTitre": not.texte("Titre de l’approche", "{numero} : votre tour approche", { ...TX, vars: ["numero"], requis: true }),
  "notif.approcheTexte": not.texte("Texte de l’approche", "Personnes avant vous : {n}. Revenez à proximité.", { ...TX, vars: ["n"], requis: true }),
  "notif.bouton": not.texte("Bouton d’activation", "Me prévenir quand c’est mon tour", { ...TX, requis: true }),
  "notif.sousBouton": not.texte("Sous le bouton", "Même si votre téléphone est verrouillé.", { ...TX, max: 200 }),
  "notif.actif": not.texte("Une fois activé", "Vous serez prévenu, même téléphone verrouillé.", { ...TX, max: 200 }),
  "notif.refus": not.texte("Si le téléphone bloque", "Les notifications sont bloquées sur ce téléphone. Gardez cette page ouverte pour être appelé.", { ...TX, max: 200, avance: true }),
  "notif.erreur": not.texte("Si l’activation échoue", "L’activation n’a pas marché. Réessayez, ou gardez cette page ouverte.", { ...TX, max: 200, avance: true }),
  "notif.iphone": not.texte("Explication pour iPhone", "Sur iPhone : touchez Partager, puis « Sur l’écran d’accueil », et ouvrez cette page depuis la nouvelle icône.", { ...TX, max: 300, long: true, avance: true }),

  "agent.enchainer": gui.choix("À la fin d’un passage", "choix", [["choix", "L’agent choisit d’appeler le suivant ou non"], ["auto", "Le suivant est toujours appelé"], ["manuel", "Le suivant n’est jamais appelé tout seul"]]),
  "agent.rappel": gui.oui("Rappeler une personne", true, { section: "Les agents peuvent" }),
  "agent.pause": gui.oui("Faire une pause", true, { section: "Les agents peuvent" }),
  "agent.transfert": gui.oui("Transférer vers un autre service", true, { section: "Les agents peuvent" }),
  "agent.ticket": gui.oui("Donner un ticket à quelqu’un", true, { section: "Les agents peuvent" }),
  "agent.rdv": gui.oui("Prendre un rendez-vous pour quelqu’un", true, { section: "Les agents peuvent" }),
  "agent.file": gui.nombre("Tickets montrés dans la file de l’agent", 8, 0, 30, { avance: true }),

  "horaire.dernier": { ...hor.nombre("Arrêter les tickets avant la fermeture", 0, 0, 240, { unite: "minutes", aide: "0 : jusqu’à la fermeture." }), org: undefined },
  "horaire.feries": hor.dates("Jours fériés communs", [], { aide: "Une date par ligne. JJ/MM revient chaque année, JJ/MM/AAAA ne vaut qu’une fois." }),

  "apparence.couleur": app.couleur("Couleur principale", "#00664a", { aide: "Le texte passe en noir ou en blanc pour rester lisible." }),
  "apparence.accent": app.couleur("Couleur des appels", "#ff8a1f", { aide: "Fond de l’écran quand un numéro est appelé." }),
  "apparence.motif": app.choix("Bande décorative", "tisse", [["tisse", "Motif tissé"], ["uni", "Bande unie"], ["aucun", "Aucune"]]),
  "apparence.police": app.choix("Écriture", "montour", [["montour", "Sansation et Kumbh Sans, celles de MonTour"], ["kumbh", "Kumbh Sans partout"], ["sansation", "Sansation partout"], ["atkinson", "Atkinson, dessinée pour les malvoyants"], ["noto", "Noto Sans, adaptée aux langues africaines"], ["systeme", "Celle de l’appareil"]]),

  "stats.periodes": sta.nombres("Périodes proposées, en jours", [7, 30, 90], 1, 366, 5, { aide: "Séparées par des virgules. « Aujourd’hui » est toujours proposé." }),
  "stats.objectif": sta.nombre("Objectif d’attente", 0, 0, 240, { unite: "minutes", aide: "Affiche la part des personnes reçues à temps. 0 : pas d’objectif." }),
  "stats.heures": sta.oui("Heures de pointe", true, { section: "Blocs affichés" }),
  "stats.evolution": sta.oui("Évolution dans le temps", true, { section: "Blocs affichés" }),
  "stats.avis": sta.oui("Avis", true, { section: "Blocs affichés" }),
  "stats.rdv": sta.oui("Rendez-vous", true, { section: "Blocs affichés", aide: "Seulement si le module est ouvert." }),
  "stats.details": sta.oui("Tableaux par site, service et guichet", true, { section: "Blocs affichés" }),

  "droits.demarches": dro.oui("Démarches", true),
  "droits.services": dro.oui("Services", true),
  "droits.guichets": dro.oui("Guichets", true),
  "droits.equipe": dro.oui("Équipe", true),
  "droits.bornes": dro.oui("Bornes", true),
  "droits.horaires": dro.oui("Site et horaires", true),
  "droits.reglages": dro.oui("Réglages propres au site", true),
  "droits.statistiques": dro.oui("Voir les statistiques", true),

  "securite.session": sec.nombre("Durée d’une connexion", 12, 1, 24, { unite: "heures" }),
  "securite.motdepasse": sec.nombre("Longueur minimale des mots de passe", 10, 10, 64, { unite: "caractères" }),
};

export type Cle = keyof typeof DEFINITIONS;
export type Options = { [K in Cle]: ValeurDe<(typeof DEFINITIONS)[K]> };
export type CleTexte = { [K in Cle]: (typeof DEFINITIONS)[K] extends { type: "texte" } ? K : never }[Cle];
export const CATALOGUE = DEFINITIONS as unknown as Record<Cle, Def>;
export const CLES = Object.keys(DEFINITIONS) as Cle[];
export type Brut = Record<string, unknown>;

/* ---------- Réglages de la plateforme ---------- */

const pla = groupe("plateforme");
const PG = { section: "Page de présentation" }, CO = { section: "Vos contacts" };
const LISTE = "Une ligne par point. Vide : la colonne disparaît.";
const PLATEFORME_DEF = {
  "nom": pla.texte("Nom du produit", "MonTour", { max: 40, requis: true }),
  "titre": pla.texte("Titre", "Votre tour arrive. Pas besoin de faire la queue.", { ...PG, requis: true }),
  "accroche": pla.texte("Sous le titre", "Prenez votre ticket sur votre téléphone, suivez l’attente, et venez quand votre numéro approche.", { ...PG, max: 240, long: true }),
  "comment": pla.texte("Comment prendre un ticket", "Scannez le QR code affiché dans votre établissement, ou ouvrez l’adresse qu’il vous a donnée.", { ...PG, max: 240, long: true }),
  "etapes": pla.lignes("Comment ça marche", [
    "Voyez l’attente | Avant de vous déplacer, vous connaissez le temps d’attente et les pièces à apporter.",
    "Prenez votre ticket | Sur votre téléphone, à la borne ou à l’accueil. Aucune application à installer.",
    "Venez à votre tour | Votre téléphone vous prévient quand votre numéro approche.",
  ], 0, 4, 200, { ...PG, aide: "Une étape par ligne : titre | explication." }),
  "usagers": pla.lignes("Pour les usagers", ["Ticket et rendez-vous sans donner son nom", "Notification à l’approche de son tour", "Liste des pièces à apporter", "Ticket papier pour qui n’a pas de téléphone"], 0, 8, 120, { ...PG, aide: LISTE }),
  "agents": pla.lignes("Pour les agents", ["Appeler le suivant d’un seul geste", "Transférer vers un autre service", "Femmes enceintes, personnes âgées ou handicapées reçues plus tôt", "Rendez-vous du jour sous les yeux"], 0, 8, 120, { ...PG, aide: LISTE }),
  "direction": pla.lignes("Pour l’administration", ["Démarches, horaires, textes et couleurs réglés sans informaticien", "Attente et heures de pointe mesurées", "Plusieurs sites, plusieurs langues", "Écran TV avec annonce vocale"], 0, 8, 120, { ...PG, aide: LISTE }),
  "contact.titre": pla.texte("Titre", "Un projet pour votre établissement ? Parlons-en.", { ...CO, requis: true }),
  "contact.texte": pla.texte("Texte", "Une question, une démonstration ou une idée : appelez-moi ou écrivez-moi.", { ...CO, max: 300, long: true }),
  "contact.nom": pla.texte("Nom affiché", "Christ-Trésor Marshall N’Guessan", CO),
  "contact.telephone": pla.texte("Téléphone", "+225 07 88 20 78 18", { ...CO, forme: "telephone", aide: "Un contact laissé vide n’est pas affiché." }),
  "contact.whatsapp": pla.texte("WhatsApp", "+225 07 88 20 78 18", { ...CO, forme: "telephone" }),
  "contact.courriel": pla.texte("E-mail", "marshallchrist@yahoo.com", { ...CO, forme: "courriel" }),
  "contact.linkedin": pla.texte("LinkedIn", "https://www.linkedin.com/in/christ-tr%C3%A9sor-marshall-n-guessan-655b0a3a9/", { ...CO, max: 200, forme: "lien" }),
  "contact.github": pla.texte("GitHub", "https://github.com/mmct13", { ...CO, max: 200, forme: "lien" }),
  "fuseau": pla.choix("Fuseau horaire", "Africa/Abidjan", [["Africa/Abidjan", "Abidjan, Dakar, Bamako (UTC)"], ["Africa/Lagos", "Lagos, Cotonou, Douala (UTC+1)"], ["Africa/Casablanca", "Casablanca"], ["Europe/Paris", "Paris"], ["Africa/Kinshasa", "Kinshasa (UTC+1)"], ["Africa/Nairobi", "Nairobi (UTC+3)"]], { aide: "À choisir avant l’ouverture : le jour des tickets en dépend.", section: "Fonctionnement" }),
  "conservation": pla.nombre("Conserver les tickets", 0, 0, 3650, { section: "Fonctionnement", unite: "jours", aide: "0 : sans limite. Les plus anciens sont effacés définitivement, statistiques comprises." }),
  "raz": pla.nombre("Heure de remise à zéro de la démonstration", 3, 0, 23, { section: "Fonctionnement", unite: "h" }),
};
export type ClePlateforme = keyof typeof PLATEFORME_DEF;
export type Plateforme = { [K in ClePlateforme]: ValeurDe<(typeof PLATEFORME_DEF)[K]> };
export const PLATEFORME = PLATEFORME_DEF as unknown as Record<ClePlateforme, Def>;

/* ---------- Lecture et vérification ---------- */

const DATE = /^(?:(\d{4})-)?(\d\d)-(\d\d)$/;
export function dateValide(d: string) {
  const m = DATE.exec(d);
  if (!m) return false;
  const iso = `${m[1] ?? "2024"}-${m[2]}-${m[3]}`, x = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === iso;
}

/** Renvoie un message si la valeur n'est pas acceptable, sinon null. */
export function refuser(d: Def, v: unknown): string | null {
  const nom = `« ${d.libelle} »`;
  switch (d.type) {
    case "oui": return typeof v === "boolean" ? null : `${nom} : réponse inattendue.`;
    case "nombre": return Number.isInteger(v) && (v as number) >= d.min && (v as number) <= d.max ? null : `${nom} doit être un nombre entre ${d.min} et ${d.max}.`;
    case "choix": return d.options.some(([o]) => o === v) ? null : `${nom} : choisissez une des valeurs proposées.`;
    case "couleur": return typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? null : `${nom} : couleur non valide.`;
    case "texte": {
      if (typeof v !== "string") return `${nom} : texte attendu.`;
      if (v.length > d.max) return `${nom} dépasse ${d.max} caractères.`;
      if (d.requis && !v.trim()) return `${nom} ne peut pas être vide.`;
      if (v && d.forme && !FORMES[d.forme][0].test(v)) return `${nom} ${FORMES[d.forme][1]}.`;
      const manque = v && d.vars?.find((x) => !v.includes(`{${x}}`));
      return manque ? `${nom} doit contenir {${manque}}.` : null;
    }
    case "lignes": {
      if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || !x.trim())) return `${nom} : une réponse par ligne.`;
      if (v.length < d.min || v.length > d.max) return `${nom} : entre ${d.min} et ${d.max} lignes.`;
      if (new Set(v).size !== v.length) return `${nom} : deux lignes sont identiques.`;
      return v.some((x) => x.length > d.long) ? `${nom} : ${d.long} caractères maximum par ligne.` : null;
    }
    case "nombres": return Array.isArray(v) && v.length > 0 && v.length <= d.combien && new Set(v).size === v.length && v.every((x) => Number.isInteger(x) && x >= d.min && x <= d.max)
      ? null : `${nom} : de 1 à ${d.combien} nombres différents, entre ${d.min} et ${d.max}.`;
    case "dates": {
      if (!Array.isArray(v) || v.length > 200) return `${nom} : une date par ligne.`;
      const f = v.find((x) => typeof x !== "string" || !dateValide(x));
      return f === undefined ? null : `${nom} : « ${String(f)} » n’est pas une date valide. Écrivez JJ/MM ou JJ/MM/AAAA.`;
    }
    case "priorites": {
      if (!Array.isArray(v) || v.length > 20) return `${nom} : 20 au maximum.`;
      const vues = new Set<string>();
      for (const p of v as Priorite[]) {
        if (!p || typeof p.libelle !== "string" || !p.libelle.trim() || p.libelle.length > 80 || !Number.isInteger(p.avance) || p.avance < 1 || p.avance > 240)
          return `Priorité « ${p?.libelle ?? ""} » : un nom, et entre 1 et 240 minutes.`;
        if (!p.cle || vues.has(p.cle)) return `La priorité « ${p.libelle} » est en double ou illisible.`;
        vues.add(p.cle);
      }
      return null;
    }
  }
}

function completer<K extends string>(defs: Record<K, Def>, couches: Brut[]) {
  const r = {} as Record<K, unknown>;
  for (const cle of Object.keys(defs) as K[]) {
    const v = couches.findLast((c) => cle in c && !refuser(defs[cle], c[cle]))?.[cle];
    r[cle] = v === undefined ? defs[cle].defaut : v;
  }
  return r;
}
/** Couches de la plus générale à la plus précise. Une valeur devenue invalide est ignorée. */
export const resoudre = (...couches: Brut[]) => completer(CATALOGUE, couches) as Options;
export const resoudrePlateforme = (b: Brut) => completer(PLATEFORME, [b]) as Plateforme;

export const memeValeur = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Ne garde que ce qui diffère de la valeur héritée : revenir à l'origine, c'est ne rien enregistrer. */
export function differences(voulu: Brut, herite: Brut) {
  return Object.fromEntries(Object.entries(voulu).filter(([c, v]) => !memeValeur(v, herite[c])));
}
