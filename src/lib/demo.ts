import { creerOrganisation, creerSite, json } from "./admin.ts";
import { sql } from "./db.ts";
import { appelerSuivant, commencer, ouvrirPoste, prendreTicket, ticketDe, terminer } from "./file.ts";
import { maintenant } from "./domaine/horaires.ts";
import { hacher, motDePasseProvisoire } from "./motdepasse.ts";
import { inventerHistorique } from "./historique.ts";
import { lirePlateforme } from "./plateforme.ts";

/** Établissements fictifs. Mot de passe commun des comptes de démonstration, affiché sur la page de connexion. */
export const MOT_DE_PASSE_DEMO = "demo-montour";
export const SUPER_DEMO = "super.demo";
export const COMPTES_DEMO = [
  { identifiant: "agent.mairie", role: "Agent", ou: "Mairie" },
  { identifiant: "agent.hopital", role: "Agent", ou: "Hôpital" },
  { identifiant: "admin.mairie", role: "Administrateur", ou: "Mairie" },
  { identifiant: "admin.hopital", role: "Administrateur", ou: "Hôpital" },
  { identifiant: "super.demo", role: "Super-administrateur", ou: "Toutes" },
];

const LIEUX = [
  { type: "Mairie", court: "mairie", nom: "Mairie des Lagunes", sites: [["Mairie principale", "Quartier Administratif"], ["Annexe du Marché", "Quartier Commerce"]] },
  { type: "Hôpital", court: "hopital", nom: "Hôpital des Palmiers", sites: [["Consultations externes", "Bâtiment A"]] },
  { type: "Impôts", court: "impots", nom: "Centre des impôts du Plateau fleuri", sites: [["Accueil du public", "Rez-de-chaussée"]] },
];

export const enDemo = () => process.env.DEMO === "1";

export async function installerDemo() {
  if ((await sql`select 1 from organisations where demo limit 1`).length) return;
  const hash = await hacher(MOT_DE_PASSE_DEMO);
  const inconnu = await hacher(motDePasseProvisoire());
  await sql`insert into utilisateurs (identifiant, nom, hash, role) values ('super.demo', 'Super démo', ${hash}, 'super') on conflict do nothing`;
  for (const l of LIEUX) {
    const [t] = await sql<{ id: number }[]>`select id from types_etablissement where nom = ${l.type}`;
    const o = t && (await creerOrganisation(l.nom, t.id, true));
    if (!o) continue;
    await sql`update organisations set reglages = ${json({ "ticket.horsHoraires": true })} where id = ${o.id}`;
    await sql`insert into utilisateurs (organisation_id, identifiant, nom, hash, role)
      values (${o.id}, ${`admin.${l.court}`}, 'Admin démo', ${hash}, 'admin')`;
    for (const [i, [nom, adresse]] of l.sites.entries()) {
      const s = await creerSite(o.id, nom!, adresse!, o.modele);
      const guichets = await sql<{ id: number }[]>`select id from guichets where site_id = ${s.id} order by id`;
      const services = (await sql<{ id: number }[]>`select id from services where site_id = ${s.id} order by lettre`).map((x) => x.id);
      const compte = async (identifiant: string, nomAgent: string, automate: boolean, fait: number[]) => {
        const [u] = await sql<{ id: number }[]>`
          insert into utilisateurs (organisation_id, site_id, identifiant, nom, hash, role, automate)
          values (${o.id}, ${s.id}, ${identifiant}, ${nomAgent}, ${automate ? inconnu : hash}, 'agent', ${automate}) returning id`;
        for (const x of fait) await sql`insert into agent_services values (${u!.id}, ${x})`;
        return u!.id;
      };
      if (i === 0) await compte(`agent.${l.court}`, "Agent démo", false, services);
      // On laisse au moins un guichet libre pour la personne qui essaie l'application.
      const automates = Math.min(guichets.length - 1, services.length);
      for (let k = 0; k < automates; k++) {
        const id = await compte(`auto.${l.court}.${i}.${k}`, `Guichetier ${k + 1}`, true, services.filter((_, n) => n % automates === k));
        await ouvrirPoste(id, guichets[k]!.id);
      }
    }
  }
}

/** Un site de démonstration sans passé reçoit une activité inventée. */
export async function completerHistorique() {
  const sites = await sql<{ id: number }[]>`
    select s.id from sites s join organisations o on o.id = s.organisation_id
    where o.demo and not exists (select 1 from tickets t where t.site_id = s.id and t.jour < jour_local() - 5)`;
  for (const s of sites) await inventerHistorique(s.id);
}

/**
 * Efface les établissements fictifs et ce que le compte public a créé, puis réinstalle la démonstration.
 * Les vraies organisations ne sont jamais touchées. Renvoie false si une remise à zéro est déjà en cours.
 */
export async function remettreAZero() {
  return sql.begin(async (verrou) => {
    const [v] = await verrou<{ libre: boolean }[]>`select pg_try_advisory_xact_lock(7, 7) as libre`;
    if (!v!.libre) return false;
    await sql`delete from organisations where demo or ephemere`;
    await sql`delete from types_etablissement where ephemere`;
    await sql`delete from journal where organisation_id is null and auteur = 'Super démo'`;
    await installerDemo();
    await completerHistorique();
    await noterRaz();
    return true;
  });
}

const noterRaz = () => sql`insert into parametres (cle, valeur) values ('demo_raz', to_jsonb(now()))
  on conflict (cle) do update set valeur = excluded.valeur`;

/** Vrai une fois par nuit, à l'heure réglée. Si le serveur était éteint, la remise à zéro se fait au réveil. */
export async function razDue(d = new Date()) {
  const [p] = await sql<{ valeur: string }[]>`select valeur from parametres where cle = 'demo_raz'`;
  if (!p) {
    await noterRaz(); // première mise à jour : on n'efface rien, on compte à partir d'aujourd'hui
    return false;
  }
  const { raz } = await lirePlateforme();
  const nuit = (x: Date) => maintenant(new Date(x.getTime() - raz * 3_600_000)).jour;
  return nuit(new Date(p.valeur)) < nuit(d);
}

/** Fait vivre les sites de démonstration : des usagers arrivent, des guichetiers automatiques les reçoivent. */
async function battre() {
  await sql`update postes set vu_a = now() where utilisateur_id in (select id from utilisateurs where automate)`;
  await sql`delete from tickets t using sites s, organisations o
    where s.id = t.site_id and o.id = s.organisation_id and o.demo and t.jour < jour_local() - 200`;

  await sql`delete from bornes where nom = 'Borne d’essai' and vu_a < now() - interval '2 days'`;

  const sites = await sql<{ id: number; attente: number }[]>`
    select s.id, (select count(*)::int from tickets t where t.site_id = s.id and t.statut = 'attente' and t.jour = jour_local()) as attente
    from sites s join organisations o on o.id = s.organisation_id where o.demo and s.actif`;
  for (const s of sites) {
    const arrivees = s.attente < 5 ? 3 : s.attente < 14 && Math.random() < 0.35 ? 1 : 0;
    const demarches = await sql<{ id: number }[]>`select id from demarches where site_id = ${s.id} and actif`;
    for (let i = 0; i < arrivees && demarches.length; i++) {
      const d = demarches[Math.floor(Math.random() * demarches.length)]!;
      await prendreTicket(d.id, { priorite: Math.random() < 0.12 ? "age" : null }).catch(() => {});
    }
  }
  const automates = await sql<{ id: number }[]>`
    select u.id from utilisateurs u join postes p on p.utilisateur_id = u.id where u.automate`;
  for (const a of automates) {
    try {
      const t = await ticketDe(a.id);
      if (!t) {
        if (Math.random() < 0.6) await appelerSuivant(a.id);
      } else if (t.statut === "appele") await commencer(a.id);
      else if (Date.now() - t.debut_a!.getTime() > 60_000 + Math.random() * 180_000) await terminer(a.id);
    } catch { /* un réglage a changé entre-temps : on réessaie au prochain battement */ }
  }
}

export function animerDemo() {
  const g = globalThis as unknown as { __demo?: NodeJS.Timeout };
  clearInterval(g.__demo);
  let occupe = false;
  const tour = async () => {
    if (occupe) return;
    occupe = true;
    await razDue().then((due) => (due ? remettreAZero() : null)).then(battre).catch((e) => console.error("[démo]", e));
    occupe = false;
  };
  void tour();
  g.__demo = setInterval(tour, 12_000);
}
