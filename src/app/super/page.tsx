import type { Metadata } from "next";
import Link from "next/link";
import { basculerOrganisation, changerLogoProduit, creerType, modifierType, nouvelleOrganisation, razDemo } from "@/app/actions-admin.ts";
import { Ajout, Case, Champ, Ligne, Onglets } from "@/composants/admin.tsx";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { EditeurReglages } from "@/composants/editeur-reglages.tsx";
import { ouvrirCible, reglables } from "@/lib/cible.ts";
import { sql } from "@/lib/db.ts";
import { lirePlateforme } from "@/lib/plateforme.ts";
import { enDemo } from "@/lib/demo.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import type { Modele } from "@/lib/reglages.ts";
import { exiger, type Utilisateur } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Super-administration" };

type Type = { id: number; nom: string; description: string; actif: boolean; modele: Modele };

export default async function Super({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const u = await exiger("super");
  const demande = (await searchParams).onglet;
  const onglet = demande === "types" || demande === "plateforme" ? demande : "organisations";
  const { nom } = await lirePlateforme();
  const types = await sql<Type[]>`select id, nom, description, actif, modele from types_etablissement order by nom`;
  return (
    <>
      <BarreEquipe nom={u.nom} accueil="/super" />
      <main className="mx-auto max-w-4xl px-5 py-8">
        <h1 className="text-4xl">{nom}, toutes les administrations</h1>
        <Onglets base="/super" actif={onglet} onglets={[["organisations", "Organisations"], ["types", "Types d’établissement"], ["plateforme", "Plateforme"]]} />
        <div className="mt-7">{onglet === "plateforme" ? <Plateforme u={u} /> : onglet === "types" ? <Types types={types} /> : <Organisations types={types.filter((t) => t.actif)} />}</div>
      </main>
    </>
  );
}

async function Organisations({ types }: { types: Type[] }) {
  const orgs = await sql<{ id: number; slug: string; nom: string; type_nom: string; actif: boolean; temporaire: boolean; sites: number }[]>`
    select o.id, o.slug, o.nom, o.type_nom, o.actif, (o.demo or o.ephemere) as temporaire, (select count(*)::int from sites s where s.organisation_id = o.id) as sites
    from organisations o order by o.actif desc, o.nom`;
  return (
    <>
      <ul className="carte divide-y divide-trait">
        {orgs.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <Link href={`/admin/${o.slug}`} className="text-xl font-bold underline underline-offset-4">{o.nom}</Link>
              <p className="text-gris">{o.type_nom}, {pluriel(o.sites, "site")}{enDemo() && o.temporaire && ", remise à zéro chaque nuit"}{!o.actif && <strong className="text-alerte">, suspendue</strong>}</p>
            </div>
            <Formulaire action={basculerOrganisation}>
              <input type="hidden" name="organisation" value={o.id} />
              <Envoyer className="btn btn-clair" confirmer={o.actif ? `Suspendre « ${o.nom} » ? Ses pages et ses comptes seront coupés.` : undefined}>{o.actif ? "Suspendre" : "Réactiver"}</Envoyer>
            </Formulaire>
          </li>
        ))}
        {!orgs.length && <li className="px-5 py-6 text-gris">Aucune organisation. Créez la première ci-dessous.</li>}
      </ul>
      <Ajout titre="Créer une organisation" ouvert={!orgs.length}>
        <Formulaire vider action={nouvelleOrganisation} className="space-y-6">
          <fieldset>
            <legend className="font-bold">Quel type d’établissement ?</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {types.map((t, i) => (
                <label key={t.id} className="flex cursor-pointer gap-3 rounded-lg border-2 border-trait p-4 has-checked:border-marque has-checked:bg-fond">
                  <input type="radio" name="type" value={t.id} defaultChecked={i === 0} className="mt-1 size-5 shrink-0 accent-(--marque)" />
                  <span><strong className="block">{t.nom}</strong><span className="text-base text-gris">{t.description}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <Champ nom="nom" libelle="Nom de l’administration" required maxLength={80} />
            <Champ nom="site" libelle="Premier site" required maxLength={80} placeholder="Siège" />
            <Champ nom="admin" libelle="Nom de l’administrateur" required maxLength={80} />
            <Champ nom="identifiant" libelle="Son identifiant de connexion" required maxLength={40} />
          </div>
          <Envoyer>Créer l’organisation</Envoyer>
        </Formulaire>
      </Ajout>
      {enDemo() && (
        <section className="carte mt-5 px-5 py-5">
          <h2 className="text-xl">Démonstration</h2>
          <p className="mt-1 text-gris">Chaque nuit, les établissements fictifs et tout ce qui a été créé avec le compte de démonstration sont effacés, puis réinstallés. Les autres organisations ne sont pas touchées.</p>
          <Formulaire action={razDemo} className="mt-4">
            <Envoyer className="btn btn-clair" confirmer="Effacer et réinstaller les établissements fictifs maintenant ?">Remettre à zéro maintenant</Envoyer>
          </Formulaire>
        </section>
      )}
    </>
  );
}

async function Types({ types }: { types: Type[] }) {
  const sites = await sql<{ id: number; nom: string; org: string }[]>`
    select s.id, s.nom, o.nom as org from sites s join organisations o on o.id = s.organisation_id order by o.nom, s.nom`;
  return (
    <>
      <p className="mb-5 text-gris">Un type préremplit une nouvelle organisation : vocabulaire, services, démarches, guichets, horaires et priorités.</p>
      <ul className="carte divide-y divide-trait">
        {types.map((t) => (
          <li key={t.id}>
            <Ligne titre={t.nom} inactif={!t.actif} detail={`${pluriel(t.modele.demarches.length, "démarche")}, ${pluriel(t.modele.services.length, "service")}, ${pluriel(t.modele.guichets.length, "guichet")}`}>
              <ul className="mb-6 space-y-1 text-base">
                {t.modele.demarches.map((d) => (
                  <li key={d.nom}><strong>{d.nom}</strong> : {d.etapes.map((e) => t.modele.services.find((s) => s.lettre === e)?.nom).join(" → ")}</li>
                ))}
              </ul>
              <Link href={`/super/types/${t.id}`} className="btn mb-6">Modifier son contenu et ses réglages</Link>
              <Formulaire action={modifierType} className="space-y-5">
                <input type="hidden" name="id" value={t.id} />
                <Champ nom="nom" libelle="Nom du type" defaultValue={t.nom} required maxLength={60} />
                <Champ nom="description" libelle="Description" defaultValue={t.description} maxLength={200} />
                <Case nom="actif" libelle="Proposer ce type à la création" defaultChecked={t.actif} />
                <Envoyer>Enregistrer</Envoyer>
              </Formulaire>
            </Ligne>
          </li>
        ))}
      </ul>
      <Ajout titre="Créer un type">
        <Formulaire vider action={creerType} className="space-y-5">
          <p className="text-gris">Partez d’un site déjà réglé, ou d’un type vide à remplir ensuite : préfecture, banque, université…</p>
          <Champ nom="nom" libelle="Nom du type" required maxLength={60} />
          <Champ nom="description" libelle="Description" maxLength={200} />
          <label className="block font-bold">Partir de
            <select name="site" className="champ mt-1.5 font-normal">{sites.map((s) => <option key={s.id} value={s.id}>{s.org}, {s.nom}</option>)}<option value="">Un type vide</option></select>
          </label>
          <Envoyer>Créer le type</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}

async function Plateforme({ u }: { u: Utilisateur }) {
  const ctx = (await ouvrirCible(u, { quoi: "plateforme", id: 0 }))!;
  const { logo } = await lirePlateforme();
  return (
    <>
      <EditeurReglages cible="plateforme:0" vues={[]} origine="d’origine"
        champs={reglables(u, ctx).filter(([cle]) => cle !== "raz" || enDemo()).map(([cle, def]) => ({ cle, def, valeur: ctx.couche[cle] ?? ctx.herite[cle], herite: ctx.herite[cle] }))} />
      <Formulaire vider action={changerLogoProduit} className="carte mt-5 space-y-4 px-6 py-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt="Logo actuel" className="size-20 rounded-lg border border-trait object-contain p-1" />}
        <Champ nom="logo" libelle="Logo du produit" aide="PNG, JPEG ou WebP, 200 Ko maximum." type="file" accept="image/png,image/jpeg,image/webp" />
        {logo && <Case nom="sanslogo" libelle="Revenir au logo d’origine" />}
        <Envoyer>Enregistrer le logo</Envoyer>
      </Formulaire>
    </>
  );
}
