import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ajouterSite, enregistrerApparence, enregistrerReglages } from "@/app/actions-admin.ts";
import { Ajout, Case, Champ, Onglets } from "@/composants/admin.tsx";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Habillage } from "@/composants/base.tsx";
import { EditeurPriorites } from "@/composants/editeurs.tsx";
import { Equipe } from "@/composants/equipe.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { Statistiques } from "@/composants/statistiques.tsx";
import { sql } from "@/lib/db.ts";
import { lirePeriode } from "@/lib/domaine/statistiques.ts";
import { attenteParSite } from "@/lib/file.ts";
import { adressePublique } from "@/lib/hote.ts";
import type { Reglages } from "@/lib/reglages.ts";
import { accueilDe, exiger, peutRegler } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Administration" };

type Org = { id: number; slug: string; nom: string; type_nom: string; reglages: Reglages; logo: string | null; demo: boolean };
const ONGLETS: [string, string][] = [["sites", "Sites"], ["statistiques", "Statistiques"], ["equipe", "Équipe"], ["apparence", "Apparence"], ["regles", "Règles et messages"], ["journal", "Journal"]];

export default async function AdminOrganisation({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ onglet?: string; periode?: string }> }) {
  const u = await exiger("super", "admin");
  const [o] = await sql<Org[]>`select id, slug, nom, type_nom, reglages, logo, demo from organisations where slug = ${(await params).org}`;
  if (!o || !peutRegler(u, o.id)) notFound();
  const adresse = await adressePublique(o.slug);
  const { onglet: demande, periode } = await searchParams;
  const onglet = ONGLETS.some(([c]) => c === demande) ? demande! : "sites";
  return (
    <Habillage couleur={o.reglages.apparence.couleur}>
      <BarreEquipe nom={u.nom} accueil={accueilDe(u)} />
      <main className="mx-auto max-w-4xl px-5 py-8">
        <p className="text-gris">{o.type_nom}</p>
        <h1 className="text-4xl">{o.nom}</h1>
        <p className="mt-2">Votre adresse : <a href={adresse} className="font-bold break-all underline underline-offset-4">{adresse.replace(/^https?:../, "")}</a></p>
        <Onglets base={`/admin/${o.slug}`} actif={onglet} onglets={ONGLETS} />
        <div className="mt-7">
          {onglet === "sites" && <Sites o={o} />}
          {onglet === "statistiques" && (
            <Statistiques org={o.slug} demo={o.demo} periode={lirePeriode(periode)}
              sites={await sql<{ id: number; nom: string; slug: string }[]>`select id, nom, slug from sites where organisation_id = ${o.id} order by nom`} />
          )}
          {onglet === "equipe" && <Equipe u={u} organisation={o.id} />}
          {onglet === "apparence" && <Apparence o={o} />}
          {onglet === "regles" && <Regles o={o} />}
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
        <Formulaire action={ajouterSite} className="space-y-5">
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

function Apparence({ o }: { o: Org }) {
  return (
    <Formulaire action={enregistrerApparence} className="carte space-y-6 px-6 py-6">
      <input type="hidden" name="organisation" value={o.id} />
      <Champ nom="nom" libelle="Nom de l’organisation" defaultValue={o.nom} required maxLength={80} />
      <label className="block font-bold">Couleur principale
        <span className="block text-base font-normal text-gris">Utilisée sur toutes les pages. Le texte passe en noir ou en blanc pour rester lisible.</span>
        <input key={o.reglages.apparence.couleur} name="couleur" type="color" defaultValue={o.reglages.apparence.couleur} className="champ mt-1.5 h-14 w-32 cursor-pointer p-1" />
      </label>
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {o.logo && <img src={o.logo} alt="Logo actuel" className="mb-3 size-24 rounded-lg border border-trait object-contain p-1" />}
        <Champ nom="logo" libelle="Logo" aide="PNG, JPEG ou WebP, 200 Ko maximum." type="file" accept="image/png,image/jpeg,image/webp" />
        {o.logo && <Case nom="sanslogo" libelle="Retirer le logo actuel" />}
      </div>
      <Envoyer>Enregistrer l’apparence</Envoyer>
    </Formulaire>
  );
}

function Regles({ o }: { o: Org }) {
  const { vocabulaire: v, fonctionnement: f, messages: m, priorites } = o.reglages;
  return (
    <Formulaire action={enregistrerReglages} className="carte space-y-10 px-6 py-6">
      <input type="hidden" name="organisation" value={o.id} />
      <section>
        <h2 className="text-2xl">Vocabulaire</h2>
        <div className="mt-3 grid gap-5 sm:grid-cols-3">
          <Champ nom="usager" libelle="Une personne" defaultValue={v.usager} required maxLength={30} />
          <Champ nom="usagers" libelle="Plusieurs personnes" defaultValue={v.usagers} required maxLength={30} />
          <Champ nom="guichet" libelle="Le lieu d’appel" defaultValue={v.guichet} required maxLength={30} />
        </div>
      </section>
      <section><EditeurPriorites key={JSON.stringify(priorites)} depart={priorites} /></section>
      <section className="space-y-5">
        <h2 className="text-2xl">Fonctionnement</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ nom="delaiAbsent" libelle="Délai avant absence (secondes)" aide="Temps laissé pour arriver au guichet." type="number" min={0} max={600} defaultValue={f.delaiAbsent} />
          <Champ nom="delaiRetour" libelle="Délai de retour (minutes)" aide="Un absent peut reprendre sa place. 0 : jamais." type="number" min={0} max={240} defaultValue={f.delaiRetour} />
        </div>
        <Case nom="horsHoraires" libelle="Accepter des tickets en dehors des horaires" defaultChecked={f.horsHoraires} />
        <Case nom="avis" libelle="Demander un avis après la visite" aide="Trois visages sur la page du ticket, sans nom ni compte." defaultChecked={f.avis !== false} />
      </section>
      <section className="space-y-5">
        <h2 className="text-2xl">Messages</h2>
        <Champ nom="accueil" libelle="Message important aux usagers" aide="Affiché en haut de la page du site. Laissez vide pour ne rien afficher." defaultValue={m.accueil} maxLength={240} />
        <Champ nom="ecran" libelle="Message en bas de l’écran TV" defaultValue={m.ecran} maxLength={160} />
        <Champ nom="annonce" libelle="Annonce vocale" aide="{numero} et {guichet} sont remplacés à chaque appel." defaultValue={m.annonce} required maxLength={200} />
      </section>
      <Envoyer>Enregistrer les règles</Envoyer>
    </Formulaire>
  );
}

async function Journal({ o }: { o: Org }) {
  const lignes = await sql<{ id: string; auteur: string; action: string; fait_a: Date }[]>`
    select id, auteur, action, fait_a from journal where organisation_id = ${o.id} order by fait_a desc limit 100`;
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Abidjan" });
  return (
    <ul className="carte divide-y divide-trait">
      {lignes.map((l) => (
        <li key={l.id} className="px-5 py-3">{l.action}<span className="block text-base text-gris">{l.auteur}, {date.format(l.fait_a)}</span></li>
      ))}
      {!lignes.length && <li className="px-5 py-6 text-gris">Les modifications de réglages apparaîtront ici.</li>}
    </ul>
  );
}
