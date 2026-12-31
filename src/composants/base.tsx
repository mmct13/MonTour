import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Options } from "@/lib/catalogue.ts";
import { encreSur } from "@/lib/domaine/texte.ts";
import { lirePlateforme } from "@/lib/plateforme.ts";
import type { Voix } from "@/lib/voix.ts";

export async function Logo({ clair = false }: { clair?: boolean }) {
  const p = await lirePlateforme();
  return (
    <span className="inline-flex items-center gap-2.5 font-titre text-2xl font-extrabold tracking-tight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.logo ? <img src={p.logo} alt="" className={`size-10 rounded-md object-contain ${clair ? "bg-white p-0.5" : ""}`} /> : (
        <svg viewBox="0 0 32 32" className="size-9" aria-hidden>
          <path d="M4 5h24a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8V7a2 2 0 0 1 2-2z" fill={clair ? "#fff" : "#00664a"} />
          <path d="M10 16l6-6 6 6-6 6z" fill="none" stroke={clair ? "#00664a" : "#fff"} strokeWidth="2.2" />
          <path d="M13.500 16l2.500-2.500 2.500 2.500-2.500 2.500z" fill="#ff8a1f" />
        </svg>
      )}
      {p.nom}
    </span>
  );
}

/** Écritures à la place du couple Sansation et Kumbh Sans, réglé dans globals.css. */
const POLICES: Record<string, string> = {
  kumbh: 'var(--police-kumbh), "Noto Sans Variable", sans-serif',
  sansation: 'var(--police-sansation), "Noto Sans Variable", sans-serif',
  atkinson: '"Atkinson Hyperlegible Next Variable", "Noto Sans Variable", sans-serif', noto: '"Noto Sans Variable", sans-serif', systeme: "system-ui, sans-serif",
};

/** Applique les couleurs et le style choisis par l'administration à tout ce qu'il contient. */
export function Habillage({ o, children, className, langue }: { o: Options; children: ReactNode; className?: string; langue?: string }) {
  const marque = o["apparence.couleur"], accent = o["apparence.accent"], police = POLICES[o["apparence.police"]];
  return (
    <div className={className} lang={langue || undefined} data-motif={o["apparence.motif"]} style={{
      "--marque": marque, "--sur-marque": encreSur(marque), "--marque-texte": encreSur(marque) === "#ffffff" ? marque : "var(--color-encre)", "--appel": accent, "--sur-appel": encreSur(accent),
      ...(police && { fontFamily: police, "--font-titre": police }),
    } as CSSProperties}>
      {children}
    </div>
  );
}

export function EnTeteLieu({ organisation, site, logo, image, retour, retourTexte, langues, children }: {
  organisation: string; site?: string; logo: string | null; image?: string | null; retour?: string; retourTexte?: string; langues?: ReactNode; children?: ReactNode;
}) {
  return (
    <header>
      <div className="bg-marque text-sur-marque">
        <div className="mx-auto max-w-3xl px-5 pt-4 pb-7">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            {retour ? <Link href={retour} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← {retourTexte}</Link> : <span />}
            {langues}
          </div>
          <div className="mt-3 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo && <img src={logo} alt="" className="size-16 rounded-lg bg-white object-contain p-1" />}
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl">{organisation}</h1>
              {site && <p className="mt-1 text-xl">{site}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
      <div className="pagne" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image && <img src={image} alt="" className="mx-auto h-44 w-full max-w-6xl object-cover sm:h-64" />}
    </header>
  );
}

export function PiedPublic({ v, prive = true }: { v: Voix; prive?: boolean }) {
  return <footer className="mx-auto max-w-3xl px-5 py-10 text-gris">{v.t("pied")} {prive && v.t("pied.prive")}</footer>;
}
