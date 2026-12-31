import { choisirLangue } from "@/app/actions-usager.ts";

export type LangueProposee = { id: number; nom: string; code: string };

/** Rien ne s'affiche tant que l'établissement n'a qu'une langue. */
export function ChoixLangue({ langues, active }: { langues: LangueProposee[]; active: number | null }) {
  if (!langues.length) return null;
  return (
    <form action={choisirLangue} className="flex flex-wrap gap-x-1">
      {[{ id: 0, nom: "Français", code: "fr" }, ...langues].map((l) => {
        const ici = l.id === (active ?? 0);
        return <button key={l.id} name="langue" value={l.id} lang={l.code || undefined} aria-pressed={ici} className={`min-h-11 cursor-pointer rounded-md px-3 ${ici ? "font-bold underline underline-offset-4" : "hover:underline"}`}>{l.nom}</button>;
      })}
    </form>
  );
}
