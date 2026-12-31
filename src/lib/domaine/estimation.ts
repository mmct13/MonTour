/** Prévision d'attente : on déroule la file comme le feraient les guichets réellement ouverts. */

export type Poste = { libreDans: number; services: number[] };
export type EnFile = { cle: string; service: number; duree: number };

/**
 * `file` est déjà dans l'ordre de passage. Renvoie, pour chaque clé, les minutes d'attente estimées,
 * ou null si aucun guichet ouvert ne traite le service.
 */
export function estimer(postes: Poste[], file: EnFile[]): Map<string, number | null> {
  const libres = postes.map((p) => ({ ...p }));
  const resultat = new Map<string, number | null>();
  for (const t of file) {
    let choisi: Poste | undefined;
    for (const p of libres) {
      if (p.services.includes(t.service) && (!choisi || p.libreDans < choisi.libreDans)) choisi = p;
    }
    if (!choisi) {
      resultat.set(t.cle, null);
      continue;
    }
    resultat.set(t.cle, choisi.libreDans);
    choisi.libreDans += t.duree;
  }
  return resultat;
}

/** Une fourchette honnête plutôt qu'une fausse précision. */
export function direAttente(minutes: number | null): string {
  if (minutes === null) return "Aucun guichet ouvert";
  if (minutes < 3) return "Moins de 5 min";
  if (minutes < 60) {
    const bas = Math.max(5, Math.floor((minutes * 0.85) / 5) * 5);
    const haut = Math.max(bas + 5, Math.ceil((minutes * 1.2) / 5) * 5);
    return `${bas} à ${haut} min`;
  }
  const quarts = Math.round(minutes / 15);
  const h = Math.floor(quarts / 4);
  const m = (quarts % 4) * 15;
  return `Environ ${h} h${m ? ` ${m}` : ""}`;
}
