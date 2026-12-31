export function slugifier(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

/** « A012 » devient « A, 12 » pour être prononcé clairement. */
export function epeler(numero: string) {
  const m = /^([A-Z]?)[- ]?(\d+)$/.exec(numero);
  return m ? [m[1], Number(m[2])].filter((x) => x !== "").join(", ") : numero;
}

export function composerAnnonce(modele: string, numero: string, guichet: string) {
  return modele.replaceAll("{numero}", epeler(numero)).replaceAll("{guichet}", guichet);
}

/** Texte noir ou blanc selon ce qui contraste le mieux avec la couleur (formule WCAG). */
export function encreSur(hex: string) {
  const l = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * l[0]! + 0.7152 * l[1]! + 0.0722 * l[2]!;
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.056 ? "#ffffff" : "#0f211a";
}

export const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

/** Numéro imprimé sur le ticket, selon le format choisi. */
export function formerNumero(o: { "numero.lettre": boolean; "numero.separateur": string; "numero.chiffres": number }, lettre: string, n: number) {
  return (o["numero.lettre"] ? lettre + o["numero.separateur"] : "") + String(n).padStart(o["numero.chiffres"], "0");
}
