import Link from "next/link";
import { memeValeur } from "@/lib/catalogue.ts";
import { ecrireCible, groupesDe, reglables, type Contexte } from "@/lib/cible.ts";
import type { Utilisateur } from "@/lib/session.ts";
import { EditeurReglages } from "./editeur-reglages.tsx";
import { pluriel } from "@/lib/domaine/texte.ts";

/** Liste des groupes de réglages, puis un groupe avec son aperçu. */
export function Reglages({ u, ctx, base, groupe, intro }: { u: Utilisateur; ctx: Contexte; base: string; groupe?: string; intro: string }) {
  const groupes = groupesDe(reglables(u, ctx));
  const g = groupes.find((x) => x.cle === groupe);
  const valeur = (cle: string) => (cle in ctx.couche ? ctx.couche[cle] : ctx.herite[cle]);
  if (!g) return (
    <>
      <p className="mb-5 text-gris">{intro}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {groupes.map((x) => {
          const n = x.defs.filter(([cle]) => !memeValeur(valeur(cle), ctx.herite[cle])).length;
          return (
            <li key={x.cle}>
              <Link href={`${base}&groupe=${x.cle}`} className="carte block h-full px-5 py-4 hover:border-marque">
                <strong className="block text-xl">{x.nom}</strong>
                <span className="block text-base text-gris">{x.aide}</span>
                {n > 0 && <span className="mt-1 block text-base font-bold">{pluriel(n, "réglage adapté", "réglages adaptés")}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
  return (
    <>
      <Link href={base} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← Tous les réglages</Link>
      <h2 className="mt-1 text-3xl">{g.nom}</h2>
      <p className="mt-1 mb-6 text-gris">{g.aide}</p>
      <EditeurReglages key={g.cle} cible={ecrireCible(ctx.cible)} vues={g.vues ?? []} origine={ctx.origine}
        champs={g.defs.map(([cle, def]) => ({ cle, def, valeur: valeur(cle), herite: ctx.herite[cle] }))} />
    </>
  );
}
