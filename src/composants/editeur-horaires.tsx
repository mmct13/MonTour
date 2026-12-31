"use client";

import { useState } from "react";
import { JOURS, PLAGES_MAX, type Horaires } from "@/lib/domaine/horaires.ts";

/** Autant de plages par jour que nécessaire. La valeur part dans un champ caché, ou vers `mettre`. */
export function EditeurHoraires({ nom, depart, mettre }: { nom?: string; depart: Horaires; mettre?: (h: Horaires) => void }) {
  const [h, setH] = useState(depart);
  const changer = (jour: string, plages: [string, string][]) => { const n = { ...h, [jour]: plages }; setH(n); mettre?.(n); };
  return (
    <div className="space-y-3">
      {nom && <input type="hidden" name={nom} value={JSON.stringify(h)} />}
      {JOURS.map((jour, i) => {
        const cle = String(i + 1), plages = h[cle] ?? [];
        return (
          <div key={jour} className="grid gap-x-5 gap-y-1 border-b border-trait pb-3 sm:grid-cols-[6.5rem_1fr]">
            <span className="min-h-11 content-center self-start font-bold">{jour}</span>
            <div className="space-y-2">
              {plages.map((p, n) => (
                <div key={n} className="flex flex-wrap items-center gap-2">
                  {[0, 1].map((k) => (
                    <input key={k} type="time" aria-label={`${jour}, ${k ? "fermeture" : "ouverture"} ${n + 1}`} value={p[k]} className="champ w-34"
                      onChange={(e) => changer(cle, plages.map((x, m) => (m === n ? (k ? [x[0], e.target.value] : [e.target.value, x[1]]) : x)))} />
                  ))}
                  <button type="button" className="min-h-11 cursor-pointer px-2 text-base underline underline-offset-4" aria-label={`Retirer la plage ${n + 1} du ${jour.toLowerCase()}`} onClick={() => changer(cle, plages.filter((_, m) => m !== n))}>Retirer</button>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-x-5">
                {!plages.length && <span className="text-gris">Fermé</span>}
                {plages.length < PLAGES_MAX && <button type="button" className="min-h-11 cursor-pointer text-base underline underline-offset-4" onClick={() => changer(cle, [...plages, ["", ""]])}>Ajouter une plage</button>}
                {i > 0 && !plages.length && !!h[String(i)]?.length && <button type="button" className="min-h-11 cursor-pointer text-base underline underline-offset-4" onClick={() => changer(cle, h[String(i)]!)}>Comme {JOURS[i - 1]!.toLowerCase()}</button>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Horaires plus étroits que ceux du site : pour une démarche, ou pour les rendez-vous. */
export function HorairesDemarche({ depart, site, nom = "horaires", libelle = "Horaires particuliers", aide = "Sinon, la démarche suit les horaires du site." }: { depart: Horaires | null; site: Horaires; nom?: string; libelle?: string; aide?: string }) {
  const [propres, setPropres] = useState(!!depart);
  return (
    <fieldset>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
        <input type="checkbox" checked={propres} onChange={(e) => setPropres(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-(--marque)" />
        <span>{libelle}<span className="block text-base text-gris">{aide}</span></span>
      </label>
      {propres && <div className="mt-3"><EditeurHoraires nom={nom} depart={depart ?? site} /></div>}
    </fieldset>
  );
}

export function EditeurChamps({ depart }: { depart: { libelle: string; requis: boolean }[] }) {
  const [l, setL] = useState(depart);
  const changer = (i: number, c: Partial<{ libelle: string; requis: boolean }>) => setL(l.map((x, k) => (k === i ? { ...x, ...c } : x)));
  return (
    <fieldset>
      <legend className="font-bold">Informations demandées</legend>
      <p className="text-base text-gris">Par exemple un numéro de dossier. Demandées sur téléphone seulement, montrées à l’agent, puis effacées quand le ticket est clos. Ne demandez que le strict nécessaire.</p>
      <input type="hidden" name="champs" value={JSON.stringify(l)} />
      <ul className="mt-2 space-y-2">
        {l.map((c, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3">
            <input aria-label={`Information ${i + 1}`} value={c.libelle} maxLength={60} placeholder="Numéro de dossier" onChange={(e) => changer(i, { libelle: e.target.value })} className="champ min-w-48 flex-1" />
            <label className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={c.requis} onChange={(e) => changer(i, { requis: e.target.checked })} className="size-6 accent-(--marque)" />Obligatoire</label>
            <button type="button" className="btn btn-clair" onClick={() => setL(l.filter((_, k) => k !== i))}>Retirer</button>
          </li>
        ))}
      </ul>
      {l.length < 5 && <button type="button" className="btn btn-clair mt-3" onClick={() => setL([...l, { libelle: "", requis: false }])}>Ajouter une information</button>}
    </fieldset>
  );
}
