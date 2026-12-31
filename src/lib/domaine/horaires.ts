/** Clés "1" (lundi) à "7" (dimanche) ; chaque jour contient des plages [début, fin] au format HH:MM. */
export type Horaires = Record<string, [string, string][]>;

export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
export const PLAGES_MAX = 6;

/** Réglé dans la plateforme. Partagé entre tous les modules du serveur. */
const g = globalThis as unknown as { __fuseau?: string };
export const fuseau = () => g.__fuseau ?? "Africa/Abidjan";
export const definirFuseau = (f: string) => { g.__fuseau = f; };

export function maintenant(d = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: fuseau(), hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  const jour = `${p.year}-${p.month}-${p.day}`;
  const semaine = new Date(`${jour}T00:00:00Z`).getUTCDay() || 7;
  return { jour, heure: `${p.hour}:${p.minute}`, semaine };
}

type CleHoraire = "horaire.ouvert" | "horaire.fini" | "horaire.a" | "horaire.demain" | "horaire.jour" | "horaire.ferme" | "horaire.toujours";
/** `tickets` : distribution ouverte. La phrase est composée par la voix de l'établissement. */
export type Ouverture = { tickets: boolean; cle: CleHoraire; vars: Record<string, string>; jour?: number };

export const direHeure = (h: string) => h.replace(/^0/, "").replace(":", " h ").replace(" h 00", " h");
export const enMinutes = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

export const estFerme = (fermetures: string[], jour: string) => fermetures.includes(jour) || fermetures.includes(jour.slice(5));

/** `fermetures` : AAAA-MM-JJ, ou MM-JJ pour une date qui revient chaque année. `dernier` : minutes sans ticket avant la fermeture du soir. */
export function ouverture(horaires: Horaires, fermetures: string[], dernier = 0, d = new Date()): Ouverture {
  const ferme = (jour: string) => estFerme(fermetures, jour);
  const { jour, heure, semaine } = maintenant(d);
  if (!ferme(jour)) {
    const plages = horaires[semaine] ?? [];
    const actuelle = plages.find(([a, b]) => heure >= a && heure < b);
    if (actuelle) {
      const fini = actuelle === plages.at(-1) && enMinutes(heure) >= enMinutes(actuelle[1]) - dernier;
      return { tickets: !fini, cle: fini ? "horaire.fini" : "horaire.ouvert", vars: { heure: direHeure(actuelle[1]) } };
    }
    const suivante = plages.find(([a]) => heure < a);
    if (suivante) return { tickets: false, cle: "horaire.a", vars: { heure: direHeure(suivante[0]) } };
  }
  for (let i = 1; i <= 14; i++) {
    const autre = maintenant(new Date(d.getTime() + i * 86_400_000));
    const premiere = horaires[autre.semaine]?.[0];
    if (premiere && !ferme(autre.jour)) {
      const vars = { heure: direHeure(premiere[0]) };
      return i === 1 ? { tickets: false, cle: "horaire.demain", vars } : { tickets: false, cle: "horaire.jour", vars, jour: autre.semaine - 1 };
    }
  }
  return { tickets: false, cle: "horaire.ferme", vars: {} };
}

/** Vérifie des horaires saisis. Renvoie les horaires rangés, ou un message. */
export function verifierHoraires(v: unknown): Horaires | string {
  if (!v || typeof v !== "object") return "Les horaires sont illisibles.";
  const r: Horaires = {};
  for (const [i, jour] of JOURS.entries()) {
    const brut: unknown = (v as Record<string, unknown>)[String(i + 1)] ?? [];
    if (!Array.isArray(brut) || brut.length > PLAGES_MAX) return `${jour} : ${PLAGES_MAX} plages au maximum.`;
    const plages = (brut as unknown[]).map((x) => (Array.isArray(x) ? [String(x[0] ?? ""), String(x[1] ?? "")] : ["", ""]) as [string, string])
      .filter(([a, b]) => a || b).sort(([a], [b]) => a.localeCompare(b));
    for (const [n, [a, b]] of plages.entries()) {
      if (![a, b].every((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h)) || a >= b) return `${jour} : vérifiez les heures d’ouverture et de fermeture.`;
      if (n && a < plages[n - 1]![1]) return `${jour} : deux plages se chevauchent.`;
    }
    if (plages.length) r[String(i + 1)] = plages;
  }
  return r;
}

export const heureLocale = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau(), hour: "2-digit", minute: "2-digit" }).format(d);
