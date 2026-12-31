"use client";

import { useState } from "react";
import { enregistrerContenu } from "@/app/actions-admin.ts";
import type { DemarcheModele, Modele } from "@/lib/reglages.ts";
import { EditeurHoraires } from "./editeur-horaires.tsx";
import { Envoyer, Formulaire } from "./formulaire.tsx";

const LETTRES = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const lien = "min-h-11 cursor-pointer text-base underline underline-offset-4";

/** Contenu proposé aux nouvelles organisations de ce type. */
export function EditeurType({ id, depart, icones }: { id: number; depart: Omit<Modele, "reglages">; icones: [string, string][] }) {
  const [m, setM] = useState(depart);
  const [guichets, setGuichets] = useState(depart.guichets.join("\n"));
  const service = (i: number, c: Partial<Modele["services"][number]>) => setM({ ...m, services: m.services.map((x, k) => (k === i ? { ...x, ...c } : x)) });
  const demarche = (i: number, c: Partial<DemarcheModele>) => setM({ ...m, demarches: m.demarches.map((x, k) => (k === i ? { ...x, ...c } : x)) });
  const monter = (i: number) => { const l = [...m.demarches]; [l[i - 1], l[i]] = [l[i]!, l[i - 1]!]; setM({ ...m, demarches: l }); };
  return (
    <Formulaire action={enregistrerContenu} className="space-y-5">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="contenu" value={JSON.stringify({ ...m, guichets: guichets.split("\n") })} />
      <section className="carte px-6 py-6">
        <h2 className="text-2xl">Services</h2>
        <ul className="mt-4 space-y-3">
          {m.services.map((s, i) => (
            <li key={i} className="flex flex-wrap items-end gap-3">
              <label className="min-w-48 flex-1 text-base">Nom<input value={s.nom} maxLength={60} onChange={(e) => service(i, { nom: e.target.value })} className="champ mt-1" /></label>
              <label className="w-20 text-base">Lettre<select value={s.lettre} className="champ mt-1" onChange={(e) => {
                const l = e.target.value;
                setM({ ...m, services: m.services.map((x, k) => (k === i ? { ...x, lettre: l } : x)), demarches: m.demarches.map((d) => ({ ...d, etapes: d.etapes.map((x) => (x === s.lettre ? l : x)) })) });
              }}>{LETTRES.filter((l) => l === s.lettre || !m.services.some((x) => x.lettre === l)).map((l) => <option key={l}>{l}</option>)}</select></label>
              <label className="w-28 text-base">Durée (min)<input type="number" min={1} max={240} value={s.duree || ""} onChange={(e) => service(i, { duree: Number(e.target.value) })} className="champ mt-1" /></label>
              <button type="button" className="btn btn-clair" onClick={() => setM({ ...m, services: m.services.filter((_, k) => k !== i), demarches: m.demarches.map((d) => ({ ...d, etapes: d.etapes.filter((x) => x !== s.lettre) })) })}>Retirer</button>
            </li>
          ))}
        </ul>
        {m.services.length < 26 && <button type="button" className="btn btn-clair mt-4" onClick={() => setM({ ...m, services: [...m.services, { nom: "", lettre: LETTRES.find((l) => !m.services.some((x) => x.lettre === l))!, duree: 10 }] })}>Ajouter un service</button>}
      </section>

      <section className="carte px-6 py-6">
        <h2 className="text-2xl">Démarches</h2>
        {!m.services.length && <p className="mt-2 text-gris">Ajoutez d’abord un service.</p>}
        <ul className="mt-4 divide-y divide-trait border-y border-trait">
          {m.demarches.map((d, i) => (
            <li key={i}>
              <details open={!d.nom || undefined}>
                <summary className="min-h-13 cursor-pointer content-center py-3"><strong>{d.nom || "Nouvelle démarche"}</strong> <span className="text-base text-gris">{d.etapes.map((e) => m.services.find((s) => s.lettre === e)?.nom).join(" → ") || "aucune étape"}</span></summary>
                <div className="space-y-4 pt-1 pb-5">
                  <label className="block text-base">Nom<input value={d.nom} maxLength={80} onChange={(e) => demarche(i, { nom: e.target.value })} className="champ mt-1" /></label>
                  <label className="block text-base">Description courte<input value={d.description} maxLength={200} onChange={(e) => demarche(i, { description: e.target.value })} className="champ mt-1" /></label>
                  <fieldset>
                    <legend className="text-base">Étapes du parcours, dans l’ordre</legend>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      {d.etapes.map((e, k) => (
                        <span key={k} className="flex items-center gap-1">{k + 1}.
                          <select aria-label={`Étape ${k + 1}`} value={e} className="champ w-auto" onChange={(x) => demarche(i, { etapes: x.target.value ? d.etapes.map((y, n) => (n === k ? x.target.value : y)) : d.etapes.filter((_, n) => n !== k) })}>
                            {m.services.map((s) => <option key={s.lettre} value={s.lettre}>{s.nom || s.lettre}</option>)}<option value="">Retirer</option>
                          </select>
                        </span>
                      ))}
                      {d.etapes.length < 8 && m.services.length > 0 && <button type="button" className={lien} onClick={() => demarche(i, { etapes: [...d.etapes, m.services[0]!.lettre] })}>Ajouter une étape</button>}
                    </div>
                  </fieldset>
                  <label className="block text-base">Pièces à fournir, une par ligne<textarea rows={3} defaultValue={d.pieces.join("\n")} onChange={(e) => demarche(i, { pieces: e.target.value.split("\n") })} className="champ mt-1" /></label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-base">Icône<select value={d.icone ?? ""} onChange={(e) => demarche(i, { icone: e.target.value })} className="champ mt-1"><option value="">Aucune</option>{icones.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
                    <label className="block text-base">Prix indicatif<input value={d.prix ?? ""} maxLength={60} onChange={(e) => demarche(i, { prix: e.target.value })} className="champ mt-1" /></label>
                  </div>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base"><input type="checkbox" checked={d.rdv !== false} onChange={(e) => demarche(i, { rdv: e.target.checked })} className="size-6 accent-(--marque)" />Proposer aussi sur rendez-vous, si le module est ouvert</label>
                  <div className="flex gap-6">
                    {i > 0 && <button type="button" className={lien} onClick={() => monter(i)}>Monter dans la liste</button>}
                    <button type="button" className={lien} onClick={() => setM({ ...m, demarches: m.demarches.filter((_, k) => k !== i) })}>Retirer cette démarche</button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
        {m.services.length > 0 && <button type="button" className="btn btn-clair mt-4" onClick={() => setM({ ...m, demarches: [...m.demarches, { nom: "", description: "", pieces: [], etapes: [m.services[0]!.lettre] }] })}>Ajouter une démarche</button>}
      </section>

      <section className="carte px-6 py-6">
        <h2 className="text-2xl">Guichets</h2>
        <label className="mt-2 block text-base text-gris">Un par ligne.<textarea rows={6} value={guichets} onChange={(e) => setGuichets(e.target.value)} className="champ mt-1 text-encre" /></label>
      </section>
      <section className="carte px-6 py-6">
        <h2 className="mb-4 text-2xl">Horaires</h2>
        <EditeurHoraires depart={depart.horaires} mettre={(horaires) => setM((x) => ({ ...x, horaires }))} />
      </section>
      <Envoyer>Enregistrer le contenu</Envoyer>
    </Formulaire>
  );
}
