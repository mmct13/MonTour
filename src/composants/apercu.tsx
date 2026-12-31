"use client";

import { useEffect, useRef, useState } from "react";

const VUES: Record<string, { nom: string; l: number; h: number }> = {
  accueil: { nom: "Accueil", l: 390, h: 780 }, demarche: { nom: "Démarche", l: 390, h: 780 }, ticket: { nom: "Ticket", l: 390, h: 780 },
  appel: { nom: "Appel", l: 390, h: 780 }, avis: { nom: "Fin de visite", l: 390, h: 780 }, borne: { nom: "Borne", l: 900, h: 1200 },
  creneaux: { nom: "Choix du créneau", l: 390, h: 780 }, rendezvous: { nom: "Rendez-vous", l: 390, h: 780 }, papierrdv: { nom: "Papier", l: 340, h: 640 },
  papier: { nom: "Papier", l: 340, h: 640 }, ecran: { nom: "Écran TV", l: 1280, h: 720 },
};

/** Montre les vraies pages avec les changements en cours, à l'échelle. */
export function Apercu({ cible, vues, version, refus }: { cible: string; vues: string[]; version: number; refus?: string }) {
  const [vue, setVue] = useState(vues[0]!);
  const [largeur, setLargeur] = useState(0);
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLargeur(e!.contentRect.width));
    o.observe(cadre.current!);
    return () => o.disconnect();
  }, []);
  const v = VUES[vue]!;
  const echelle = Math.min(1, largeur / v.l, 700 / v.h);
  return (
    <section aria-label="Aperçu" className="min-w-0 xl:sticky xl:top-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-2 text-xl">Aperçu</h3>
        {vues.length > 1 && vues.map((x) => <button key={x} type="button" aria-pressed={x === vue} onClick={() => setVue(x)} className={`btn min-h-11 py-1 text-base ${x === vue ? "" : "btn-clair"}`}>{VUES[x]!.nom}</button>)}
      </div>
      <p className="mt-2 min-h-7 text-base text-gris" role="status">{refus ? <strong className="text-alerte">{refus}</strong> : "Avec vos changements, avant de les enregistrer."}</p>
      <div ref={cadre} className="mt-2 w-full overflow-hidden" style={{ height: v.h * echelle || 400 }}>
        {version > 0 && largeur > 0 && (
          <iframe key={vue} title={`Aperçu : ${v.nom}`} src={`/apercu/${vue}?cible=${cible}&v=${version}`} tabIndex={-1}
            className="origin-top-left rounded-lg border border-trait bg-white" style={{ width: v.l, height: v.h, transform: `scale(${echelle})` }} />
        )}
      </div>
    </section>
  );
}
