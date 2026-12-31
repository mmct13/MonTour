import { enMinutes, estFerme, type Horaires } from "./horaires.ts";

type Plage = [string, string];
const deux = (n: number) => String(n).padStart(2, "0");
const enHeure = (m: number) => `${deux(Math.floor(m / 60))}:${deux(m % 60)}`;

/** Les moments communs à deux listes de plages. */
function croiser(a: Plage[], b: Plage[]): Plage[] {
  return a.flatMap(([d1, f1]) => b.flatMap(([d2, f2]): Plage[] => {
    const d = d1 > d2 ? d1 : d2, f = f1 < f2 ? f1 : f2;
    return d < f ? [[d, f]] : [];
  })).sort(([x], [y]) => x.localeCompare(y));
}

export const semaineDe = (jour: string) => new Date(`${jour}T00:00:00Z`).getUTCDay() || 7;
export const jourPlus = (jour: string, n: number) => new Date(Date.parse(`${jour}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export type ReglesCreneaux = {
  site: Horaires;
  /** Heures ouvertes aux rendez-vous, ou null pour toutes celles du site. */ rdv: Horaires | null;
  /** Horaires propres à la démarche, ou null. */ demarche: Horaires | null;
  fermetures: string[]; duree: number;
};

/** Heures de début des créneaux d'un jour. Tous les services d'un site partagent la même grille. */
export function creneauxDuJour(jour: string, { site, rdv, demarche, fermetures, duree }: ReglesCreneaux): string[] {
  if (estFerme(fermetures, jour)) return [];
  const j = semaineDe(jour), ouvert = site[j] ?? [];
  const plages = rdv ? croiser(ouvert, rdv[j] ?? []) : ouvert;
  const r: string[] = [];
  for (const [a, b] of plages) {
    for (let m = enMinutes(a); m + duree <= enMinutes(b); m += duree) {
      const de = enHeure(m), fin = enHeure(m + duree);
      if (!demarche || (demarche[j] ?? []).some(([x, y]) => de >= x && fin <= y)) r.push(de);
    }
  }
  return r;
}

type Agent = { services: number[] };
/**
 * Personnes sur rendez-vous qu'un service peut recevoir pendant un créneau.
 * Un agent qui tient plusieurs services partage son temps entre eux.
 */
export function placesParService(services: { id: number; duree: number; places: number | null }[], agents: Agent[], guichets: number, duree: number, part: number) {
  return new Map(services.map((s) => {
    if (s.places !== null) return [s.id, s.places];
    const presents = Math.min(guichets, agents.reduce((n, a) => n + (a.services.includes(s.id) ? 1 / a.services.length : 0), 0));
    return [s.id, Math.max(1, Math.floor(((presents * duree) / s.duree) * (part / 100) + 1e-9))];
  }));
}

export type Pris = { heure: string; etapes: number[] };
/** Places restantes à une heure : celles de l'étape la plus chargée du parcours. */
export function placesLibres(heure: string, duree: number, etapes: number[], capacite: Map<number, number>, pris: Pris[]) {
  const de = enMinutes(heure);
  const voisins = pris.filter((p) => { const m = enMinutes(p.heure); return m >= de && m < de + duree; });
  return Math.min(...etapes.map((e) => (capacite.get(e) ?? 0) - voisins.filter((p) => p.etapes.includes(e)).length));
}

/** Code lisible au téléphone comme à la borne : « 482 109 ». */
export const direCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

const ics = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
const instant = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");
/** Coupe à 75 octets au plus, comme l'exige le format, sans couper une lettre accentuée. */
function plier(ligne: string) {
  let r = "", n = 0;
  for (const c of ligne) {
    const o = Buffer.byteLength(c);
    if (n + o > 73) { r += "\r\n "; n = 1; }
    r += c;
    n += o;
  }
  return r;
}

export function fichierAgenda(e: { uid: string; debut: Date; minutes: number; titre: string; lieu: string; texte: string; lien: string; rappel: number }) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mon Tour//Rendez-vous//FR", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.uid}`, `DTSTAMP:${instant(new Date())}`, `DTSTART:${instant(e.debut)}`, `DTEND:${instant(new Date(e.debut.getTime() + e.minutes * 60_000))}`,
    `SUMMARY:${ics(e.titre)}`, `LOCATION:${ics(e.lieu)}`, `DESCRIPTION:${ics(e.texte)}`, `URL:${e.lien}`,
    ...(e.rappel ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${ics(e.titre)}`, `TRIGGER:-PT${e.rappel}H`, "END:VALARM"] : []),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(plier).join("\r\n");
}
