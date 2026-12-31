import Link from "next/link";
import type { ReactNode } from "react";
import { direEcart, direMinutes, direTickets, intervalle, joursEntre, lundi, periodes, pourcent, type Periode } from "@/lib/domaine/statistiques.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import type { Options } from "@/lib/catalogue.ts";
import { aujourdhui, commentaires, enDirect, parAvis, parGuichet, parHeure, parJour, parService, resumer, resumerRdv } from "@/lib/statistiques.ts";
import { Visage } from "./avis.tsx";
import { Colonnes, type Point } from "./colonnes.tsx";
import { Periodique } from "./periodique.tsx";

type LigneJour = Awaited<ReturnType<typeof parJour>>[number];
type Lieu = { id: number; nom: string; slug: string };
const premier = (f: Intl.DateTimeFormat) => (d: Date) => f.format(d).replace(/(^|\s)1 /, "$11er ");
const jourCourt = premier(new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }));
const jourLong = premier(new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));

/** `site` précisé : chiffres d'un site. Sinon : toute l'organisation, avec comparaison des sites. */
export async function Statistiques({ org, sites, site, periode, demo, o }: { o: Options; org: string; sites: Lieu[]; site?: Lieu; periode: Periode; demo: boolean }) {
  const ids = (site ? [site] : sites).map((s) => s.id);
  const d = intervalle(periode, await aujourdhui());
  const objectif = o["stats.objectif"];
  const [direct, r, avant, heures, jours] = await Promise.all([
    enDirect(ids), resumer(ids, d, objectif), d.avant ? resumer(ids, d.avant) : null, parHeure(ids, d), periode.jours ? parJour(ids, d) : ([] as LigneJour[]),
  ]);
  const avecRdv = o["module.rendezvous"] && o["stats.rdv"];
  const attente = direct.reduce((n, x) => n + x.attente, 0);
  const longue = Math.max(...direct.map((x) => x.plus_longue ?? -1), -1);
  const base = `/admin/${org}${site ? `/${site.slug}` : ""}?onglet=statistiques`;
  const exporter = (quoi: string) => `/api/export/${org}?quoi=${quoi}&periode=${periode.cle}${site ? `&site=${site.id}` : ""}`;

  return (
    <>
      <Periodique secondes={20} />
      <section aria-labelledby="direct" className="carte px-6 py-5">
        <h2 id="direct" className="text-2xl">En ce moment</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-3">
          <Chiffre nom={attente > 1 ? "personnes en attente" : "personne en attente"}>{attente}</Chiffre>
          <Chiffre nom="attente la plus longue">{longue < 0 ? "–" : direMinutes(longue)}</Chiffre>
          <Chiffre nom="guichets ouverts">{direct.reduce((n, x) => n + x.guichets, 0)}</Chiffre>
        </dl>
      </section>

      <nav aria-label="Période" className="mt-9 flex flex-wrap gap-2">
        {periodes(o["stats.periodes"]).map((p) => (
          <Link key={p.cle} href={`${base}&periode=${p.cle}`} scroll={false} aria-current={p.cle === periode.cle ? "true" : undefined}
            className={`btn min-h-11 py-1 ${p.cle === periode.cle ? "" : "btn-clair"}`}>{p.libelle}</Link>
        ))}
      </nav>
      <p className="mt-3 text-gris">
        {periode.jours ? `Du ${jourLong(new Date(d.de))} au ${jourLong(new Date(d.a))}, sans la journée en cours.` : "Depuis ce matin."}
        {demo && " Établissement fictif : ces chiffres sont inventés."}
      </p>

      {!r.tickets ? <p className="carte mt-5 px-6 py-8 text-xl">Aucun ticket sur cette période.</p> : (
        <div className="mt-5 space-y-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Carte nom="Attente moyenne avant un appel" suite={direEcart(r.attente, avant?.attente ?? null, periode.jours, "min") ?? (r.attente90 !== null && `9 personnes sur 10 : moins de ${direMinutes(r.attente90)}`)}>{direMinutes(r.attente)}</Carte>
            <Carte nom="Tickets pris" suite={direEcart(r.tickets, avant?.tickets ?? null, periode.jours, "%")}>{r.tickets.toLocaleString("fr-FR")}</Carte>
            <Carte nom="Durée moyenne au guichet">{direMinutes(r.duree)}</Carte>
            <Carte nom="Absents à l’appel" suite={`${r.absents} sur ${pluriel(r.appels, "appel")}`}>{pourcent(r.absents, r.appels)}</Carte>
            {objectif > 0 && <Carte nom={`Reçus en ${objectif} min ou moins`} suite={`${r.dansObjectif.toLocaleString("fr-FR")} sur ${pluriel(r.mesures, "appel")}`}>{pourcent(r.dansObjectif, r.mesures)}</Carte>}
          </dl>
          {o["stats.heures"] && <Colonnes titre="Les heures de pointe" note={periode.jours ? "Tickets pris à chaque heure, en moyenne par jour d’activité." : "Tickets pris à chaque heure."} entete="Tickets" points={pointsHeures(heures)} />}
          {periode.jours > 1 && o["stats.evolution"] && <Evolution jours={jours} de={d.de} a={d.a} parSemaine={periode.jours > 31} />}
          {avecRdv && <RendezVous ids={ids} d={d} />}
          {o["stats.avis"] && o["module.avis"] && <Avis ids={ids} d={d} termines={r.termines} />}
          {o["stats.details"] && (site ? <Details site={site.id} d={d} /> : <Comparaison org={org} sites={sites} d={d} periode={periode} direct={new Map(direct.map((x) => [x.site_id, x.attente]))} />)}
          <p className="text-gris">Tickets pris : {pourcent(r.mobile, r.tickets)} sur téléphone, {pourcent(r.borne, r.tickets)} à la borne, {pourcent(r.accueil, r.tickets)} à l’accueil. {pluriel(r.annules, "ticket annulé", "tickets annulés")}.</p>
          <section className="carte px-6 py-5">
            <h2 className="text-xl">Ouvrir dans Excel</h2>
            <p className="text-base text-gris">Mêmes dates que ci-dessus. Aucun nom d’agent ni d’usager.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <a className="btn btn-clair" href={exporter("jours")} download>Résumé par jour</a>
              <a className="btn btn-clair" href={exporter("passages")} download>Détail des passages</a>
              {avecRdv && <a className="btn btn-clair" href={exporter("rendezvous")} download>Rendez-vous par jour</a>}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Chiffre({ nom, children }: { nom: string; children: ReactNode }) {
  return <div className="flex flex-col-reverse justify-end"><dt className="text-gris">{nom}</dt><dd className="font-titre text-4xl font-bold">{children}</dd></div>;
}

function Carte({ nom, suite, children }: { nom: string; suite?: ReactNode; children: ReactNode }) {
  return (
    <div className="carte px-6 py-5">
      <dt className="font-bold">{nom}</dt>
      <dd><span className="mt-1 block font-titre text-4xl font-bold">{children}</span>{suite && <span className="mt-1 block text-base text-gris">{suite}</span>}</dd>
    </div>
  );
}

function pointsHeures(l: { heure: number; n: number }[]): Point[] {
  if (!l.length) return [];
  const n = new Map(l.map((x) => [x.heure, x.n]));
  const de = Math.min(...n.keys()), a = Math.max(...n.keys());
  return Array.from({ length: a - de + 1 }, (_, i) => {
    const h = de + i, v = n.get(h) ?? 0;
    return { cle: String(h), axe: `${h} h`, nom: `de ${h} h à ${h + 1} h`, valeur: v, texte: direTickets(v) };
  });
}

function Evolution({ jours, de, a, parSemaine }: { jours: LigneJour[]; de: string; a: string; parSemaine: boolean }) {
  const groupes = new Map<string, { tickets: number; minutes: number; poids: number }>();
  const cle = (j: string) => (parSemaine ? lundi(j) : j);
  for (const j of joursEntre(de, a)) groupes.set(cle(j), { tickets: 0, minutes: 0, poids: 0 });
  for (const j of jours) {
    const g = groupes.get(cle(j.jour))!;
    g.tickets += j.tickets;
    if (j.attente !== null) { g.minutes += j.attente * j.appels; g.poids += j.appels; }
  }
  const points = (valeur: (g: { tickets: number; minutes: number; poids: number }) => number | null, texte: (v: number | null) => string): Point[] =>
    [...groupes].map(([j, g]) => {
      const v = valeur(g), date = new Date(j);
      return { cle: j, axe: jourCourt(date), nom: parSemaine ? `semaine du ${jourCourt(date)}` : jourLong(date), valeur: v, texte: texte(v) };
    });
  const quand = parSemaine ? "par semaine" : "par jour";
  return (
    <>
      <Colonnes titre={`Attente moyenne ${quand}`} note="En minutes, avant un appel." entete="Attente" points={points((g) => (g.poids ? g.minutes / g.poids : null), direMinutes)} />
      <Colonnes titre={`Tickets pris ${quand}`} note={parSemaine ? "La première et la dernière semaine peuvent être incomplètes." : undefined} entete="Tickets" points={points((g) => g.tickets, (v) => direTickets(v ?? 0))} />
    </>
  );
}

async function RendezVous({ ids, d }: { ids: number[]; d: { de: string; a: string } }) {
  const r = await resumerRdv(ids, d);
  return (
    <section className="carte px-6 py-5">
      <h2 className="text-xl">Rendez-vous</h2>
      {!r.pris ? <p className="mt-1 text-gris">Aucun rendez-vous sur cette période.</p> : (
        <>
          <p className="text-base text-gris">{pluriel(r.pris, "rendez-vous pris", "rendez-vous pris")} pour cette période.</p>
          <dl className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-3">
            <Chiffre nom={r.tard ? `honorés, dont ${r.tard} en retard` : "honorés"}>{r.honores}</Chiffre>
            <Chiffre nom="annulés">{r.annules}</Chiffre>
            {r.attendus > 0 ? <Chiffre nom="encore attendus">{r.attendus}</Chiffre> : <Chiffre nom={`manqués, soit ${pourcent(r.manques, r.manques + r.honores)}`}>{r.manques}</Chiffre>}
          </dl>
        </>
      )}
    </section>
  );
}

async function Avis({ ids, d, termines }: { ids: number[]; d: { de: string; a: string }; termines: number }) {
  const [avis, mots] = await Promise.all([parAvis(ids, d), commentaires(ids, d)]);
  const total = avis.reduce((n, x) => n + x.n, 0);
  return (
    <section className="carte px-6 py-5">
      <h2 className="text-xl">Avis après la visite</h2>
      {!total ? <p className="mt-1 text-gris">Aucun avis sur cette période.</p> : (
        <>
          <p className="text-base text-gris">{pluriel(total, "réponse")} pour {pluriel(termines, "visite terminée", "visites terminées")}.</p>
          <ul className="mt-4 space-y-3">
            {avis.map((x) => (
              <li key={x.texte} className="grid grid-cols-[2rem_1fr_4rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[2rem_9rem_1fr_4rem]">
                <Visage score={x.score} className="size-8" />{x.texte}
                <span className="col-span-3 row-start-2 h-4 border-l border-gris sm:col-span-1 sm:row-start-auto"><span className="block h-full rounded-r bg-marque" style={{ width: `${(x.n / total) * 100}%` }} /></span>
                <strong className="text-right tabular-nums">{pourcent(x.n, total)}</strong>
              </li>
            ))}
          </ul>
          {mots.length > 0 && (
            <details className="mt-5">
              <summary className="min-h-11 cursor-pointer py-2 font-bold underline underline-offset-4">Lire les commentaires ({mots.length})</summary>
              <ul className="mt-2 divide-y divide-trait">{mots.map((m, i) => <li key={i} className="py-3 whitespace-pre-line">{m.texte}<span className="block text-base text-gris">{m.avis}, {jourCourt(new Date(m.jour))}</span></li>)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}

function Tableau({ titre, note, colonnes, lignes }: { titre: string; note?: string; colonnes: string[]; lignes: { cle: number; cases: ReactNode[] }[] }) {
  return (
    <section className="carte px-6 py-5">
      <h2 className="text-xl">{titre}</h2>
      {note && <p className="text-base text-gris">{note}</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-base">
          <thead><tr className="border-b-2 border-trait">{colonnes.map((c, i) => <th key={c} className={`py-2 align-bottom ${i ? "pl-5 text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
          <tbody>{lignes.map((l) => (
            <tr key={l.cle} className="border-b border-trait last:border-0">
              {l.cases.map((c, i) => i ? <td key={i} className="py-2.5 pl-5 text-right whitespace-nowrap tabular-nums">{c}</td> : <th key={i} className="py-2.5 text-left">{c}</th>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

async function Details({ site, d }: { site: number; d: { de: string; a: string } }) {
  const [services, guichets] = await Promise.all([parService(site, d), parGuichet(site, d)]);
  return (
    <>
      <Tableau titre="Par service" note="La durée prévue se règle dans l’onglet Services." colonnes={["Service", "Appels", "Attente", "Au guichet", "Prévu", "Absents"]}
        lignes={services.map((s) => ({ cle: s.id, cases: [s.nom, s.appels, direMinutes(s.attente), direMinutes(s.duree), direMinutes(s.prevue), pourcent(s.absents, s.appels)] }))} />
      <Tableau titre="Par guichet" note="Les guichets ne traitent pas tous les mêmes démarches : une durée plus longue n’est pas une moins bonne note." colonnes={["Guichet", "Appels", "Au guichet"]}
        lignes={guichets.map((g) => ({ cle: g.id, cases: [g.nom, g.appels, direMinutes(g.duree)] }))} />
    </>
  );
}

async function Comparaison({ org, sites, d, periode, direct }: { org: string; sites: Lieu[]; d: { de: string; a: string }; periode: Periode; direct: Map<number, number> }) {
  const lignes = await Promise.all(sites.map(async (s) => ({ s, r: await resumer([s.id], d) })));
  return (
    <Tableau titre="Par site" colonnes={["Site", "En attente", "Tickets", "Attente", "Absents", "Satisfaits"]}
      lignes={lignes.map(({ s, r }) => ({ cle: s.id, cases: [
        <Link key="l" href={`/admin/${org}/${s.slug}?onglet=statistiques&periode=${periode.cle}`} className="underline underline-offset-4">{s.nom}</Link>,
        direct.get(s.id) ?? 0, r.tickets.toLocaleString("fr-FR"), direMinutes(r.attente), pourcent(r.absents, r.appels), pourcent(r.content, r.content + r.moyen + r.mecontent),
      ] }))} />
  );
}
