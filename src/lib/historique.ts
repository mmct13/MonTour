import { json } from "./admin.ts";
import { sql } from "./db.ts";
import { creneauxDuJour } from "./domaine/creneaux.ts";
import { estFerme } from "./domaine/horaires.ts";
import { fermeturesDe } from "./file.ts";
import { siteParId } from "./sites.ts";

/** Trois mois d'activité inventée, pour que les statistiques de démonstration aient quelque chose à montrer. */

const HEURES = [[8, 20, 34], [9, 24, 31], [10, 21, 27], [11, 13, 20], [12, 5, 12], [13, 9, 14], [14, 12, 16], [15, 7, 10]] as const;
const auHasard = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
const entre = (a: number, b: number) => a + Math.random() * (b - a);

function heureArrivee() {
  let r = Math.random() * HEURES.reduce((s, h) => s + h[1], 0);
  return HEURES.find((h) => (r -= h[1]) < 0) ?? HEURES[0];
}

type Nomme = { id: number; nom: string };
/** Un service va au guichet du même nom ; les autres se partagent les guichets restants, dans l'ordre. */
export function repartir(services: Nomme[], guichets: Nomme[]) {
  const lieux = new Map<number, number[]>();
  for (const s of services) {
    const g = guichets.find((x) => x.nom === s.nom);
    if (g) lieux.set(s.id, [g.id]);
  }
  const seuls = services.filter((s) => !lieux.has(s.id));
  const libres = guichets.filter((g) => !services.some((s) => s.nom === g.nom));
  const reste = libres.length ? libres : guichets;
  for (const [i, s] of seuls.entries()) {
    const siens = reste.filter((_, k) => Math.floor((k * seuls.length) / reste.length) === i);
    lieux.set(s.id, siens.length ? siens.map((g) => g.id) : [reste[Math.floor((i * reste.length) / seuls.length)]!.id]);
  }
  return lieux;
}

/** Rendez-vous passés : de plus en plus nombreux, quelques-uns annulés, en retard ou manqués. */
export async function inventerRdv(siteId: number, jours = 180) {
  const s = (await siteParId(siteId))!;
  const demarches = await sql<{ id: number }[]>`select id from demarches where site_id = ${siteId} and actif and rdv order by id`;
  if (!demarches.length) return;
  const l: object[] = [], minuit = new Date().setUTCHours(0, 0, 0, 0);
  for (let j = jours; j >= 1; j--) {
    const jour = new Date(minuit - j * 86_400_000).toISOString().slice(0, 10);
    const heures = creneauxDuJour(jour, { site: s.horaires, rdv: s.rdv_horaires, demarche: null, fermetures: fermeturesDe(s), duree: s.o["rdv.duree"] });
    if (!heures.length) continue;
    for (let i = Math.round(entre(4, 8) * (1.6 - j / jours)); i > 0; i--) {
      const x = Math.random();
      l.push({ demarche: auHasard(demarches).id, code: String(Math.floor(Math.random() * 1e6)).padStart(6, "0"), jour, heure: auHasard(heures),
        statut: x < 0.08 ? "annule" : x < 0.17 ? "pris" : "arrive", tard: x > 0.94, canal: Math.random() < 0.8 ? "mobile" : "accueil" });
    }
  }
  await sql`insert into rendezvous (site_id, demarche_id, code, jour, heure, prevu_a, statut, tard, canal, cree_a)
    select ${siteId}, x.demarche, x.code, x.jour, x.heure, (x.jour + x.heure::time) at time zone fuseau(), x.statut, x.tard, x.canal, x.jour - interval '3 days'
    from jsonb_to_recordset(${json(l)}) as x(demarche int, code text, jour date, heure text, statut text, tard boolean, canal text)`;
}

export async function inventerHistorique(siteId: number, jours = 180) {
  const services = await sql<{ id: number; nom: string; lettre: string; duree_min: number }[]>`select id, nom, lettre, duree_min from services where site_id = ${siteId} order by lettre`;
  const demarches = await sql<{ id: number; etapes: number[] }[]>`select id, etapes from demarches where site_id = ${siteId} and actif order by id`;
  const guichets = await sql<{ id: number; nom: string }[]>`select id, nom from guichets where site_id = ${siteId} order by id`;
  if (!demarches.length || !guichets.length) return;
  const fermetures = fermeturesDe((await siteParId(siteId))!);
  const service = new Map(services.map((s) => [s.id, s]));
  const lieux = repartir(services, guichets);
  const base = entre(32, 58);
  const minuit = new Date().setUTCHours(0, 0, 0, 0);
  const tickets: object[] = [], passages: object[] = [];

  for (let j = jours; j >= 1; j--) {
    const debut = minuit - j * 86_400_000;
    const semaine = new Date(debut).getUTCDay();
    if (semaine === 0 || semaine === 6) continue;
    const jour = new Date(debut).toISOString().slice(0, 10);
    if (estFerme(fermetures, jour)) continue;
    const n = Math.round(base * [0, 1.35, 1.05, 1, 0.95, 0.8][semaine]! * entre(0.85, 1.15));
    // L'attente baisse doucement au fil des semaines, comme on l'espère après l'installation.
    const progres = 0.75 + 0.5 * (j / jours);
    const compteurs = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      const d = demarches[Math.floor(Math.random() ** 1.5 * demarches.length)]!;
      const [h, , attente] = heureArrivee();
      const lettre = service.get(d.etapes[0]!)!.lettre;
      const rang = (compteurs.get(lettre) ?? 0) + 1;
      compteurs.set(lettre, rang);
      const numero = lettre + String(rang).padStart(3, "0");
      const cree = debut + (h * 60 + entre(0, 60)) * 60_000;
      const sort = Math.random();
      const statut = sort < 0.03 ? "annule" : sort < 0.09 ? "absent" : "termine";
      let t = cree, faites = 0;
      if (statut !== "annule") for (const [k, id] of d.etapes.entries()) {
        const appel = t + attente * progres * entre(0.35, 1.6) * (k ? 0.45 : 1) * 60_000;
        const absent = statut === "absent" && k === d.etapes.length - 1;
        const arrive = appel + entre(15, 70) * 1000;
        const fin = absent ? appel + 90_000 : arrive + service.get(id)!.duree_min * entre(0.55, 1.4) * 60_000;
        passages.push({ jour, numero, service_id: id, guichet_id: auHasard(lieux.get(id)!), issue: absent ? "absent" : k < d.etapes.length - 1 ? "suite" : "termine",
          entre_a: new Date(t), appele_a: new Date(appel), debut_a: absent ? null : new Date(arrive), fin_a: new Date(fin) });
        t = fin;
        faites = k;
      }
      const a = Math.random(), c = Math.random();
      tickets.push({ jour, numero, demarche_id: d.id, etapes: d.etapes, etape: faites, service_id: d.etapes[faites], statut,
        canal: c < 0.55 ? "mobile" : c < 0.85 ? "borne" : "accueil", cree_a: new Date(cree), fin_a: new Date(t),
        avis: statut !== "termine" || Math.random() > 0.35 ? null : a < 0.7 ? 3 : a < 0.9 ? 2 : 1 });
    }
  }
  await sql`
    with nouveaux as (
      insert into tickets (site_id, demarche_id, jour, numero, etapes, etape, service_id, statut, canal, cree_a, entre_a, fin_a, avis, avis_sur, avis_texte)
      select ${siteId}, x.demarche_id, x.jour, x.numero, x.etapes, x.etape, x.service_id, x.statut, x.canal, x.cree_a, x.cree_a, x.fin_a, x.avis,
        case when x.avis is not null then 3 end, (array['Pas satisfait', 'Moyen', 'Satisfait'])[x.avis]
      from jsonb_to_recordset(${json(tickets)}) as x(demarche_id int, jour date, numero text, etapes int[], etape int, service_id int,
        statut text, canal text, cree_a timestamptz, fin_a timestamptz, avis smallint)
      on conflict do nothing returning id, jour, numero
    )
    insert into passages (ticket_id, service_id, guichet_id, issue, entre_a, appele_a, debut_a, fin_a)
    select n.id, x.service_id, x.guichet_id, x.issue, x.entre_a, x.appele_a, x.debut_a, x.fin_a
    from jsonb_to_recordset(${json(passages)}) as x(jour date, numero text, service_id int, guichet_id int, issue text,
      entre_a timestamptz, appele_a timestamptz, debut_a timestamptz, fin_a timestamptz)
    join nouveaux n on n.jour = x.jour and n.numero = x.numero`;
}
