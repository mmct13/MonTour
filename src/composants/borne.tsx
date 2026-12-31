"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { prendreALaBorne } from "@/app/actions-borne.ts";
import { epeler } from "@/lib/domaine/texte.ts";
import { ImpressionCachee } from "./impression.tsx";

type Demarche = { id: number; nom: string; description: string; attente: string | null; prix: string; ferme: string | null; icone: ReactNode };
/** Tout ce que la borne dit dans une langue. */
export type VueLangue = {
  id: number | null; nom: string; code: string; ferme: string | null; message: string; demarches: Demarche[]; priorites: { cle: string; libelle: string }[];
  textes: Record<"question" | "vide" | "priorite" | "ecouter" | "touchez" | "numero" | "prenez" | "dit" | "merci" | "retour" | "instant" | "erreur" | "recommencer" | "fermee", string>;
};
export type ReglesBorne = { voix: boolean; vitesse: number; apresTicket: number; inactif: number; imprimer: boolean };
type Etape =
  | { nom: "demarche" }
  | { nom: "priorite"; demarche: Demarche }
  | { nom: "envoi" }
  | { nom: "ticket"; jeton: string; numero: string }
  | { nom: "erreur"; texte: string };

function lire(phrases: string[], code: string, vitesse: number) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  for (const p of phrases) {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = code === "fr" ? "fr-FR" : code;
    u.rate = vitesse;
    const voix = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()));
    if (voix) u.voice = voix;
    speechSynthesis.speak(u);
  }
}

export function Borne({ langues, regles }: { langues: VueLangue[]; regles: ReglesBorne }) {
  const [etape, setEtape] = useState<Etape>({ nom: "demarche" });
  const [choisie, setChoisie] = useState<number | null>(null);
  const l = langues.find((x) => x.id === choisie) ?? langues[0]!;
  const { textes: t, demarches, priorites } = l;
  const recommencer = useCallback(() => { window.speechSynthesis?.cancel(); setEtape({ nom: "demarche" }); setChoisie(null); }, []);
  const parle = regles.voix && !!l.code;
  const dire = (phrases: string[]) => lire(phrases.filter(Boolean), l.code, regles.vitesse);

  // Retour automatique : après le ticket, ou si la personne est partie.
  useEffect(() => {
    if ((etape.nom === "demarche" && choisie === null) || etape.nom === "envoi") return;
    const delai = (etape.nom === "ticket" ? regles.apresTicket : regles.inactif) * 1000;
    let m = setTimeout(recommencer, delai);
    const prolonger = () => { clearTimeout(m); m = setTimeout(recommencer, delai); };
    window.addEventListener("pointerdown", prolonger);
    return () => { clearTimeout(m); window.removeEventListener("pointerdown", prolonger); };
  }, [etape, choisie, recommencer, regles.apresTicket, regles.inactif]);

  const prendre = async (demarche: Demarche, priorite: string | null) => {
    setEtape({ nom: "envoi" });
    const r = await prendreALaBorne(demarche.id, priorite, l.id).catch(() => ({ erreur: "La connexion est interrompue. Adressez-vous à l’accueil." }));
    if ("erreur" in r) return setEtape({ nom: "erreur", texte: r.erreur });
    setEtape({ nom: "ticket", ...r });
    if (parle) dire([t.dit.replace("{numero}", epeler(r.numero)), t.prenez]);
  };
  const choisir = (d: Demarche) => (priorites.length ? setEtape({ nom: "priorite", demarche: d }) : void prendre(d, null));

  if (l.ferme) return <Centre titre={l.ferme} texte={t.fermee} />;
  if (etape.nom === "envoi") return <Centre titre={t.instant} />;
  if (etape.nom === "erreur") return <Centre titre={t.erreur} texte={etape.texte}><button className="btn btn-grand mt-10" onClick={recommencer}>{t.recommencer}</button></Centre>;
  if (etape.nom === "ticket") return (
    <Centre titre={t.numero}>
      <p className="numero whitespace-nowrap text-marque-texte" style={{ fontSize: `min(${136 / Math.max(4, etape.numero.length)}vw, 38vh)` }}>{etape.numero}</p>
      <p className="mt-8 text-3xl font-bold">{t.prenez}</p>
      <button className="btn btn-clair btn-grand mt-8" onClick={recommencer}>{t.merci}</button>
      {regles.imprimer && <ImpressionCachee jeton={etape.jeton} />}
    </Centre>
  );

  const ecouter = () => dire(etape.nom === "demarche"
    ? [l.message, t.question, t.touchez, ...demarches.map((d) => `${d.nom}. ${d.description}`)]
    : [t.priorite, ...priorites.map((p) => p.libelle)]);

  return (
    <>
      <main lang={l.code || undefined} className="min-h-0 flex-1 overflow-y-auto px-6 py-7 sm:px-10">
        {etape.nom === "demarche" ? (
          <>
            {l.message && <p className="mb-6 rounded-lg border-l-8 border-alerte bg-white px-6 py-4 text-2xl font-bold">{l.message}</p>}
            <h1 className="text-4xl sm:text-5xl">{t.question}</h1>
            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              {demarches.map((d) => (
                <button key={d.id} disabled={!!d.ferme} onClick={() => choisir(d)} className="flex min-h-36 cursor-pointer items-center gap-6 rounded-xl border-2 border-marque bg-white px-7 py-6 text-left active:bg-marque active:text-sur-marque disabled:cursor-default disabled:border-trait disabled:text-gris">
                  {d.icone}
                  <span className="min-w-0">
                    <span className="block font-titre text-3xl font-bold">{d.nom}</span>
                    <span className="mt-1 block text-xl">{d.description}</span>
                    {d.prix && <span className="block text-xl">{d.prix}</span>}
                    {(d.ferme ?? d.attente) && <span className="mt-2 block text-xl font-bold">{d.ferme ?? d.attente}</span>}
                  </span>
                </button>
              ))}
              {!demarches.length && <p className="text-2xl">{t.vide}</p>}
            </div>
          </>
        ) : (
          <>
            <h1 className="text-4xl sm:text-5xl">{t.priorite}</h1>
            <p className="mt-2 text-2xl">{etape.demarche.nom}</p>
            <div className="mt-7 grid gap-5">
              {priorites.map((p) => (
                <button key={p.cle} onClick={() => void prendre(etape.demarche, p.cle || null)} className="min-h-24 cursor-pointer rounded-xl border-2 border-marque bg-white px-7 py-5 text-left font-titre text-3xl font-bold active:bg-marque active:text-sur-marque">{p.libelle}</button>
              ))}
            </div>
          </>
        )}
      </main>
      {(parle || etape.nom === "priorite" || langues.length > 1) && (
        <footer className="shrink-0 space-y-4 border-t border-trait bg-white px-6 py-4 sm:px-10">
          {langues.length > 1 && etape.nom === "demarche" && (
            <div className="flex flex-wrap gap-3">
              {langues.map((x) => <button key={x.id ?? 0} lang={x.code || undefined} aria-pressed={x === l} onClick={() => setChoisie(x.id)} className={`btn min-h-16 px-7 text-xl ${x === l ? "" : "btn-clair"}`}>{x.nom}</button>)}
            </div>
          )}
          {(parle || etape.nom === "priorite") && (
            <div className="flex gap-4">
              {parle && <button className="btn btn-clair btn-grand" onClick={ecouter}>{t.ecouter}</button>}
              {etape.nom === "priorite" && <button className="btn btn-clair btn-grand" onClick={recommencer}>{t.retour}</button>}
            </div>
          )}
        </footer>
      )}
    </>
  );
}

function Centre({ titre, texte, children }: { titre: string; texte?: string; children?: ReactNode }) {
  return (
    <main className="grid min-h-0 flex-1 place-content-center px-8 text-center" aria-live="polite">
      <h1 className="text-5xl">{titre}</h1>
      {texte && <p className="mt-5 text-2xl">{texte}</p>}
      {children}
    </main>
  );
}
