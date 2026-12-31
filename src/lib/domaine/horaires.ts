/** Clés "1" (lundi) à "7" (dimanche) ; chaque jour contient des plages [début, fin] au format HH:MM. */
export type Horaires = Record<string, [string, string][]>;

export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const FUSEAU = "Africa/Abidjan";

export function maintenantAbidjan(d = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSEAU, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  const jour = `${p.year}-${p.month}-${p.day}`;
  const semaine = new Date(`${jour}T00:00:00Z`).getUTCDay() || 7;
  return { jour, heure: `${p.hour}:${p.minute}`, semaine };
}

export type Ouverture = { ouvert: boolean; texte: string };

const lire = (h: string) => h.replace(/^0/, "").replace(":", " h ").replace(" h 00", " h");

export function ouverture(horaires: Horaires, fermetures: string[], d = new Date()): Ouverture {
  const { jour, heure, semaine } = maintenantAbidjan(d);
  if (!fermetures.includes(jour)) {
    const plages = horaires[semaine] ?? [];
    const actuelle = plages.find(([a, b]) => heure >= a && heure < b);
    if (actuelle) return { ouvert: true, texte: `Ouvert jusqu’à ${lire(actuelle[1])}` };
    const suivante = plages.find(([a]) => heure < a);
    if (suivante) return { ouvert: false, texte: `Fermé, ouvre à ${lire(suivante[0])}` };
  }
  for (let i = 1; i <= 14; i++) {
    const autre = maintenantAbidjan(new Date(d.getTime() + i * 86_400_000));
    const premiere = horaires[autre.semaine]?.[0];
    if (premiere && !fermetures.includes(autre.jour)) {
      const quand = i === 1 ? "demain" : JOURS[autre.semaine - 1]!.toLowerCase();
      return { ouvert: false, texte: `Fermé, ouvre ${quand} à ${lire(premiere[0])}` };
    }
  }
  return { ouvert: false, texte: "Fermé" };
}

export const heureLocale = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" }).format(d);
