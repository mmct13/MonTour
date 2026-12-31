"use client";

import { useState } from "react";

export type JourAffiche = { jour: string; semaine: string; date: string; heures: { heure: string; texte: string }[] };
type Textes = Record<"jour" | "heure" | "plus" | "aucun", string>;
const MONTRES = 8;

/** Jours libres, puis heures du jour choisi. Tout est déjà chargé : le choix répond aussitôt, même avec un réseau lent. */
export function ChoixCreneau({ jours, textes: t }: { jours: JourAffiche[]; textes: Textes }) {
  const [jour, setJour] = useState<string>();
  const [heure, setHeure] = useState("");
  const [tous, setTous] = useState(false);
  const choisi = jours.find((j) => j.jour === jour) ?? jours[0];
  if (!choisi) return <p className="carte px-5 py-6 text-xl">{t.aucun}</p>;
  return (
    <>
      <h2 className="text-2xl">{t.jour}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(tous ? jours : jours.slice(0, MONTRES)).map((j) => (
          <li key={j.jour}>
            <button type="button" aria-pressed={j === choisi} onClick={() => { setJour(j.jour); setHeure(""); }}
              className={`btn h-full min-h-16 w-full flex-col gap-0 px-2 leading-tight ${j === choisi ? "" : "btn-clair"}`}>
              <span className="block text-base font-normal first-letter:uppercase">{j.semaine}</span><span className="text-xl">{j.date}</span>
            </button>
          </li>
        ))}
      </ul>
      {!tous && jours.length > MONTRES && <button type="button" onClick={() => setTous(true)} className="mt-2 min-h-11 cursor-pointer font-bold underline underline-offset-4">{t.plus}</button>}
      <fieldset className="mt-8">
        <legend className="font-titre text-2xl font-bold">{t.heure}</legend>
        <input type="hidden" name="jour" value={choisi.jour} />
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {choisi.heures.map((c) => (
            <label key={`${choisi.jour} ${c.heure}`} className="btn btn-clair min-h-14 px-1 text-xl has-checked:border-marque has-checked:bg-marque has-checked:text-sur-marque has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-appel">
              <input type="radio" name="heure" value={c.heure} required checked={heure === c.heure} onChange={() => setHeure(c.heure)} className="sr-only" />{c.texte}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
