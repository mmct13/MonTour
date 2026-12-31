import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Onglets } from "@/composants/admin.tsx";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { EditeurType } from "@/composants/editeur-type.tsx";
import { ICONES } from "@/composants/icone.tsx";
import { Reglages } from "@/composants/reglages.tsx";
import { ouvrirCible } from "@/lib/cible.ts";
import { exiger } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Type d’établissement" };

export default async function PageType({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ onglet?: string; groupe?: string }> }) {
  const u = await exiger("super");
  const id = Number((await params).id);
  const ctx = Number.isSafeInteger(id) ? await ouvrirCible(u, { quoi: "type", id }) : undefined;
  if (!ctx) notFound();
  const { onglet, groupe } = await searchParams;
  const base = `/super/types/${id}`;
  const { horaires, services, demarches, guichets } = ctx.exemple.modele!;
  return (
    <>
      <BarreEquipe nom={u.nom} accueil="/super" />
      <main className={`mx-auto px-5 py-8 ${groupe ? "max-w-6xl" : "max-w-4xl"}`}>
        <Link href="/super?onglet=types" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← Types d’établissement</Link>
        <h1 className="text-4xl">{ctx.exemple.nom}</h1>
        <p className="mt-2 text-gris">Point de départ des nouvelles organisations. Celles déjà créées ne changent pas.</p>
        <Onglets base={base} actif={onglet === "reglages" ? "reglages" : "contenu"} onglets={[["contenu", "Services et démarches"], ["reglages", "Réglages"]]} />
        <div className="mt-7">
          {onglet === "reglages" ? <Reglages u={u} ctx={ctx} base={`${base}?onglet=reglages`} groupe={groupe} intro="Valeurs de départ pour ce type d’établissement." />
            : <EditeurType id={id} depart={{ horaires, services, demarches, guichets }} icones={Object.entries(ICONES).map(([c, [n]]) => [c, n])} />}
        </div>
      </main>
    </>
  );
}
