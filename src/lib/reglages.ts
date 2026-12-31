import type { Horaires } from "./domaine/horaires.ts";

export type Priorite = { cle: string; libelle: string; avance: number };

export type Reglages = {
  vocabulaire: { usager: string; usagers: string; guichet: string };
  apparence: { couleur: string };
  priorites: Priorite[];
  fonctionnement: {
    /** Secondes d'attente avant que l'agent puisse déclarer un ticket absent. */
    delaiAbsent: number;
    /** Minutes pendant lesquelles un absent peut reprendre sa place. 0 : jamais. */
    delaiRetour: number;
    /** Accepter des tickets même quand le site est fermé. */
    horsHoraires: boolean;
    /** Demander un avis après le passage. Absent des réglages antérieurs : actif. */
    avis?: boolean;
  };
  messages: { accueil: string; ecran: string; annonce: string };
};

export type Modele = {
  reglages: Reglages;
  horaires: Horaires;
  services: { nom: string; lettre: string; duree: number }[];
  demarches: { nom: string; description: string; pieces: string[]; etapes: string[] }[];
  guichets: string[];
};

const semaine = (plages: [string, string][], jours = [1, 2, 3, 4, 5]): Horaires =>
  Object.fromEntries(jours.map((j) => [String(j), plages]));

const PRIORITES: Priorite[] = [
  { cle: "enceinte", libelle: "Femme enceinte ou avec un nourrisson", avance: 45 },
  { cle: "handicap", libelle: "Personne en situation de handicap", avance: 45 },
  { cle: "age", libelle: "Personne âgée", avance: 30 },
];

const ANNONCE = "Ticket {numero}. {guichet}.";

export const REGLAGES_VIERGES: Reglages = {
  vocabulaire: { usager: "usager", usagers: "usagers", guichet: "guichet" },
  apparence: { couleur: "#00664A" },
  priorites: PRIORITES,
  fonctionnement: { delaiAbsent: 60, delaiRetour: 20, horsHoraires: false },
  messages: { accueil: "", ecran: "Merci de préparer vos pièces avant votre tour.", annonce: ANNONCE },
};

/**
 * Types livrés à la première installation. Ils sont copiés en base : ensuite, tout se règle dans l'interface.
 * Les pièces à fournir sont des exemples à faire valider par chaque administration.
 */
export const TYPES_LIVRES: { nom: string; description: string; modele: Modele }[] = [
  {
    nom: "Mairie",
    description: "État civil, légalisation, certificats. Une étape par démarche.",
    modele: {
      reglages: REGLAGES_VIERGES,
      horaires: semaine([["07:30", "12:00"], ["13:00", "16:30"]]),
      services: [
        { nom: "État civil", lettre: "A", duree: 8 },
        { nom: "Légalisation", lettre: "B", duree: 4 },
        { nom: "Mariages", lettre: "C", duree: 20 },
      ],
      demarches: [
        { nom: "Extrait d’acte de naissance", description: "Obtenir une copie de l’extrait.", etapes: ["A"], pieces: ["Ancien extrait ou numéro de l’acte", "Pièce d’identité du demandeur"] },
        { nom: "Déclaration de naissance", description: "Déclarer un nouveau-né.", etapes: ["A"], pieces: ["Certificat médical de naissance", "Pièces d’identité des parents"] },
        { nom: "Légalisation de documents", description: "Certifier une copie ou une signature.", etapes: ["B"], pieces: ["Document original", "Copies à légaliser", "Pièce d’identité"] },
        { nom: "Dossier de mariage", description: "Retirer ou déposer un dossier.", etapes: ["C"], pieces: ["Extraits d’acte de naissance des futurs époux", "Pièces d’identité des futurs époux"] },
      ],
      guichets: ["Guichet 1", "Guichet 2", "Guichet 3"],
    },
  },
  {
    nom: "Hôpital",
    description: "Consultations avec parcours accueil, caisse, puis box.",
    modele: {
      reglages: {
        ...REGLAGES_VIERGES,
        vocabulaire: { usager: "patient", usagers: "patients", guichet: "box ou guichet" },
        apparence: { couleur: "#0B5C7A" },
        messages: {
          accueil: "En cas d’urgence, ne prenez pas de ticket : allez directement aux urgences.",
          ecran: "En cas d’urgence, signalez-vous immédiatement au personnel.",
          annonce: ANNONCE,
        },
      },
      horaires: semaine([["07:30", "17:00"]], [1, 2, 3, 4, 5, 6]),
      services: [
        { nom: "Accueil", lettre: "A", duree: 4 },
        { nom: "Caisse", lettre: "B", duree: 3 },
        { nom: "Médecine générale", lettre: "C", duree: 15 },
        { nom: "Laboratoire", lettre: "D", duree: 8 },
      ],
      demarches: [
        { nom: "Consultation générale", description: "Voir un médecin généraliste.", etapes: ["A", "B", "C"], pieces: ["Carnet de santé", "Carte d’assurance, si vous en avez une"] },
        { nom: "Analyses de laboratoire", description: "Faire une prise de sang ou un examen.", etapes: ["B", "D"], pieces: ["Bulletin d’examen signé par le médecin"] },
        { nom: "Renseignement ou rendez-vous", description: "Poser une question à l’accueil.", etapes: ["A"], pieces: [] },
      ],
      guichets: ["Accueil", "Caisse", "Box 1", "Box 2", "Prélèvements"],
    },
  },
  {
    nom: "Impôts",
    description: "Déclarations, paiements et attestations.",
    modele: {
      reglages: {
        ...REGLAGES_VIERGES,
        vocabulaire: { usager: "contribuable", usagers: "contribuables", guichet: "bureau" },
        apparence: { couleur: "#1F3F77" },
      },
      horaires: semaine([["07:30", "12:30"], ["13:30", "16:30"]]),
      services: [
        { nom: "Accueil et orientation", lettre: "A", duree: 5 },
        { nom: "Déclarations", lettre: "B", duree: 12 },
        { nom: "Paiements", lettre: "C", duree: 5 },
      ],
      demarches: [
        { nom: "Déposer une déclaration", description: "Entreprise ou particulier.", etapes: ["A", "B"], pieces: ["Numéro de compte contribuable", "Déclaration remplie"] },
        { nom: "Payer un impôt ou une taxe", description: "Régler un avis reçu.", etapes: ["C"], pieces: ["Avis d’imposition", "Moyen de paiement"] },
        { nom: "Demander une attestation", description: "Attestation fiscale.", etapes: ["B"], pieces: ["Numéro de compte contribuable", "Pièce d’identité"] },
      ],
      guichets: ["Bureau 1", "Bureau 2", "Bureau 3"],
    },
  },
];
