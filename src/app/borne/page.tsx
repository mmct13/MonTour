import type { Metadata } from "next";
import { cookies } from "next/headers";
import { activer } from "@/app/actions-borne.ts";
import { Logo } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { borneDuJeton } from "@/lib/bornes.ts";
import { enDemo } from "@/lib/demo.ts";
import { demarchesOuvertes, etatFile, listerSites, siteParId } from "@/lib/file.ts";
import { orgImposee } from "@/lib/hote.ts";
import { langues, voixDe } from "@/lib/langues.ts";
import { VueBorne } from "@/vues/borne.tsx";

export const metadata: Metadata = { title: "Borne d’accueil", robots: { index: false } };

export default async function PageBorne() {
  const b = await borneDuJeton((await cookies()).get("mt_borne")?.value);
  const s = b && (await siteParId(b.site_id));
  const org = await orgImposee();
  if (!s || !s.o["module.borne"] || (org && org !== s.org_slug)) return <Activation org={org} />;

  const [demarches, etat, autres, v] = await Promise.all([demarchesOuvertes(s.id), etatFile(s.id), s.o["module.langues"] ? langues(s.organisation_id) : [], voixDe(s)]);
  const liste = [{ id: null, nom: "Français", code: "fr", v }, ...(await Promise.all(autres.map(async ({ id, nom, code }) => ({ id, nom, code, v: await voixDe(s, id) }))))];
  return <><Direct site={s.id} /><VueBorne s={s} demarches={demarches} etat={etat} langues={liste} /></>;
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
