"use client";

import { useEffect } from "react";

/** Ajuste la longueur du papier au contenu, pour ne pas gâcher de rouleau. */
function ajusterPapier(largeur: string) {
  const mm = Math.ceil((document.getElementById("ticket")!.getBoundingClientRect().height * 25.4) / 96) + 4;
  const style = document.getElementById("papier") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "papier" }));
  style.textContent = `@page { size: ${largeur}mm ${mm}mm; margin: 0 } @media print { body { background: #fff } #hors-papier { display: none } }`;
}

export function LancerImpression({ auto, largeur }: { auto: boolean; largeur: string }) {
  useEffect(() => {
    let vivant = true;
    void document.fonts.ready.then(() => {
      if (!vivant) return;
      ajusterPapier(largeur);
      if (auto) window.print();
    });
    return () => { vivant = false; };
  }, [auto, largeur]);
  return (
    <div id="hors-papier" className="py-8 text-center">
      <button className="btn" onClick={() => window.print()}>Imprimer</button>
    </div>
  );
}

/** Imprime un ticket sans quitter la page. */
export function ImpressionCachee({ jeton, espace = "ticket" }: { jeton: string; espace?: "ticket" | "rendez-vous" }) {
  return <iframe key={jeton} src={`/${espace}/${jeton}/imprimer?auto=1`} title="Impression" aria-hidden tabIndex={-1} className="pointer-events-none fixed -left-[200vw] h-[1000px] w-[400px]" />;
}
