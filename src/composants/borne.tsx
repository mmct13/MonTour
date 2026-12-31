"use client";

import { useCallback, useEffect, useState } from "react";
import { prendreALaBorne } from "@/app/actions-borne.ts";
import { epeler } from "@/lib/domaine/texte.ts";
import { ImpressionCachee } from "./impression.tsx";

type Demarche = { id: number; nom: string; description: string; attente: string };
type Etape =
  | { nom: "demarche" }
  | { nom: "priorite"; demarche: Demarche }
  | { nom: "envoi" }
  | { nom: "ticket"; jeton: string; numero: string }
  | { nom: "erreur"; texte: string };

function lire(phrases: string[]) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  for (const p of phrases) {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = "fr-FR";
    u.rate = 0.88;
    const voix = speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
    if (voix) u.voice = voix;
    speechSynthesis.speak(u);
  }
}

export function Borne({ demarches, priorites, message, ferme }: {
  demarches: Demarche[]; priorites: { cle: string; libelle: string }[]; message: string; ferme: string | null;
}) {
  const [etape, setEtape] = useState<Etape>({ nom: "demarche" });
  const recommencer = useCallback(() => { window.speechSynthesis?.cancel(); setEtape({ nom: "demarche" }); }, []);

  // Retour automatique : après le ticket, ou si la personne est partie.
  useEffect(() => {
    if (etape.nom === "demarche" || etape.nom === "envoi") return;
    const delai = etape.nom === "ticket" ? 15_000 : 45_000;
    let t = setTimeout(recommencer, delai);
    const prolonger = () => { clearTimeout(t); t = setTimeout(recommencer, delai); };
    window.addEventListener("pointerdown", prolonger);
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", prolonger); };
  }, [etape, recommencer]);

  const prendre = async (demarche: Demarche, priorite: string | null) => {
    setEtape({ nom: "envoi" });
    const r = await prendreALaBorne(demarche.id, priorite).catch(() => ({ erreur: "La connexion est interrompue. Adressez-vous à l’accueil." }));
    if ("erreur" in r) return setEtape({ nom: "erreur", texte: r.erreur });
    setEtape({ nom: "ticket", ...r });
    lire([`Votre numéro est ${epeler(r.numero)}.`, "Prenez votre ticket."]);
  };
  const choisir = (d: Demarche) => (priorites.length ? setEtape({ nom: "priorite", demarche: d }) : void prendre(d, null));

  if (ferme) return <Centre titre={ferme} texte="Les tickets seront disponibles à l’ouverture." />;
  if (etape.nom === "envoi") return <Centre titre="Un instant…" texte="Votre ticket se prépare." />;
  if (etape.nom === "erreur") return <Centre titre="Ticket non délivré" texte={etape.texte}><button className="btn btn-grand mt-10" onClick={recommencer}>Recommencer</button></Centre>;
  if (etape.nom === "ticket") return (
    <Centre titre="Votre numéro">
      <p className="numero text-[min(34vw,38vh)] text-marque">{etape.numero}</p>
      <p className="mt-8 text-3xl font-bold">Prenez votre ticket imprimé</p>
      <button className="btn btn-clair btn-grand mt-8" onClick={recommencer}>J’ai mon ticket</button>
      <ImpressionCachee jeton={etape.jeton} />
    </Centre>
  );

  const choixPriorite = [{ cle: "", libelle: "Non" }, ...priorites];
  const ecouter = () => lire(etape.nom === "demarche"
    ? [message, "Que venez-vous faire ? Touchez votre choix.", ...demarches.map((d) => `${d.nom}. ${d.description}`)].filter(Boolean)
    : ["Êtes-vous prioritaire ?", ...choixPriorite.map((p) => p.libelle)]);

  return (
    <>
      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-7 sm:px-10">
        {etape.nom === "demarche" ? (
          <>
            {message && <p className="mb-6 rounded-lg border-l-8 border-alerte bg-white px-6 py-4 text-2xl font-bold">{message}</p>}
            <h1 className="text-4xl sm:text-5xl">Que venez-vous faire ?</h1>
            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              {demarches.map((d) => (
                <button key={d.id} onClick={() => choisir(d)} className="min-h-36 cursor-pointer rounded-xl border-2 border-marque bg-white px-7 py-6 text-left active:bg-marque active:text-sur-marque">
                  <span className="block font-titre text-3xl font-bold">{d.nom}</span>
                  <span className="mt-1 block text-xl">{d.description}</span>
                  <span className="mt-2 block text-xl font-bold">{d.attente}</span>
                </button>
              ))}
              {!demarches.length && <p className="text-2xl">Aucune démarche n’est proposée. Adressez-vous à l’accueil.</p>}
            </div>
          </>
        ) : (
          <>
            <h1 className="text-4xl sm:text-5xl">Êtes-vous prioritaire ?</h1>
            <p className="mt-2 text-2xl">{etape.demarche.nom}</p>
            <div className="mt-7 grid gap-5">
              {choixPriorite.map((p) => (
                <button key={p.cle} onClick={() => void prendre(etape.demarche, p.cle || null)} className="min-h-24 cursor-pointer rounded-xl border-2 border-marque bg-white px-7 py-5 text-left font-titre text-3xl font-bold active:bg-marque active:text-sur-marque">{p.libelle}</button>
              ))}
            </div>
          </>
        )}
      </main>
      <footer className="flex shrink-0 gap-4 border-t border-trait bg-white px-6 py-4 sm:px-10">
        <button className="btn btn-clair btn-grand" onClick={ecouter}>Écouter</button>
        {etape.nom === "priorite" && <button className="btn btn-clair btn-grand" onClick={recommencer}>Retour</button>}
      </footer>
    </>
  );
}

function Centre({ titre, texte, children }: { titre: string; texte?: string; children?: React.ReactNode }) {
  return (
    <main className="grid min-h-0 flex-1 place-content-center px-8 text-center" aria-live="polite">
      <h1 className="text-5xl">{titre}</h1>
      {texte && <p className="mt-5 text-2xl">{texte}</p>}
      {children}
    </main>
  );
}
