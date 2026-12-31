import Link from "next/link";
import { ajouterLangue, enregistrerLangue } from "@/app/actions-admin.ts";
import { CATALOGUE, GROUPES, type CleTexte, type Options } from "@/lib/catalogue.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import { listerSites } from "@/lib/file.ts";
import { langues, nomsATraduire, type Langue } from "@/lib/langues.ts";
import { CLES_TEXTE } from "@/lib/voix.ts";
import { Ajout, Case, Champ } from "./admin.tsx";
import { Envoyer, Formulaire } from "./formulaire.tsx";

const CODE = "Facultatif : « en » pour l’anglais. Sert à la lecture à voix haute, si l’appareil connaît la langue.";
const EXCLUS = new Set(["ecran", "impression.message"]);

export async function Langues({ organisation, slug, options, ouverte }: { organisation: number; slug: string; options: Options; ouverte: number }) {
  const [liste, sites] = await Promise.all([langues(organisation, true), listerSites(slug)]);
  const noms = await nomsATraduire(organisation, [{ o: options }, ...sites]);
  const cles = CLES_TEXTE.filter((c) => !EXCLUS.has(CATALOGUE[c].groupe) && !EXCLUS.has(c) && options[c]);
  const l = liste.find((x) => x.id === ouverte);
  const base = `/admin/${slug}?onglet=langues`;
  if (l) return <Traduire key={l.id} l={l} organisation={organisation} base={base} cles={cles} noms={noms} options={options} />;
  const total = cles.length + noms.length;
  return (
    <>
      <p className="mb-5 text-gris">Le français est la langue d’origine. Dans une autre langue, un texte pas encore traduit reste en français. L’écran TV reste en français.</p>
      <ul className="carte divide-y divide-trait">
        <li className="px-5 py-4 text-xl font-bold">Français</li>
        {liste.map((x) => {
          const faits = cles.filter((c) => x.textes[c]).length + noms.filter((n) => x.textes[`=${n}`]).length;
          return (
            <li key={x.id}><Link href={`${base}&langue=${x.id}`} className="flex flex-wrap items-center justify-between gap-x-6 px-5 py-4 hover:bg-fond">
              <span><strong className="block text-xl">{x.nom}</strong><span className="text-gris">{x.actif ? "Proposée aux usagers" : "Pas encore proposée"}</span></span>
              <span>{faits} textes traduits sur {total}</span>
            </Link></li>
          );
        })}
      </ul>
      <Ajout titre="Ajouter une langue">
        <Formulaire vider action={ajouterLangue} className="space-y-5">
          <input type="hidden" name="organisation" value={organisation} />
          <Champ nom="nom" libelle="Nom, dans cette langue" required maxLength={30} placeholder="English, Dioula, Baoulé…" />
          <Champ nom="code" libelle="Code de la voix" aide={CODE} maxLength={8} />
          <Envoyer>Ajouter</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}

function Traduire({ l, organisation, base, cles, noms, options }: { l: Langue; organisation: number; base: string; cles: CleTexte[]; noms: string[]; options: Options }) {
  const groupes = [
    { nom: "Vos démarches, services et guichets", lignes: noms.map((n) => ({ cle: `=${n}`, origine: n })) },
    ...GROUPES.map((g) => ({ nom: g.nom, lignes: cles.filter((c) => CATALOGUE[c].groupe === g.cle).map((c) => ({ cle: c as string, origine: options[c] })) })),
  ].filter((g) => g.lignes.length);
  return (
    <>
      <Link href={base} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← Toutes les langues</Link>
      <h2 className="mt-1 mb-6 text-3xl">{l.nom}</h2>
      <Formulaire action={enregistrerLangue} className="space-y-5">
        <input type="hidden" name="organisation" value={organisation} /><input type="hidden" name="id" value={l.id} />
        <div className="carte space-y-5 px-6 py-6">
          <Champ nom="nom" libelle="Nom, dans cette langue" defaultValue={l.nom} required maxLength={30} />
          <Champ nom="code" libelle="Code de la voix" aide={CODE} defaultValue={l.code} maxLength={8} />
          <Case nom="actif" libelle="Proposer cette langue aux usagers" defaultChecked={l.actif} />
        </div>
        {groupes.map((g) => {
          const manque = g.lignes.filter((x) => !l.textes[x.cle]).length;
          return (
            <details key={g.nom} className="carte">
              <summary className="flex cursor-pointer flex-wrap justify-between gap-x-6 px-5 py-4 hover:bg-fond"><strong>{g.nom}</strong><span className="text-gris">{manque ? pluriel(manque, "texte à traduire", "textes à traduire") : "Tout est traduit"}</span></summary>
              <div className="space-y-4 border-t border-trait px-5 py-5">
                {g.lignes.map((x) => (
                  <label key={x.cle} className="grid gap-x-5 gap-y-1 sm:grid-cols-2 sm:items-center">{x.origine}
                    <input key={l.textes[x.cle]} name={`t:${x.cle}`} lang={l.code || undefined} defaultValue={l.textes[x.cle]} maxLength={600} className="champ" />
                  </label>
                ))}
              </div>
            </details>
          );
        })}
        <div className="flex flex-wrap gap-3">
          <Envoyer>Enregistrer</Envoyer>
          <Envoyer className="btn btn-clair" name="geste" value="retirer" confirmer={`Retirer « ${l.nom} » et toutes ses traductions ?`}>Retirer cette langue</Envoyer>
        </div>
      </Formulaire>
    </>
  );
}
