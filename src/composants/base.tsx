import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { encreSur } from "@/lib/domaine/texte.ts";

export function Logo({ clair = false }: { clair?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-titre text-2xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden>
        <path d="M4 5h24a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8V7a2 2 0 0 1 2-2z" fill={clair ? "#fff" : "#00664a"} />
        <path d="M10 16l6-6 6 6-6 6z" fill="none" stroke={clair ? "#00664a" : "#fff"} strokeWidth="2.2" />
        <path d="M13.500 16l2.500-2.500 2.500 2.500-2.500 2.500z" fill="#ff8a1f" />
      </svg>
      Mon Tour
    </span>
  );
}

/** Applique la couleur choisie par l'administration à tout ce qu'il contient. */
export function Habillage({ couleur, children, className }: { couleur: string; children: ReactNode; className?: string }) {
  return (
    <div className={className} style={{ "--marque": couleur, "--sur-marque": encreSur(couleur) } as CSSProperties}>
      {children}
    </div>
  );
}

export function EnTeteLieu({ organisation, site, logo, retour, retourTexte, children }: {
  organisation: string; site?: string; logo: string | null; retour?: string; retourTexte?: string; children?: ReactNode;
}) {
  return (
    <header>
      <div className="bg-marque text-sur-marque">
        <div className="mx-auto max-w-3xl px-5 pt-4 pb-7">
          {retour && <Link href={retour} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← {retourTexte}</Link>}
          <div className="mt-3 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo && <img src={logo} alt="" className="size-16 rounded-lg bg-white object-contain p-1" />}
            <div>
              <h1 className="text-3xl sm:text-4xl">{organisation}</h1>
              {site && <p className="mt-1 text-xl">{site}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
      <div className="pagne" />
    </header>
  );
}

export function PiedPublic() {
  return (
    <footer className="mx-auto max-w-3xl px-5 py-10 text-gris">
      Mon Tour, les files d’attente sans la file. Aucun nom ni numéro de téléphone n’est demandé.
    </footer>
  );
}
