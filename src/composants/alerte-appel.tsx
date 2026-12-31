"use client";

import { useEffect } from "react";

/** Sonne et vibre au moment de l'appel, puis à chaque rappel. */
export function AlerteAppel({ cle, titre }: { cle: string; titre: string }) {
  useEffect(() => {
    const avant = document.title;
    document.title = titre;
    navigator.vibrate?.([400, 150, 400, 150, 800]);
    new Audio("/call.mp3").play().catch(() => {});
    return () => { document.title = avant; };
  }, [cle, titre]);
  return null;
}
