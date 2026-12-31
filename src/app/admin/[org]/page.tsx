import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ajouterSite, enregistrerIdentite } from "@/app/actions-admin.ts";
import { Ajout, Case, Champ, Onglets } from "@/composants/admin.tsx";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Habillage } from "@/composants/base.tsx";
import { Equipe } from "@/composants/equipe.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { Langues } from "@/composants/langues.tsx";
import { Reglages } from "@/composants/reglages.tsx";
import { Statistiques } from "@/composants/statistiques.tsx";
import { ouvrirCible } from "@/lib/cible.ts";
import type { Cle } from "@/lib/catalogue.ts";
import { sql } from "@/lib/db.ts";
import { fuseau } from "@/lib/domaine/horaires.ts";
import { lirePeriode } from "@/lib/domaine/statistiques.ts";
import { attenteParSite } from "@/lib/file.ts";
import { adressePublique } from "@/lib/hote.ts";
import { accueilDe, exiger, peutRegler } from "@/lib/session.ts";
import { optionsOrganisation } from "@/lib/sites.ts";

export const metadata: Metadata = { title: "Administration" };

type Org = { id: number; slug: string; nom: string; type_nom: string; logo: string | null; image_v: string | null; demo: boolean };
const ONGLETS: [string, string, Cle?][] = [["sites", "Sites"], ["statistiques", "Statistiques", "module.statistiques"], ["equipe", "Équipe"], ["reglages", "Réglages"], ["langues", "Langues", "module.langues"], ["identite", "Nom et logo"], ["journal", "Journal"]];

export default async function AdminOrganisation({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ onglet?: string; periode?: string; groupe?: string; langue?: string }> }) {
  const u = await exiger("super", "admin");
  const [o] = await sql<Org[]>`select id, slug, nom, type_nom, logo, image_v, demo from organisations where slug = ${(await params).org}`;
  if (!o || !peutRegler(u, o.id)) notFound();
  const adresse = await adressePublique(o.slug);
  const { onglet: demande, periode, groupe, langue } = await searchParams;
  const options = await optionsOrganisation(o.id);
  const onglets = ONGLETS.filter(([, , module]) => !module || options[module]).map(([c, n]): [string, string] => [c, n]);
  const onglet = onglets.some(([c]) => c === demande) ? demande! : "sites";
  const ctx = onglet === "reglages" ? await ouvrirCible(u, { quoi: "org", id: o.id }) : undefined;
  return (
    <Habillage o={options}>
      <BarreEquipe nom={u.nom} accueil={accueilDe(u)} />
      <main className={`mx-auto px-5 py-8 ${groupe && ctx ? "max-w-6xl" : "max-w-4xl"}`}>
        <p className="text-gris">{o.type_nom}</p>
        <h1 className="text-4xl">{o.nom}</h1>
        <p className="mt-2">Votre adresse : <a href={adresse} className="font-bold break-all underline underline-offset-4">{adresse.replace(/^https?:../, "")}</a></p>
        <Onglets base={`/admin/${o.slug}`} actif={onglet} onglets={onglets} />
        <div className="mt-7">
          {onglet === "sites" && <Sites o={o} />}
          {onglet === "statistiques" && (
            <Statistiques org={o.slug} demo={o.demo} o={options} periode={lirePeriode(periode, options["stats.periodes"])}
              sites={await sql<{ id: number; nom: string; slug: string }[]>`select id, nom, slug from sites where organisation_id = ${o.id} order by nom`} />
          )}
          {onglet === "equipe" && <Equipe u={u} organisation={o.id} />}
          {ctx && <Reglages u={u} ctx={ctx} base={`/admin/${o.slug}?onglet=reglages`} groupe={groupe} intro="Ces réglages valent pour tous les sites. Un site peut avoir ses exceptions dans ses propres réglages." />}
          {onglet === "langues" && <Langues organisation={o.id} slug={o.slug} options={options} ouverte={Number(langue)} />}
          {onglet === "identite" && <Identite o={o} />}
          {onglet === "journal" && <Journal o={o} />}
        </div>
      </main>
    </Habillage>
  );
}

async function Sites({ o }: { o: Org }) {
  const [sites, attente] = await Promise.all([
    sql<{ id: number; slug: string; nom: string; adresse: string; actif: boolean }[]>`select id, slug, nom, adresse, actif from sites where organisation_id = ${o.id} order by nom`,
    attenteParSite(),
  ]);
  return (
    <>
      <ul className="carte divide-y divide-trait">
        {sites.map((s) => (
          <li key={s.id}>
            <Link href={`/admin/${o.slug}/${s.slug}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-fond">
              <span><span className="block text-xl font-bold">{s.nom}{!s.actif && " (désactivé)"}</span><span className="text-gris">{s.adresse}</span></span>
              <span className="shrink-0 text-gris"><strong className="numero text-2xl text-encre">{attente.get(s.id) ?? 0}</strong> en attente</span>
            </Link>
          </li>
        ))}
      </ul>
      <Ajout titre="Ajouter un site">
        <Formulaire vider action={ajouterSite} className="space-y-5">
          <input type="hidden" name="organisation" value={o.id} />
          <Champ nom="nom" libelle="Nom du site" required maxLength={80} />
          <Champ nom="adresse" libelle="Adresse ou repère" maxLength={160} />
          <label className="block font-bold">Partir de
            <span className="block text-base font-normal text-gris">Copie les services, démarches, guichets et horaires. Les agents ne sont pas copiés.</span>
            <select name="source" className="champ mt-1.5 font-normal">
              {sites.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
              <option value="">Un site vide</option>
            </select>
          </label>
          <Envoyer>Créer le site</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}

function Identite({ o }: { o: Org }) {
  return (
    <Formulaire vider action={enregistrerIdentite} className="carte space-y-7 px-6 py-6">
      <input type="hidden" name="organisation" value={o.id} />
      <Champ nom="nom" libelle="Nom de l’organisation" defaultValue={o.nom} required maxLength={80} />
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {o.logo && <img src={o.logo} alt="Logo actuel" className="mb-3 size-24 rounded-lg border border-trait object-contain p-1" />}
        <Champ nom="logo" libelle="Logo" aide="PNG, JPEG ou WebP, 200 Ko maximum." type="file" accept="image/png,image/jpeg,image/webp" />
        {o.logo && <Case nom="sanslogo" libelle="Retirer le logo actuel" />}
      </div>
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {o.image_v && <img src={`/api/image/${o.slug}?v=${o.image_v}`} alt="Image d’accueil actuelle" className="mb-3 h-32 rounded-lg border border-trait object-cover" />}
        <Champ nom="image" libelle="Image d’accueil" aide="Affichée en haut de la page des usagers. En largeur, 600 Ko maximum." type="file" accept="image/png,image/jpeg,image/webp" />
        {o.image_v && <Case nom="sansimage" libelle="Retirer l’image actuelle" />}
      </div>
      <Envoyer>Enregistrer</Envoyer>
    </Formulaire>
  );
}

async function Journal({ o }: { o: Org }) {
  const lignes = await sql<{ id: string; auteur: string; action: string; fait_a: Date }[]>`
    select id, auteur, action, fait_a from journal where organisation_id = ${o.id} order by fait_a desc limit 100`;
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: fuseau() });
  return (
    <ul className="carte divide-y divide-trait">
      {lignes.map((l) => (
        <li key={l.id} className="px-5 py-3">{l.action}<span className="block text-base text-gris">{l.auteur}, {date.format(l.fait_a)}</span></li>
      ))}
      {!lignes.length && <li className="px-5 py-6 text-gris">Les modifications de réglages apparaîtront ici.</li>}
    </ul>
  );
}
