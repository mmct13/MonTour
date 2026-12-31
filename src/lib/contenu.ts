import type { DemarcheModele, Modele } from "./reglages.ts";
import { verifierHoraires } from "./domaine/horaires.ts";

type Contenu = Omit<Modele, "reglages">;
const texte = (v: unknown) => String(v ?? "").trim();
const liste = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]).filter((x) => x && typeof x === "object") : []);

/** Vérifie le contenu d'un type. Renvoie le contenu rangé, ou un message. */
export function verifierContenu(v: unknown): Contenu | string {
  const c = (v ?? {}) as Record<string, unknown>;
  const horaires = verifierHoraires(c.horaires ?? {});
  if (typeof horaires === "string") return horaires;

  const rdvHoraires = c.rdvHoraires ? verifierHoraires(c.rdvHoraires) : null;
  if (typeof rdvHoraires === "string") return `Rendez-vous, ${rdvHoraires}`;

  const services = liste(c.services).map((s) => ({ nom: texte(s.nom), lettre: texte(s.lettre).toUpperCase(), duree: Number(s.duree),
    rdv: Number.isInteger(s.rdv) && (s.rdv as number) >= 0 && (s.rdv as number) <= 500 ? (s.rdv as number) : null }));
  for (const s of services) {
    if (!s.nom || s.nom.length > 60) return "Chaque service a un nom de 60 caractères au maximum.";
    if (!/^[A-Z]$/.test(s.lettre)) return `Service « ${s.nom} » : choisissez une lettre entre A et Z.`;
    if (!Number.isInteger(s.duree) || s.duree < 1 || s.duree > 240) return `Service « ${s.nom} » : la durée doit être entre 1 et 240 minutes.`;
  }
  const lettres = new Set(services.map((s) => s.lettre));
  if (lettres.size !== services.length) return "Deux services ont la même lettre.";

  const demarches: DemarcheModele[] = [];
  for (const d of liste(c.demarches)) {
    const nom = texte(d.nom), description = texte(d.description), prix = texte(d.prix), icone = texte(d.icone);
    const etapes = Array.isArray(d.etapes) ? d.etapes.map(texte) : [];
    const pieces = Array.isArray(d.pieces) ? d.pieces.map(texte).filter(Boolean) : [];
    if (!nom || nom.length > 80) return "Chaque démarche a un nom de 80 caractères au maximum.";
    if (description.length > 200 || prix.length > 60 || icone.length > 20 || pieces.join("\n").length > 2000) return `Démarche « ${nom} » : un texte est trop long.`;
    if (!etapes.length || etapes.length > 8 || etapes.some((e) => !lettres.has(e))) return `Démarche « ${nom} » : choisissez entre 1 et 8 étapes parmi les services.`;
    const propres = d.horaires ? verifierHoraires(d.horaires) : null;
    if (typeof propres === "string") return `Démarche « ${nom} » : ${propres}`;
    const limite = Number.isInteger(d.limite) && (d.limite as number) > 0 ? (d.limite as number) : null;
    demarches.push({
      nom, description, pieces, etapes, icone, prix, horaires: propres, limite, borne: d.borne !== false, rdv: d.rdv !== false,
      champs: liste(d.champs).slice(0, 5).map((x) => ({ libelle: texte(x.libelle).slice(0, 60), requis: x.requis === true })).filter((x) => x.libelle),
    });
  }
  const guichets = Array.isArray(c.guichets) ? c.guichets.map(texte).filter(Boolean) : [];
  if (guichets.some((g) => g.length > 30)) return "Un nom de guichet dépasse 30 caractères.";
  if (new Set(guichets).size !== guichets.length) return "Deux guichets ont le même nom.";
  if (services.length > 26 || demarches.length > 100 || guichets.length > 200) return "Ce type contient trop d’éléments.";
  return { horaires, rdvHoraires, services, demarches, guichets };
}
