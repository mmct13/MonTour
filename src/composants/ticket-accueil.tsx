"use client";

import { useActionState } from "react";
import { creerPourQuelquun, type TicketAccueil } from "@/app/actions-equipe.ts";
import { Envoyer } from "./formulaire.tsx";
import { ImpressionCachee } from "./impression.tsx";

export function TicketAccueil({ demarches, priorites, imprimer }: { demarches: { id: number; nom: string }[]; priorites: { cle: string; libelle: string }[]; imprimer: boolean }) {
  const [r, agir] = useActionState<TicketAccueil, FormData>(creerPourQuelquun, null);
  return (
    <details className="carte mt-5">
      <summary className="cursor-pointer px-5 py-4 font-bold hover:bg-fond">Donner un ticket à quelqu’un</summary>
      <form action={agir} className="space-y-4 border-t border-trait px-5 py-5">
        <label className="block font-bold">Démarche
          <select name="demarche" className="champ mt-1.5 font-normal">{demarches.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}</select>
        </label>
        {priorites.length > 0 && (
          <label className="block font-bold">Priorité
            <select name="priorite" className="champ mt-1.5 font-normal"><option value="">Aucune</option>{priorites.map((p) => <option key={p.cle} value={p.cle}>{p.libelle}</option>)}</select>
          </label>
        )}
        <Envoyer className="btn w-full">{imprimer ? "Créer et imprimer" : "Créer le ticket"}</Envoyer>
        <div aria-live="polite">
          {r?.erreur && <p className="font-bold text-alerte">{r.erreur}</p>}
          {r?.jeton && <p><strong className="numero text-3xl">{r.numero}</strong> est dans la file. {imprimer && <a href={`/ticket/${r.jeton}/imprimer?auto=1`} target="_blank" className="underline">Réimprimer</a>}</p>}
        </div>
      </form>
      {imprimer && r?.jeton && <ImpressionCachee jeton={r.jeton} />}
    </details>
  );
}
