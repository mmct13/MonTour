"use client";

import { useEffect, useRef, useState } from "react";
import { composerAnnonce } from "@/lib/domaine/texte.ts";

type Appel = { numero: string; guichet: string; annonce: string };

/** `texte` null : carillon seul. */
function dire(texte: string | null, carillon = true, vitesse = 0.88) {
  return new Promise<void>((fin) => {
    const parler = () => {
      if (texte === null || !("speechSynthesis" in window)) return fin();
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = "fr-FR";
      u.rate = vitesse;
      const voix = speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
      if (voix) u.voice = voix;
      const secours = setTimeout(fin, 12_000);
      u.onend = u.onerror = () => { clearTimeout(secours); fin(); };
      speechSynthesis.speak(u);
    };
    if (!carillon) return parler();
    const son = new Audio("/call.mp3");
    const suite = setTimeout(parler, 1800);
    son.play().catch(() => { clearTimeout(suite); parler(); });
  });
}

/** Annonce chaque appel l'un après l'autre. Le navigateur exige un premier clic pour autoriser le son. */
export function Annonces({ appels, modele, carillon, fois, vitesse }: { appels: Appel[]; modele: string | null; carillon: boolean; fois: number; vitesse: number }) {
  const [actif, setActif] = useState(false);
  const faits = useRef<Set<string> | null>(null);
  const chaine = useRef(Promise.resolve());

  useEffect(() => {
    // Au chargement, les appels déjà affichés ne sont pas répétés.
    if (!faits.current) { faits.current = new Set(appels.map((a) => a.annonce)); return; }
    for (const a of [...appels].reverse()) {
      if (faits.current.has(a.annonce)) continue;
      faits.current.add(a.annonce);
      if (!actif) continue;
      const texte = modele && composerAnnonce(modele, a.numero, a.guichet);
      chaine.current = chaine.current.then(() => dire(texte, carillon, vitesse));
      for (let i = 1; i < fois && texte; i++) chaine.current = chaine.current.then(() => dire(texte, false, vitesse));
    }
  }, [appels, actif, modele, carillon, fois, vitesse]);

  if (actif) return null;
  return (
    <button className="btn btn-clair shrink-0 text-lg" onClick={() => { setActif(true); void dire("Les annonces sont activées."); document.documentElement.requestFullscreen?.().catch(() => {}); }}>
      Activer le son et le plein écran
    </button>
  );
}
