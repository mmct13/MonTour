"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { enregistrerReglages, essayer } from "@/app/actions-reglages.ts";
import type { Def, Priorite } from "@/lib/catalogue.ts";
import type { Retour } from "./formulaire.tsx";
import { Apercu } from "./apercu.tsx";

export type ChampReglage = { cle: string; def: Def; valeur: unknown; herite: unknown };
const pareil = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Édite un groupe de réglages. Rien n'est appliqué avant « Enregistrer » ; l'aperçu montre les changements en cours. */
export function EditeurReglages({ cible, champs, vues, origine }: { cible: string; champs: ChampReglage[]; vues: string[]; origine: string }) {
  const router = useRouter();
  const depart = Object.fromEntries(champs.map((c) => [c.cle, c.valeur]));
  const [valeurs, setValeurs] = useState<Record<string, unknown>>(depart);
  const [retour, setRetour] = useState<Retour>(null);
  const [occupe, setOccupe] = useState(false);
  const [version, setVersion] = useState(0);
  const [refusApercu, setRefusApercu] = useState<string>();
  const premier = useRef(true);
  const change = champs.filter((c) => !pareil(valeurs[c.cle], c.valeur));

  const avecApercu = vues.length > 0;
  useEffect(() => {
    if (!avecApercu) return;
    let vivant = true;
    const id = setTimeout(async () => {
      const r = await essayer(cible, valeurs).catch(() => ({ erreur: "L’aperçu n’est pas disponible." }));
      if (!vivant) return;
      setRefusApercu(r.erreur);
      if (!r.erreur) setVersion((v) => v + 1);
    }, premier.current ? 0 : 500);
    premier.current = false;
    return () => { vivant = false; clearTimeout(id); };
  }, [cible, valeurs, avecApercu]);

  const mettre = (cle: string, v: unknown) => { setRetour(null); setValeurs((x) => ({ ...x, [cle]: v })); };
  const enregistrer = async () => {
    const jours = change.some((c) => c.cle === "conservation") && Number(valeurs.conservation);
    if (jours && !confirm(`Les tickets de plus de ${jours} jours seront effacés définitivement, statistiques comprises. Continuer ?`)) return;
    setOccupe(true);
    const r = await enregistrerReglages(cible, Object.fromEntries(change.map((c) => [c.cle, valeurs[c.cle]]))).catch(() => ({ erreur: "La connexion est interrompue. Réessayez." }));
    setRetour(r);
    setOccupe(false);
    if (r && "ok" in r && r.ok) { setValeurs((v) => ({ ...v, ...r.valeurs })); router.refresh(); }
  };

  const rendre = (liste: ChampReglage[]) => {
    const sections = [...new Set(liste.map((c) => c.def.section ?? ""))];
    return sections.map((s) => (
      <section key={s} className="space-y-5">
        {s && <h3 className="text-xl">{s}</h3>}
        {liste.filter((c) => (c.def.section ?? "") === s).map((c) => (
          <Champ key={c.cle} c={c} valeur={valeurs[c.cle]} mettre={(v) => mettre(c.cle, v)} origine={origine} />
        ))}
      </section>
    ));
  };
  const avances = champs.filter((c) => c.def.avance);
  const ecarts = champs.some((c) => !pareil(valeurs[c.cle], c.herite));

  return (
    <div className={avecApercu ? "grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}>
      <div className="carte min-w-0">
        <div className="space-y-9 px-6 py-6">
          {rendre(champs.filter((c) => !c.def.avance))}
          {avances.length > 0 && (
            <details>
              <summary className="min-h-11 cursor-pointer py-2 font-bold underline underline-offset-4">Réglages avancés ({avances.length})</summary>
              <div className="mt-4 space-y-9">{rendre(avances)}</div>
            </details>
          )}
          {!change.length && ecarts && <button type="button" className="btn btn-clair" onClick={() => setValeurs(Object.fromEntries(champs.map((c) => [c.cle, c.herite])))}>Tout remettre comme {origine === "de l’organisation" ? "l’organisation" : "à l’origine"}</button>}
        </div>
        <div className="sticky bottom-0 z-10 rounded-b-xl border-t border-trait bg-white px-6 py-4">
          <div aria-live="polite">
            {retour?.erreur && <p className="mb-3 font-bold text-alerte">{retour.erreur}</p>}
            {retour?.ok && !change.length && <p className="mb-3 font-bold">✓ {retour.ok}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn" disabled={!change.length || occupe} onClick={() => void enregistrer()}>{occupe ? "Enregistrement…" : "Enregistrer"}</button>
            {change.length > 0 && <button type="button" className="btn btn-clair" disabled={occupe} onClick={() => { setRetour(null); setValeurs(depart); }}>Annuler les changements</button>}
          </div>
        </div>
      </div>
      {avecApercu && <Apercu cible={cible} vues={vues} version={version} refus={refusApercu} />}
    </div>
  );
}

const court = (d: Def, v: unknown): string => {
  if (d.type === "oui") return v ? "oui" : "non";
  if (d.type === "choix") return d.options.find(([x]) => x === v)?.[1] ?? "";
  if (d.type === "priorites") return `${(v as Priorite[]).length} priorités`;
  const t = Array.isArray(v) ? v.join(", ") : String(v);
  return t.length > 60 ? `${t.slice(0, 57)}…` : t || "vide";
};

function Champ({ c: { cle, def: d, herite }, valeur, mettre, origine }: { c: ChampReglage; valeur: unknown; mettre: (v: unknown) => void; origine: string }) {
  const ecart = !pareil(valeur, herite);
  const aide = [d.aide, d.type === "texte" && d.vars && `Gardez ${d.vars.map((v) => `{${v}}`).join(" et ")} : le texte sera remplacé automatiquement.`].filter(Boolean).join(" ");
  const id = `r-${cle}`;
  const commun = { id, className: "champ mt-1.5", "aria-describedby": aide ? `${id}-aide` : undefined };
  const nombre = (x: string) => (x.trim() === "" ? null : Number(x));
  return (
    <div>
      {d.type === "oui" ? (
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
          <input type="checkbox" checked={valeur === true} onChange={(e) => mettre(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-(--marque)" />
          <span>{d.libelle}{aide && <span className="block text-base text-gris">{aide}</span>}</span>
        </label>
      ) : d.type === "priorites" ? <Priorites aide={aide} valeur={valeur as Priorite[]} mettre={mettre} /> : (
        <>
          <label htmlFor={id} className="block font-bold">{d.libelle}{"unite" in d && d.unite && <span className="font-normal"> ({d.unite})</span>}</label>
          {aide && <p id={`${id}-aide`} className="text-base text-gris">{aide}</p>}
          {d.type === "nombre" && <input {...commun} type="number" inputMode="numeric" min={d.min} max={d.max} value={valeur === null ? "" : String(valeur)} onChange={(e) => mettre(nombre(e.target.value))} className="champ mt-1.5 max-w-40" />}
          {d.type === "texte" && (d.long
            ? <textarea {...commun} rows={3} maxLength={d.max} value={String(valeur)} onChange={(e) => mettre(e.target.value)} />
            : <input {...commun} maxLength={d.max} value={String(valeur)} onChange={(e) => mettre(e.target.value)} />)}
          {d.type === "choix" && <select {...commun} value={String(valeur)} onChange={(e) => mettre(e.target.value)}>{d.options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>}
          {d.type === "couleur" && <input {...commun} type="color" value={String(valeur)} onChange={(e) => mettre(e.target.value)} className="champ mt-1.5 h-14 w-32 cursor-pointer p-1" />}
          {d.type === "lignes" && <Liste {...commun} valeur={valeur as string[]} mettre={mettre} />}
          {d.type === "dates" && <Liste {...commun} valeur={valeur as string[]} mettre={mettre} ecrire={(x) => x.split("-").reverse().join("/")} lire={(x) => x.trim().split("/").reverse().join("-")} />}
          {d.type === "nombres" && <Liste {...commun} ligne valeur={valeur as number[]} mettre={mettre} ecrire={String} lire={Number} />}
        </>
      )}
      {ecart && (
        <p className="mt-1 text-base">
          <button type="button" onClick={() => mettre(herite)} className="min-h-9 cursor-pointer text-left underline underline-offset-4">Remettre la valeur {origine}</button>
          <span className="text-gris"> : {court(d, herite)}</span>
        </p>
      )}
    </div>
  );
}

/** Une valeur par ligne (ou séparées par des virgules). Le texte tapé reste tel quel tant qu'il correspond à la valeur. */
function Liste<T>({ valeur, mettre, ecrire = String, lire = (x) => x as T, ligne, ...reste }: {
  valeur: T[]; mettre: (v: T[]) => void; ecrire?: (x: T) => string; lire?: (x: string) => T; ligne?: boolean; id: string; className: string; "aria-describedby"?: string;
}) {
  const analyser = (t: string) => t.split(ligne ? /[,\s]+/ : "\n").map((x) => x.trim()).filter(Boolean).map(lire);
  const [texte, setTexte] = useState("");
  const affiche = pareil(analyser(texte), valeur) ? texte : valeur.map(ecrire).join(ligne ? ", " : "\n");
  const saisir = (t: string) => { setTexte(t); mettre(analyser(t)); };
  return ligne ? <input {...reste} value={affiche} onChange={(e) => saisir(e.target.value)} />
    : <textarea {...reste} rows={Math.max(3, valeur.length + 1)} value={affiche} onChange={(e) => saisir(e.target.value)} />;
}

function Priorites({ valeur, mettre, aide }: { valeur: Priorite[]; mettre: (v: Priorite[]) => void; aide: string }) {
  const changer = (i: number, p: Partial<Priorite>) => mettre(valeur.map((x, k) => (k === i ? { ...x, ...p } : x)));
  return (
    <fieldset>
      <p className="text-base text-gris">{aide}</p>
      <ul className="mt-3 space-y-3">
        {valeur.map((p, i) => (
          <li key={i} className="flex flex-wrap items-end gap-3">
            <label className="min-w-52 flex-1 text-base">Qui<input value={p.libelle} maxLength={80} onChange={(e) => changer(i, { libelle: e.target.value })} className="champ mt-1" /></label>
            <label className="w-36 text-base">Minutes gagnées<input type="number" min={1} max={240} value={p.avance || ""} onChange={(e) => changer(i, { avance: Number(e.target.value) })} className="champ mt-1" /></label>
            <button type="button" className="btn btn-clair" onClick={() => mettre(valeur.filter((_, k) => k !== i))}>Retirer</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-clair mt-3" onClick={() => mettre([...valeur, { cle: "", libelle: "", avance: 30 }])}>Ajouter une priorité</button>
    </fieldset>
  );
}
