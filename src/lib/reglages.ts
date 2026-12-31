import type { Brut } from "./catalogue.ts";
import type { Horaires } from "./domaine/horaires.ts";

export type ChampDemande = { libelle: string; requis: boolean };
export type DemarcheModele = {
  nom: string; description: string; pieces: string[]; etapes: string[];
  icone?: string; prix?: string; horaires?: Horaires | null; champs?: ChampDemande[]; borne?: boolean; limite?: number | null; rdv?: boolean;
};
/** Contenu d'un type d'établissement. `reglages` ne contient que ce qui diffère du catalogue. */
export type Modele = {
  reglages: Brut;
  horaires: Horaires;
  rdvHoraires?: Horaires | null;
  services: { nom: string; lettre: string; duree: number; rdv?: number | null }[];
  demarches: DemarcheModele[];
  guichets: string[];
};

const semaine = (plages: [string, string][], jours = [1, 2, 3, 4, 5]): Horaires =>
  Object.fromEntries(jours.map((j) => [String(j), plages]));

/**
 * Types livrés à la première installation. Ils sont copiés en base : ensuite, tout se règle dans l'interface.
 * Les pièces à fournir sont des exemples à faire valider par chaque administration.
 */
export const TYPES_LIVRES: { nom: string; description: string; modele: Modele }[] = [
  {
    nom: "Mairie",
    description: "État civil, légalisation, certificats. Une étape par démarche.",
    modele: {
      reglages: {},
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
        "mot.usager": "patient", "mot.usagers": "patients", "mot.guichet": "box ou guichet", "apparence.couleur": "#0b5c7a",
        "accueil.important": "En cas d’urgence, ne prenez pas de ticket : allez directement aux urgences.",
        "ecran.messages": ["En cas d’urgence, signalez-vous immédiatement au personnel."],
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
      reglages: { "mot.usager": "contribuable", "mot.usagers": "contribuables", "mot.guichet": "bureau", "apparence.couleur": "#1f3f77" },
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
