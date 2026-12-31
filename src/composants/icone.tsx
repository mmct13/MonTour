import type { IconType } from "react-icons";
import {
  LuBaby, LuBanknote, LuBookOpen, LuBriefcase, LuCalendar, LuCar, LuFileText, LuFlaskConical, LuGraduationCap, LuHeart, LuHouse, LuIdCard,
  LuInfo, LuMail, LuPackage, LuPhone, LuPill, LuPlane, LuReceipt, LuScale, LuShield, LuStamp, LuStethoscope, LuTractor, LuUsers,
} from "react-icons/lu";

export const ICONES: Record<string, [string, IconType]> = {
  document: ["Document", LuFileText], identite: ["Carte d’identité", LuIdCard], tampon: ["Tampon", LuStamp], naissance: ["Naissance", LuBaby],
  mariage: ["Mariage", LuHeart], famille: ["Famille", LuUsers], sante: ["Santé", LuStethoscope], medicament: ["Médicament", LuPill],
  analyse: ["Analyses", LuFlaskConical], argent: ["Argent", LuBanknote], facture: ["Facture, reçu", LuReceipt], info: ["Renseignement", LuInfo],
  calendrier: ["Rendez-vous", LuCalendar], maison: ["Logement", LuHouse], voiture: ["Véhicule", LuCar], ecole: ["École", LuGraduationCap],
  travail: ["Travail", LuBriefcase], justice: ["Justice", LuScale], securite: ["Sécurité", LuShield], telephone: ["Téléphone", LuPhone],
  courrier: ["Courrier", LuMail], colis: ["Colis", LuPackage], voyage: ["Voyage", LuPlane], agriculture: ["Agriculture", LuTractor], livre: ["Livre", LuBookOpen],
};

export function Icone({ nom, className }: { nom: string; className?: string }) {
  const I = ICONES[nom]?.[1];
  return I ? <I aria-hidden className={className} /> : null;
}
