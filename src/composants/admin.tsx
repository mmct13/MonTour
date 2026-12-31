import { deplacer } from "@/app/actions-admin.ts";
import { Envoyer, Formulaire } from "./formulaire.tsx";
import { Volet } from "./volet.tsx";
import Link from "next/link";
import type { ReactNode } from "react";

export function Onglets({ base, actif, onglets }: { base: string; actif: string; onglets: [string, string][] }) {
  return (
    <nav aria-label="Réglages" className="mt-7 flex gap-1 overflow-x-auto overflow-y-hidden border-b-2 border-trait">
      {onglets.map(([cle, nom]) => (
        <Link key={cle} href={`${base}?onglet=${cle}`} aria-current={cle === actif ? "page" : undefined}
          className="inline-flex min-h-12 shrink-0 items-center border-b-4 border-transparent px-4 font-bold text-gris hover:text-encre aria-[current=page]:border-marque aria-[current=page]:text-encre">
          {nom}
        </Link>
      ))}
    </nav>
  );
}

export function Champ({ nom, libelle, aide, type = "text", className, ...reste }: {
  nom: string; libelle: string; aide?: string; type?: string; className?: string;
  defaultValue?: string | number; required?: boolean; min?: number; max?: number; maxLength?: number; placeholder?: string; accept?: string;
}) {
  return (
    <label className={`block font-bold ${className ?? ""}`}>
      {libelle}
      {aide && <span className="block text-base font-normal text-gris">{aide}</span>}
      <input name={nom} type={type} className="champ mt-1.5 font-normal" {...reste} />
    </label>
  );
}

export function Zone({ nom, libelle, aide, defaultValue, lignes = 4 }: { nom: string; libelle: string; aide?: string; defaultValue?: string; lignes?: number }) {
  return (
    <label className="block font-bold">
      {libelle}
      {aide && <span className="block text-base font-normal text-gris">{aide}</span>}
      <textarea name={nom} rows={lignes} defaultValue={defaultValue} className="champ mt-1.5 font-normal" />
    </label>
  );
}

export function Case({ nom, libelle, aide, defaultChecked, value }: { nom: string; libelle: string; aide?: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
      <input type="checkbox" name={nom} value={value} defaultChecked={defaultChecked} className="mt-0.5 size-6 shrink-0 accent-(--marque)" />
      <span>{libelle}{aide && <span className="block text-base text-gris">{aide}</span>}</span>
    </label>
  );
}

/** Une ligne qui s'ouvre pour être modifiée sur place. */
export function Ligne({ titre, detail, droite, inactif, children }: { titre: ReactNode; detail?: ReactNode; droite?: ReactNode; inactif?: boolean; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-fond [&::-webkit-details-marker]:hidden">
        <span className={inactif ? "text-gris" : ""}>
          <span className="block font-bold">{titre}{inactif && " (désactivé)"}</span>
          {detail && <span className="block text-base text-gris">{detail}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-4 text-base">{droite}<span className="font-bold underline underline-offset-4 group-open:hidden">Modifier</span><span className="hidden font-bold underline underline-offset-4 group-open:inline">Fermer</span></span>
      </summary>
      <div className="border-t border-trait bg-fond/60 px-5 py-5">{children}</div>
    </details>
  );
}

export function Ajout({ titre, ouvert, children }: { titre: string; ouvert?: boolean; children: ReactNode }) {
  return (
    <Volet ouvert={ouvert}>
      <summary className="cursor-pointer px-5 py-4 font-bold hover:bg-fond">{titre}</summary>
      <div className="border-t border-trait px-5 py-5">{children}</div>
    </Volet>
  );
}

/** Une ligne de liste avec ses flèches d'ordre. */
export function Rangee({ site, quoi, id, premier, dernier, children }: { site: number; quoi: "demarches" | "guichets"; id: number; premier: boolean; dernier: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start">
      <Formulaire action={deplacer} className="flex shrink-0 flex-col py-2 pl-2 sm:flex-row sm:py-3 sm:pl-3">
        <input type="hidden" name="site" value={site} /><input type="hidden" name="quoi" value={quoi} /><input type="hidden" name="id" value={id} />
        <Envoyer className="size-11 cursor-pointer rounded-md text-xl hover:bg-fond disabled:opacity-30" name="sens" value="haut" disabled={premier} titre="Monter">↑</Envoyer>
        <Envoyer className="size-11 cursor-pointer rounded-md text-xl hover:bg-fond disabled:opacity-30" name="sens" value="bas" disabled={dernier} titre="Descendre">↓</Envoyer>
      </Formulaire>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
