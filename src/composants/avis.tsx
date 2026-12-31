import { noterVisite } from "@/app/actions-usager.ts";
import { Envoyer, Formulaire } from "./formulaire.tsx";

export const NOTES = [
  { note: 3, libelle: "Satisfait", bouche: "M10 19q6 6 12 0" },
  { note: 2, libelle: "Moyen", bouche: "M10 20.5h12" },
  { note: 1, libelle: "Pas satisfait", bouche: "M10 22.5q6-6 12 0" },
];

export function Visage({ bouche, className }: { bouche: string; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="16" cy="16" r="13.5" /><path d={bouche} />
      <circle cx="11.5" cy="12.5" r="1" fill="currentColor" /><circle cx="20.5" cy="12.5" r="1" fill="currentColor" />
    </svg>
  );
}

/** Trois visages, un seul geste. Fonctionne aussi pour un ticket papier, par son QR code. */
export function Avis({ jeton, note }: { jeton: string; note: number | null }) {
  return (
    <section className="carte mt-5 px-5 py-6 text-center">
      <h2 className="text-2xl">Comment s’est passée votre visite ?</h2>
      <Formulaire action={noterVisite}>
        <input type="hidden" name="jeton" value={jeton} />
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {NOTES.map((n) => (
            <Envoyer key={n.note} name="note" value={String(n.note)} actif={note === n.note}
              className={`btn flex-col px-1 py-4 text-base leading-tight ${note === n.note ? "" : "btn-clair"}`}>
              <Visage bouche={n.bouche} className="size-14" />{n.libelle}
            </Envoyer>
          ))}
        </div>
      </Formulaire>
      <p role="status" className="mt-4 text-gris">{note ? "Merci, votre avis est enregistré." : "Votre réponse ne contient ni nom ni numéro de téléphone."}</p>
    </section>
  );
}
