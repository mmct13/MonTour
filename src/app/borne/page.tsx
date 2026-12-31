import type { Metadata } from "next";
import { cookies } from "next/headers";
import { activer } from "@/app/actions-borne.ts";
import { Habillage, Logo } from "@/composants/base.tsx";
import { Borne } from "@/composants/borne.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { borneDuJeton } from "@/lib/bornes.ts";
import { enDemo } from "@/lib/demo.ts";
import { direAttente } from "@/lib/domaine/estimation.ts";
import { ouverture } from "@/lib/domaine/horaires.ts";
import { demarchesOuvertes, etatFile, listerSites, siteParId } from "@/lib/file.ts";
import { orgImposee } from "@/lib/hote.ts";

export const metadata: Metadata = { title: "Borne d’accueil", robots: { index: false } };

export default async function PageBorne() {
  const b = await borneDuJeton((await cookies()).get("mt_borne")?.value);
  const s = b && (await siteParId(b.site_id));
  const org = await orgImposee();
  if (!s || (org && org !== s.org_slug)) return <Activation org={org} />;

  const [demarches, etat] = await Promise.all([demarchesOuvertes(s.id), etatFile(s.id)]);
  const e = ouverture(s.horaires, s.fermetures);
  return (
    <Habillage couleur={s.reglages.apparence.couleur} className="flex h-dvh flex-col overflow-hidden bg-fond select-none">
      <Direct site={s.id} />
      <header className="flex shrink-0 items-center gap-5 bg-marque px-8 py-5 text-sur-marque">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.logo && <img src={s.logo} alt="" className="size-20 rounded-lg bg-white object-contain p-1" />}
        <p className="font-titre text-3xl font-bold sm:text-4xl">{s.org_nom}<span className="block text-xl font-normal">{s.nom}</span></p>
      </header>
      <div className="pagne shrink-0" />
      <Borne
        ferme={e.ouvert || s.reglages.fonctionnement.horsHoraires ? null : e.texte}
        message={s.reglages.messages.accueil}
        priorites={s.reglages.priorites.map(({ cle, libelle }) => ({ cle, libelle }))}
        demarches={demarches.map((d) => ({ id: d.id, nom: d.nom, description: d.description, attente: direAttente(etat.parService.get(d.etapes[0]!) ?? null) }))}
      />
    </Habillage>
  );
}

async function Activation({ org }: { org: string | null }) {
  const demos = enDemo() ? [...new Map((await listerSites()).filter((s) => s.demo && (!org || s.org_slug === org)).map((s) => [s.org_slug, s.org_nom])).entries()] : [];
  return (
    <>
      <div className="bg-marque text-white"><div className="mx-auto max-w-md px-5 py-6"><Logo clair /></div></div>
      <div className="pagne" />
      <main className="mx-auto max-w-md px-5 py-10">
        <h1 className="text-4xl">Activer cette borne</h1>
        <p className="mt-2 text-gris">Le responsable crée le code dans les réglages du site, onglet « Bornes ». Il est valable 15 minutes.</p>
        <Formulaire action={activer} className="mt-7">
          <label className="block font-bold">Code d’activation
            <input name="code" required autoComplete="off" autoCapitalize="none" maxLength={12} placeholder="abcd-2345" className="champ mt-1.5 min-h-16 text-2xl font-normal tracking-widest" />
          </label>
          <div className="mt-6"><Envoyer className="btn btn-grand">Activer</Envoyer></div>
        </Formulaire>
        {demos.length > 0 && (
          <Formulaire action={activer} className="mt-10">
            <h2 className="text-xl">Essayer une borne de démonstration</h2>
            <div className="mt-3 grid gap-3">
              {demos.map(([slug, nom]) => <Envoyer key={slug} name="demo" value={slug} className="btn btn-clair">{nom}</Envoyer>)}
            </div>
          </Formulaire>
        )}
      </main>
    </>
  );
}
