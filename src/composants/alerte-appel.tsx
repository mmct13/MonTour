"use client";

import { useEffect } from "react";

/** Sonne et vibre au moment de l'appel, puis à chaque rappel. */
export function AlerteAppel({ cle, guichet }: { cle: string; guichet: string }) {
  useEffect(() => {
    const titre = document.title;
    document.title = `C’est votre tour : ${guichet}`;
    navigator.vibrate?.([400, 150, 400, 150, 800]);
    new Audio("/call.mp3").play().catch(() => {});
    return () => { document.title = titre; };
  }, [cle, guichet]);
  return null;
}
