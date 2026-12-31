import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { seConnecter } from "@/app/actions-equipe.ts";
import { Habillage, Logo } from "@/composants/base.tsx";
import { ChampsConnexion } from "@/composants/champs-connexion.tsx";
import { Formulaire } from "@/composants/formulaire.tsx";
import { sql } from "@/lib/db.ts";
import { COMPTES_DEMO, enDemo, MOT_DE_PASSE_DEMO } from "@/lib/demo.ts";
import { orgImposee } from "@/lib/hote.ts";
import { accueilDe, utilisateur } from "@/lib/session.ts";
import { resoudre, type Brut } from "@/lib/catalogue.ts";

export const metadata: Metadata = { title: "Connexion" };

export default async function Connexion() {
  const u = await utilisateur();
  if (u) redirect(accueilDe(u));
  const slug = await orgImposee();
  const [o] = slug ? await sql<{ nom: string; logo: string | null; base: Brut; reglages: Brut; type_nom: string; demo: boolean }[]>`
    select nom, logo, base, reglages, type_nom, demo from organisations where slug = ${slug} and actif` : [];
  if (slug && !o) notFound();
  const comptes = !enDemo() ? [] : o ? COMPTES_DEMO.filter((c) => o.demo && c.ou === o.type_nom) : COMPTES_DEMO;
  return (
    <Habillage o={resoudre(o?.base ?? {}, o?.reglages ?? {})}>
      <div className="bg-marque text-sur-marque">
        <Link href="/" className="mx-auto flex max-w-md items-center gap-4 px-5 py-6 font-titre text-2xl font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {o?.logo && <img src={o.logo} alt="" className="size-14 rounded-lg bg-white object-contain p-1" />}
          {o ? o.nom : <Logo clair />}
        </Link>
      </div>
      <div className="pagne" />
      <main className="mx-auto max-w-md px-5 py-10">
        <h1 className="text-4xl">Connexion</h1>
        <p className="mt-2 text-gris">Réservée aux agents et aux responsables.{!o && <> Utilisez l’adresse de votre établissement, ou ajoutez son nom à votre identifiant, par exemple <strong>accueil@mon-etablissement</strong>.</>}{o && <> Pour prendre un ticket, <Link href="/" className="underline">allez à l’accueil</Link>.</>}</p>
        <Formulaire action={seConnecter} className="mt-7">
          <ChampsConnexion demo={comptes.length ? { comptes, motDePasse: MOT_DE_PASSE_DEMO } : null} />
        </Formulaire>
      </main>
    </Habillage>
  );
}
