"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { graduations } from "@/lib/domaine/statistiques.ts";

/** `texte` est la valeur écrite en toutes lettres. Une valeur null laisse un vide : pas de donnée n'est pas zéro. */
export type Point = { cle: string; axe: string; nom: string; valeur: number | null; texte: string };

/** Histogramme à une série. Lisible à la souris, au doigt, au clavier, et en tableau. */
export function Colonnes({ titre, note, points, entete }: { titre: string; note?: string; points: Point[]; entete: string }) {
  const [vu, setVu] = useState<number | null>(null);
  const grads = graduations(Math.max(0, ...points.map((p) => p.valeur ?? 0)));
  const haut = grads.at(-1)!;
  const n = points.length;
  const pic = points.reduce((m, p, i) => ((p.valeur ?? 0) > (points[m]?.valeur ?? 0) ? i : m), 0);
  const pas = Math.ceil(n / 8);
  const milieu = (i: number) => ((i + 0.5) / n) * 100;

  const viser = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setVu(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };
  const clavier = (e: KeyboardEvent) => {
    const va = { ArrowRight: (vu ?? -1) + 1, ArrowLeft: (vu ?? n) - 1, Home: 0, End: n - 1 }[e.key];
    if (va === undefined) return;
    e.preventDefault();
    setVu(Math.min(n - 1, Math.max(0, va)));
  };
  const montre = vu === null ? null : points[vu];

  return (
    <figure className="carte px-5 py-5">
      <figcaption><h3 className="text-xl">{titre}</h3>{note && <p className="text-base text-gris">{note}</p>}</figcaption>
      <div className="mt-9 flex">
        <div className="relative h-52 w-9 shrink-0 text-sm text-gris tabular-nums" aria-hidden>
          {grads.map((g) => <span key={g} className="absolute right-2 translate-y-1/2" style={{ bottom: `${(g / haut) * 100}%` }}>{g}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div role="group" tabIndex={0} aria-label={`${titre}. Maximum : ${points[pic]?.nom}, ${points[pic]?.texte}. Flèches gauche et droite pour lire chaque valeur.`}
            className="relative h-52 touch-pan-y" onPointerMove={viser} onPointerDown={viser} onPointerLeave={(e) => e.pointerType === "mouse" && setVu(null)}
            onKeyDown={clavier} onBlur={() => setVu(null)}>
            {grads.map((g) => <span key={g} className={`absolute inset-x-0 h-px ${g ? "bg-trait" : "bg-gris"}`} style={{ bottom: `${(g / haut) * 100}%` }} />)}
            <div className="absolute inset-0 flex items-end" aria-hidden>
              {points.map((p, i) => (
                <span key={p.cle} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                  <span className={`w-full max-w-6 rounded-t ${vu !== null && vu !== i ? "bg-[color-mix(in_srgb,var(--marque)_40%,white)]" : "bg-marque"}`} style={{ height: `${((p.valeur ?? 0) / haut) * 100}%` }} />
                </span>
              ))}
            </div>
            {montre ? (
              <p className="pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-full rounded-md bg-encre px-3 py-1.5 text-base text-white"
                style={{ left: `${milieu(vu!)}%`, transform: `translateX(-${milieu(vu!)}%)` }}>
                <strong>{montre.texte}</strong> {montre.nom}
              </p>
            ) : (points[pic]?.valeur ?? 0) > 0 && (
              <span aria-hidden className="absolute text-base font-bold whitespace-nowrap" style={{ left: `${milieu(pic)}%`, bottom: `${(points[pic]!.valeur! / haut) * 100}%`, transform: `translateX(-${milieu(pic)}%)` }}>{points[pic]!.texte}</span>
            )}
          </div>
          <div className="relative mt-1.5 h-6 text-sm text-gris" aria-hidden>
            {points.map((p, i) => i % pas === 0 && <span key={p.cle} className={`absolute -translate-x-1/2 whitespace-nowrap ${p.axe.length > 4 && (i / pas) % 2 ? "max-sm:hidden" : ""}`} style={{ left: `${milieu(i)}%` }}>{p.axe}</span>)}
          </div>
          <p className="sr-only" aria-live="polite">{montre && `${montre.nom} : ${montre.texte}`}</p>
        </div>
      </div>
      <details className="mt-2">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-bold underline underline-offset-4">Voir les chiffres</summary>
        <table className="w-full text-base">
          <thead><tr className="border-b border-trait text-left"><th className="py-2">Quand</th><th className="py-2 text-right">{entete}</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.cle} className="border-b border-trait"><td className="py-1.5">{p.nom}</td><td className="py-1.5 text-right tabular-nums">{p.texte}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
