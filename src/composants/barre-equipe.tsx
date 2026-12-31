import Link from "next/link";
import type { ReactNode } from "react";
import { seDeconnecter } from "@/app/actions-equipe.ts";
import { Logo } from "./base.tsx";
import { Envoyer, Formulaire } from "./formulaire.tsx";

export function BarreEquipe({ nom, accueil, children }: { nom: string; accueil: string; children?: ReactNode }) {
  return (
    <header>
      <div className="border-b border-trait bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
          <Link href={accueil}><Logo /></Link>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
            {children}
            <Link href="/compte" className="inline-flex min-h-11 items-center underline underline-offset-4">{nom}</Link>
            <Formulaire action={seDeconnecter}><Envoyer className="btn btn-clair min-h-11 py-1">Se déconnecter</Envoyer></Formulaire>
          </div>
        </div>
      </div>
      <div className="pagne" />
    </header>
  );
}
