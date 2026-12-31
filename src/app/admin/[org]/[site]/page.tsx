import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { enregistrerDemarche, enregistrerGuichet, enregistrerService, enregistrerSite, gererBorne } from "@/app/actions-admin.ts";
import { Ajout, Case, Champ, Ligne, Onglets, Rangee, Zone } from "@/composants/admin.tsx";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Habillage } from "@/composants/base.tsx";
import { EditeurEtapes } from "@/composants/editeurs.tsx";
import { Equipe } from "@/composants/equipe.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { EditeurChamps, EditeurHoraires, HorairesDemarche } from "@/composants/editeur-horaires.tsx";
import { ICONES } from "@/composants/icone.tsx";
import { Reglages } from "@/composants/reglages.tsx";
import { Statistiques } from "@/composants/statistiques.tsx";
import type { Cle } from "@/lib/catalogue.ts";
import { ouvrirCible } from "@/lib/cible.ts";
import { sql } from "@/lib/db.ts";
import { lirePeriode } from "@/lib/domaine/statistiques.ts";
import { siteParId, type Demarche, type Site } from "@/lib/file.ts";
import { placesDuSite } from "@/lib/rendezvous.ts";
import { accueilDe, exiger, peutRegler } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Réglages du site" };

const ONGLETS: [string, string, Cle?][] = [["demarches", "Démarches"], ["statistiques", "Statistiques", "module.statistiques"], ["services", "Services"], ["guichets", "Guichets"], ["equipe", "Équipe"], ["bornes", "Bornes", "module.borne"], ["horaires", "Site et horaires"], ["reglages", "Réglages"]];
type Service = { id: number; nom: string; lettre: string; duree_min: number; actif: boolean; rdv_places: number | null };

export default async function AdminSite({ params, searchParams }: { params: Promise<{ org: string; site: string }>; searchParams: Promise<{ onglet?: string; periode?: string; groupe?: string }> }) {
  const u = await exiger("super", "admin", "responsable");
  const p = await params;
  const [ref] = await sql<{ id: number }[]>`
    select s.id from sites s join organisations o on o.id = s.organisation_id where o.slug = ${p.org} and s.slug = ${p.site}`;
  const s = ref && (await siteParId(ref.id));
  if (!s || !peutRegler(u, s.organisation_id, s.id)) notFound();
  const { onglet: demande, periode, groupe } = await searchParams;
  const onglets = ONGLETS.filter(([c, , module]) => (!module || s.o[module]) && (u.role !== "responsable" || s.o[`droits.${c}` as Cle])).map(([c, n]): [string, string] => [c, n]);
  const onglet = onglets.some(([c]) => c === demande) ? demande! : onglets[0]?.[0];
  const ctx = onglet === "reglages" ? await ouvrirCible(u, { quoi: "site", id: s.id }) : undefined;
  const services = await sql<Service[]>`select id, nom, lettre, duree_min, actif, rdv_places from services where site_id = ${s.id} order by lettre`;
  return (
    <Habillage o={s.o}>
      <BarreEquipe nom={u.nom} accueil={accueilDe(u)} />
      <main className={`mx-auto px-5 py-8 ${groupe && ctx ? "max-w-6xl" : "max-w-5xl"}`}>
        {u.role === "responsable" ? <p className="text-gris">{s.org_nom}</p>
          : <Link href={`/admin/${p.org}`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">← {s.org_nom}</Link>}
        <h1 className="text-4xl">{s.nom}</h1>
        <div className="mt-2 flex flex-wrap gap-x-6 text-base">
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/lieu/${p.org}/${p.site}`} target="_blank">Voir la page des {s.o["mot.usagers"]}</Link>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/ecran/${p.org}/${p.site}`} target="_blank">Voir l’écran TV</Link>
        </div>
        <Onglets base={`/admin/${p.org}/${p.site}`} actif={onglet ?? ""} onglets={onglets} />
        <div className="mt-7">
          {onglet === "demarches" && <Demarches s={s} services={services} />}
          {onglet === "statistiques" && <Statistiques org={s.org_slug} sites={[s]} site={s} periode={lirePeriode(periode, s.o["stats.periodes"])} demo={s.demo} o={s.o} />}
          {onglet === "services" && <Services s={s} services={services} />}
          {onglet === "guichets" && <Guichets s={s} />}
          {onglet === "equipe" && <Equipe u={u} organisation={s.organisation_id} site={s.id} />}
          {onglet === "bornes" && <Bornes s={s} />}
          {!onglet && <p>Votre administrateur se réserve les réglages de ce site.</p>}
          {ctx && <Reglages u={u} ctx={ctx} base={`/admin/${p.org}/${p.site}?onglet=reglages`} groupe={groupe} intro="Ce site suit les réglages de l’organisation. Changez ici seulement ce qui doit être différent." />}
          {onglet === "horaires" && <Horaires s={s} peutDesactiver={u.role !== "responsable"} />}
        </div>
      </main>
    </Habillage>
  );
}

async function Demarches({ s, services }: { s: Site; services: Service[] }) {
  const demarches = await sql<(Demarche & { actif: boolean })[]>`select * from demarches where site_id = ${s.id} order by rang, id`;
  const actifs = services.filter((x) => x.actif);
  if (!actifs.length) return <p>Ajoutez d’abord un service : chaque démarche passe par un ou plusieurs services.</p>;
  const champs = (d?: Demarche & { actif: boolean }) => (
    <Formulaire vider={!d} action={enregistrerDemarche} className="space-y-5">
      <input type="hidden" name="site" value={s.id} />{d && <input type="hidden" name="id" value={d.id} />}
      <Champ nom="nom" libelle="Nom de la démarche" defaultValue={d?.nom} required maxLength={80} />
      <Champ nom="description" libelle="Description courte" defaultValue={d?.description} maxLength={200} />
      <EditeurEtapes key={d?.etapes.join()} services={services.filter((x) => x.actif || d?.etapes.includes(x.id))} depart={d?.etapes ?? []} />
      <Zone nom="pieces" libelle="Pièces à fournir" aide="Une par ligne." defaultValue={d?.pieces.join("\n")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-bold">Icône
          <select name="icone" defaultValue={d?.icone ?? ""} className="champ mt-1.5 font-normal"><option value="">Aucune</option>{Object.entries(ICONES).map(([c, [n]]) => <option key={c} value={c}>{n}</option>)}</select>
        </label>
        <Champ nom="prix" libelle="Prix indicatif" defaultValue={d?.prix} maxLength={60} placeholder="500 F CFA" />
      </div>
      <EditeurChamps key={JSON.stringify(d?.champs)} depart={d?.champs ?? []} />
      <HorairesDemarche key={`h${JSON.stringify(d?.horaires)}`} depart={d?.horaires ?? null} site={s.horaires} />
      <Champ nom="limite" libelle="Tickets par jour" aide="Laissez vide pour ne pas limiter." type="number" min={1} max={5000} defaultValue={d?.limite_jour ?? ""} />
      {s.o["module.borne"] ? <Case nom="borne" libelle="Proposer aussi à la borne" defaultChecked={d?.borne ?? true} /> : <input type="hidden" name="borne" value={d?.borne === false ? "" : "on"} />}
      {s.o["module.rendezvous"] ? <Case nom="rdv" libelle="Proposer aussi sur rendez-vous" defaultChecked={d?.rdv ?? true} /> : <input type="hidden" name="rdv" value={d?.rdv === false ? "" : "on"} />}
      {d && <Case nom="actif" libelle="Proposer cette démarche" defaultChecked={d.actif} />}
      <Envoyer>{d ? "Enregistrer" : "Ajouter la démarche"}</Envoyer>
    </Formulaire>
  );
  return (
    <>
      <p className="mb-5 text-gris">Ce que les {s.o["mot.usagers"]} viennent faire, et le parcours qu’ils suivent. Les flèches changent l’ordre d’affichage.</p>
      <ul className="carte divide-y divide-trait">
        {demarches.map((d, i) => (
          <Rangee key={d.id} site={s.id} quoi="demarches" id={d.id} premier={!i} dernier={i === demarches.length - 1}><Ligne titre={d.nom} inactif={!d.actif} detail={d.etapes.map((e) => services.find((x) => x.id === e)?.nom).join(" → ")}>{champs(d)}</Ligne></Rangee>
        ))}
        {!demarches.length && <li className="px-5 py-6 text-gris">Aucune démarche pour le moment.</li>}
      </ul>
      <Ajout titre="Ajouter une démarche">{champs()}</Ajout>
    </>
  );
}

async function Services({ s, services }: { s: Site; services: Service[] }) {
  const rdv = s.o["module.rendezvous"], places = rdv ? await placesDuSite(s) : null;
  const libre = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((l) => !services.some((x) => x.lettre === l)) ?? "";
  const champs = (x?: Service) => (
    <Formulaire vider={!x} action={enregistrerService} className="space-y-5">
      <input type="hidden" name="site" value={s.id} />{x && <input type="hidden" name="id" value={x.id} />}
      <div className="grid gap-5 sm:grid-cols-[1fr_7rem_10rem]">
        <Champ nom="nom" libelle="Nom du service" defaultValue={x?.nom} required maxLength={60} />
        <Champ nom="lettre" libelle="Lettre" defaultValue={x?.lettre ?? libre} required maxLength={1} />
        <Champ nom="duree" libelle="Durée (min)" type="number" min={1} max={240} defaultValue={x?.duree_min ?? 10} required />
      </div>
      {rdv ? (
        <Champ nom="rdv_places" libelle="Rendez-vous par créneau" type="number" min={0} max={500} defaultValue={x?.rdv_places ?? ""}
          aide={`Vide : calculé d’après les agents, les guichets et la durée${x && x.rdv_places === null ? `, soit ${places?.get(x.id)} toutes les ${s.o["rdv.duree"]} min aujourd’hui` : ""}.`} />
      ) : <input type="hidden" name="rdv_places" value={x?.rdv_places ?? ""} />}
      {x && <Case nom="actif" libelle="Service actif" aide="Désactivé, il masque aussi les démarches qui passent par lui." defaultChecked={x.actif} />}
      <Envoyer>{x ? "Enregistrer" : "Ajouter le service"}</Envoyer>
    </Formulaire>
  );
  return (
    <>
      <p className="mb-5 text-gris">Chaque service a sa file. La durée sert de point de départ : l’estimation s’ajuste ensuite aux passages réels.</p>
      <ul className="carte divide-y divide-trait">
        {services.map((x) => <li key={x.id}><Ligne titre={`${x.lettre}  ${x.nom}`} inactif={!x.actif} detail={`${x.duree_min} min par personne${places ? `, ${places.get(x.id)} rendez-vous par créneau` : ""}`}>{champs(x)}</Ligne></li>)}
        {!services.length && <li className="px-5 py-6 text-gris">Aucun service pour le moment.</li>}
      </ul>
      <Ajout titre="Ajouter un service" ouvert={!services.length}>{champs()}</Ajout>
    </>
  );
}

async function Guichets({ s }: { s: Site }) {
  const guichets = await sql<{ id: number; nom: string; actif: boolean }[]>`select id, nom, actif from guichets where site_id = ${s.id} order by rang, nom`;
  return (
    <>
      <p className="mb-5 text-gris">Le nom est affiché et prononcé à chaque appel : guichet, bureau, box, salle…</p>
      <ul className="carte divide-y divide-trait">
        {guichets.map((g, i) => (
          <Rangee key={g.id} site={s.id} quoi="guichets" id={g.id} premier={!i} dernier={i === guichets.length - 1}><Ligne titre={g.nom} inactif={!g.actif}>
            <Formulaire action={enregistrerGuichet} className="space-y-4">
              <input type="hidden" name="site" value={s.id} /><input type="hidden" name="id" value={g.id} />
              <Champ nom="nom" libelle="Nom" defaultValue={g.nom} required maxLength={30} />
              <Case nom="actif" libelle="Utilisable" defaultChecked={g.actif} />
              <Envoyer>Enregistrer</Envoyer>
            </Formulaire>
          </Ligne></Rangee>
        ))}
        {!guichets.length && <li className="px-5 py-6 text-gris">Aucun guichet pour le moment.</li>}
      </ul>
      <Ajout titre="Ajouter un guichet" ouvert={!guichets.length}>
        <Formulaire vider action={enregistrerGuichet} className="space-y-4">
          <input type="hidden" name="site" value={s.id} />
          <Champ nom="nom" libelle="Nom" required maxLength={30} placeholder="Guichet 4" />
          <Envoyer>Ajouter</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}

async function Bornes({ s }: { s: Site }) {
  const bornes = await sql<{ id: number; nom: string; activee: boolean; en_ligne: boolean }[]>`
    select id, nom, empreinte is not null as activee, coalesce(vu_a > now() - interval '2 minutes', false) as en_ligne
    from bornes where site_id = ${s.id} order by nom, id`;
  return (
    <>
      <p className="mb-5 text-gris">Une tablette ou un écran tactile à l’entrée, pour prendre un ticket sans téléphone. Le ticket s’imprime avec l’imprimante de la borne.</p>
      <ul className="carte divide-y divide-trait">
        {bornes.map((b) => (
          <li key={b.id} className="px-5 py-4">
            <Formulaire action={gererBorne}>
              <input type="hidden" name="site" value={s.id} /><input type="hidden" name="id" value={b.id} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span><strong className="block">{b.nom}</strong><span className="text-base text-gris">{!b.activee ? "En attente d’activation" : b.en_ligne ? "En service" : "Hors ligne"}</span></span>
                <span className="flex flex-wrap gap-2">
                  <Envoyer className="btn btn-clair" name="geste" value="code">Nouveau code</Envoyer>
                  <Envoyer className="btn btn-clair" name="geste" value="retirer" confirmer={`Retirer « ${b.nom} » ? Elle ne délivrera plus de tickets.`}>Retirer</Envoyer>
                </span>
              </div>
            </Formulaire>
          </li>
        ))}
        {!bornes.length && <li className="px-5 py-6 text-gris">Aucune borne pour le moment.</li>}
      </ul>
      <Ajout titre="Ajouter une borne" ouvert={!bornes.length}>
        <Formulaire vider action={gererBorne} className="space-y-4">
          <input type="hidden" name="site" value={s.id} />
          <Champ nom="nom" libelle="Nom de la borne" required maxLength={40} placeholder="Entrée principale" />
          <Envoyer>Ajouter et créer le code</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}

function Horaires({ s, peutDesactiver }: { s: Site; peutDesactiver: boolean }) {
  return (
    <Formulaire action={enregistrerSite} className="carte space-y-7 px-6 py-6">
      <input type="hidden" name="site" value={s.id} />
      <Champ nom="nom" libelle="Nom du site" defaultValue={s.nom} required maxLength={80} />
      <Champ nom="adresse" libelle="Adresse ou repère" defaultValue={s.adresse} maxLength={160} />
      <fieldset>
        <legend className="font-titre text-2xl font-bold">Horaires</legend>
        <div className="mt-3"><EditeurHoraires key={JSON.stringify(s.horaires)} nom="horaires" depart={s.horaires} /></div>
      </fieldset>
      {s.o["module.rendezvous"] && (
        <HorairesDemarche key={`r${JSON.stringify(s.rdv_horaires)}`} nom="rdv_horaires" depart={s.rdv_horaires} site={s.horaires} libelle="Réserver certaines heures aux rendez-vous"
          aide="Les rendez-vous ne seront proposés qu’à ces heures. Sinon, à toutes les heures d’ouverture." />
      )}
      <Zone nom="fermetures" libelle="Jours de fermeture" aide="Propres à ce site. Une date par ligne : JJ/MM/AAAA, ou JJ/MM si elle revient chaque année. Les jours communs à tous les sites se règlent dans l’organisation." defaultValue={s.fermetures.map((d) => d.split("-").reverse().join("/")).join("\n")} />
      {peutDesactiver && <Case nom="actif" libelle="Site visible et ouvert aux tickets" defaultChecked={s.actif} />}
      <Envoyer>Enregistrer le site</Envoyer>
    </Formulaire>
  );
}
