"use client";

import { useEffect, useState } from "react";
import { Envoyer } from "./formulaire.tsx";

function useSecondes(depart: number) {
  const [s, setS] = useState(depart);
  useEffect(() => {
    const t0 = Date.now() - depart * 1000;
    const i = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(i);
  }, [depart]);
  return s;
}

export function Chrono({ depuis }: { depuis: number }) {
  const s = useSecondes(depuis);
  return <span className="tabular-nums">{Math.floor(s / 60)} min {String(s % 60).padStart(2, "0")}</span>;
}

/** L'absence ne peut être déclarée qu'après le délai réglé par l'administration. */
export function BoutonAbsent({ depuis, delai }: { depuis: number; delai: number }) {
  const reste = delai - useSecondes(depuis);
  return (
    <Envoyer className="btn btn-clair" name="geste" value="absent" disabled={reste > 0}>
      Absent{reste > 0 && ` (dans ${reste} s)`}
    </Envoyer>
  );
}

export function Horloge({ fuseau }: { fuseau: string }) {
  const [h, setH] = useState("");
  useEffect(() => {
    const dire = () => setH(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: fuseau }));
    dire();
    const i = setInterval(dire, 5000);
    return () => clearInterval(i);
  }, [fuseau]);
  return <span className="tabular-nums">{h}</span>;
}
