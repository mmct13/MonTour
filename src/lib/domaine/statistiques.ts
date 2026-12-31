import { pluriel } from "./texte.ts";

export const PERIODES = [
  { cle: "jour", libelle: "Aujourd’hui", jours: 0 },
  { cle: "7", libelle: "7 jours", jours: 7 },
  { cle: "30", libelle: "30 jours", jours: 30 },
  { cle: "90", libelle: "90 jours", jours: 90 },
] as const;
export type Periode = (typeof PERIODES)[number];
export const lirePeriode = (v: unknown): Periode => PERIODES.find((p) => p.cle === v) ?? PERIODES[1];

const decaler = (jour: string, n: number) => new Date(Date.parse(jour) + n * 86_400_000).toISOString().slice(0, 10);

/** Jours entiers seulement : la journée en cours fausserait les moyennes, elle a sa propre période. */
export function intervalle(p: Periode, aujourdhui: string) {
  if (!p.jours) return { de: aujourdhui, a: aujourdhui, avant: null };
  return { de: decaler(aujourdhui, -p.jours), a: decaler(aujourdhui, -1), avant: { de: decaler(aujourdhui, -2 * p.jours), a: decaler(aujourdhui, -p.jours - 1) } };
}

export function joursEntre(de: string, a: string) {
  const l: string[] = [];
  for (let j = de; j <= a; j = decaler(j, 1)) l.push(j);
  return l;
}

/** Lundi de la semaine. */
export const lundi = (jour: string) => decaler(jour, -((new Date(jour).getUTCDay() + 6) % 7));

export function direMinutes(m: number | null) {
  if (m === null) return "–";
  if (m < 1) return "< 1 min";
  const r = Math.round(m);
  return r < 60 ? `${r} min` : `${Math.floor(r / 60)} h ${String(r % 60).padStart(2, "0")}`;
}

export const pourcent = (part: number, total: number) => (total ? `${Math.round((part / total) * 100)} %` : "–");

/** Compare à la période précédente, ou null si la comparaison n'a pas de sens. */
export function direEcart(valeur: number | null, avant: number | null, jours: number, unite: "%" | "min") {
  if (valeur === null || !avant) return null;
  const e = Math.round(unite === "%" ? (valeur / avant - 1) * 100 : valeur - avant);
  const suite = `les ${jours} jours précédents`;
  return e === 0 ? `Comme ${suite}` : `${Math.abs(e)} ${unite} de ${e > 0 ? "plus" : "moins"} que ${suite}`;
}

/** Graduations rondes, de zéro jusqu'au-dessus du maximum. */
export function graduations(max: number) {
  if (max <= 0) return [0, 1];
  const brut = max / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = Math.max(1, [1, 2, 5, 10].map((x) => x * p).find((x) => x >= brut)!);
  return Array.from({ length: Math.ceil(max / pas) + 1 }, (_, i) => i * pas);
}

type Valeur = string | number | Date | null;
/** CSV pour Excel en français : point-virgule, virgule décimale, accents lisibles, aucune formule exécutable. */
export function versCsv(colonnes: string[], lignes: Valeur[][]) {
  const cellule = (v: Valeur) => {
    if (v === null) return "";
    if (typeof v === "number") return String(Math.round(v * 10) / 10).replace(".", ",");
    let s = v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : v;
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[";\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return "\uFEFF" + [colonnes, ...lignes].map((l) => l.map(cellule).join(";")).join("\r\n") + "\r\n";
}

export const direTickets = (n: number) => pluriel(Math.round(n * 10) / 10, "ticket").replace(".", ",");
