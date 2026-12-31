"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { accueillir, type Arrivee } from "@/app/actions-rdv.ts";
import { Envoyer } from "./formulaire.tsx";
import { ImpressionCachee } from "./impression.tsx";

export type LigneRdv = { jeton: string; heure: string; code: string; demarche: string; numero: string | null; tard: boolean; situation: "attendu" | "absent" | "arrive" };
const SITUATIONS: [LigneRdv["situation"], string][] = [["attendu", "Attendus"], ["absent", "Absents"], ["arrive", "Arrivés"]];

/** Rendez-vous du jour : confirmer une arrivée dans la liste ou par le code, et voir qui manque. */
export function RendezVousDuJour({ lignes, imprimer, reserver }: { lignes: LigneRdv[]; imprimer: boolean; reserver: boolean }) {
  const [r, agir] = useActionState<Arrivee, FormData>(accueillir, null);
  const [papier, setPapier] = useState({ jeton: "", fois: 0 });
  const [vue, setVue] = useState<LigneRdv["situation"]>("attendu");
  const montrees = lignes.filter((x) => x.situation === vue);
  return (
    <section className="mt-9" aria-labelledby="rdv-jour">
      <h2 id="rdv-jour" className="text-2xl">Rendez-vous du jour</h2>
      <div className="carte mt-5">
        <form action={agir} className="px-5 py-5">
          <label className="block font-bold" htmlFor="code-rdv">Une personne arrive : son code</label>
          <div className="mt-1.5 flex gap-3">
            <input id="code-rdv" name="code" required inputMode="numeric" autoComplete="off" maxLength={200} placeholder="123 456" className="champ numero min-w-0 text-xl" />
            <Envoyer>Accueillir</Envoyer>
          </div>
          <div aria-live="polite" className="empty:hidden">
            {r?.erreur && <p className="mt-3 font-bold text-alerte">{r.erreur}</p>}
            {r?.jeton && <p className="mt-3">Ticket <strong className="numero text-3xl">{r.numero}</strong>, à donner à la personne. {imprimer && <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => setPapier((p) => ({ jeton: r.jeton!, fois: p.fois + 1 }))}>Imprimer</button>}</p>}
          </div>
        </form>
        <div className="flex border-t border-trait" role="group" aria-label="Filtrer les rendez-vous">
          {SITUATIONS.map(([cle, nom]) => (
            <button key={cle} type="button" aria-pressed={vue === cle} onClick={() => setVue(cle)}
              className="min-h-12 flex-1 cursor-pointer border-b-4 border-transparent px-1 text-base text-gris aria-pressed:border-marque aria-pressed:font-bold aria-pressed:text-encre">{nom} ({lignes.filter((x) => x.situation === cle).length})</button>
          ))}
        </div>
        <ul className="max-h-96 divide-y divide-trait overflow-y-auto">
          {montrees.map((x) => (
            <li key={x.jeton} className="flex items-center gap-4 px-5 py-3">
              <span className="numero w-20 shrink-0 text-xl">{x.heure}</span>
              <span className="min-w-0 flex-1 text-base leading-snug"><span className="block">{x.demarche}</span>
                <span className="text-gris">{x.numero ? `Ticket ${x.numero}` : `Code ${x.code}`}{x.tard && ", en retard"}</span></span>
              {x.situation !== "arrive" && (
                <form action={agir}><input type="hidden" name="jeton" value={x.jeton} /><Envoyer className="btn btn-clair min-h-11 px-3 py-1 text-base">Arrivé</Envoyer></form>
              )}
            </li>
          ))}
          {!montrees.length && <li className="px-5 py-5 text-gris">Personne dans cette liste.</li>}
        </ul>
      </div>
      {reserver && <Link href="/agent/rendez-vous" className="btn btn-clair mt-4 w-full">Prendre un rendez-vous pour quelqu’un</Link>}
      {papier.jeton && <ImpressionCachee key={papier.fois} jeton={papier.jeton} />}
    </section>
  );
}
