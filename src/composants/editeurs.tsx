"use client";

import { useState } from "react";

/** Parcours d'une démarche : une liste ordonnée de services. */
export function EditeurEtapes({ services, depart }: { services: { id: number; nom: string }[]; depart: number[] }) {
  const [etapes, setEtapes] = useState(() => (depart.length ? depart : [services[0]?.id ?? 0]).map((id, i) => ({ cle: i, id })));
  const deplacer = (i: number) => setEtapes((e) => { const c = [...e]; [c[i - 1], c[i]] = [c[i]!, c[i - 1]!]; return c; });
  return (
    <fieldset>
      <legend className="font-bold">Étapes du parcours</legend>
      <p className="text-base text-gris">Le ticket passe d’un service à l’autre dans cet ordre.</p>
      <ol className="mt-2 space-y-2">
        {etapes.map((e, i) => (
          <li key={e.cle} className="flex items-center gap-2">
            <span className="numero w-7 text-xl">{i + 1}</span>
            <select name="etape" aria-label={`Étape ${i + 1}`} className="champ" value={e.id}
              onChange={(x) => setEtapes((l) => l.map((y) => (y.cle === e.cle ? { ...y, id: Number(x.target.value) } : y)))}>
              {services.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
            <button type="button" className="btn btn-clair px-3" disabled={i === 0} onClick={() => deplacer(i)} aria-label={`Monter l’étape ${i + 1}`}>↑</button>
            <button type="button" className="btn btn-clair px-3" disabled={etapes.length === 1} onClick={() => setEtapes((l) => l.filter((y) => y.cle !== e.cle))}>Retirer</button>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-clair mt-3" disabled={etapes.length >= 8}
        onClick={() => setEtapes((l) => [...l, { cle: Math.max(...l.map((x) => x.cle)) + 1, id: services[0]?.id ?? 0 }])}>Ajouter une étape</button>
    </fieldset>
  );
}

export function EditeurPriorites({ depart }: { depart: { libelle: string; avance: number }[] }) {
  const [lignes, setLignes] = useState(() => depart.map((p, i) => ({ ...p, n: i })));
  return (
    <fieldset>
      <legend className="font-titre text-2xl font-bold">Priorités</legend>
      <p className="text-gris">Chaque priorité fait gagner un nombre de minutes sur l’heure d’arrivée. Les autres avancent quand même.</p>
      <ul className="mt-3 space-y-3">
        {lignes.map((l) => (
          <li key={l.n} className="flex flex-wrap items-end gap-3">
            <label className="min-w-60 flex-1 text-base">Qui<input name="p_libelle" defaultValue={l.libelle} maxLength={80} className="champ mt-1" /></label>
            <label className="w-36 text-base">Minutes gagnées<input name="p_avance" type="number" min={1} max={240} defaultValue={l.avance} className="champ mt-1" /></label>
            <button type="button" className="btn btn-clair" onClick={() => setLignes((x) => x.filter((y) => y.n !== l.n))}>Retirer</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-clair mt-3" onClick={() => setLignes((x) => [...x, { libelle: "", avance: 30, n: Math.max(-1, ...x.map((y) => y.n)) + 1 }])}>Ajouter une priorité</button>
    </fieldset>
  );
}

/** Rôle, site et services d'un membre : les choix proposés dépendent les uns des autres. */
export function EditeurRole({ roles, sites, depart }: {
  roles: [string, string][]; sites: { id: number; nom: string; services: { id: number; nom: string }[] }[];
  depart: { role: string; site: number; services: number[] };
}) {
  const [role, setRole] = useState(depart.role);
  const [site, setSite] = useState(depart.site);
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-bold">Rôle
          <select name="role" value={role} onChange={(e) => setRole(e.target.value)} className="champ mt-1.5 font-normal">
            {roles.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </label>
        {role !== "admin" && (
          <label className="block font-bold">Site
            <select name="site" value={site} onChange={(e) => setSite(Number(e.target.value))} className="champ mt-1.5 font-normal">
              {sites.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
          </label>
        )}
      </div>
      {role === "agent" && (
        <fieldset key={site}>
          <legend className="font-bold">Services traités</legend>
          <div className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {sites.find((s) => s.id === site)?.services.map((s) => (
              <label key={s.id} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" name="service" value={s.id} defaultChecked={depart.services.includes(s.id)} className="size-6 accent-(--marque)" />{s.nom}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
