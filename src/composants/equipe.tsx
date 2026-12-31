import { enregistrerMembre } from "@/app/actions-admin.ts";
import { sql } from "@/lib/db.ts";
import type { Utilisateur } from "@/lib/session.ts";
import { Ajout, Case, Champ, Ligne } from "./admin.tsx";
import { EditeurRole } from "./editeurs.tsx";
import { Envoyer, Formulaire } from "./formulaire.tsx";

const ROLES: [string, string][] = [["agent", "Agent"], ["responsable", "Responsable de site"], ["admin", "Administrateur"]];

/** Équipe d'une organisation, ou d'un seul site quand `site` est précisé. */
export async function Equipe({ u, organisation, site }: { u: Utilisateur; organisation: number; site?: number }) {
  const [sites, membres] = await Promise.all([
    sql<{ id: number; nom: string; services: { id: number; nom: string }[] }[]>`
      select s.id, s.nom, coalesce((select json_agg(json_build_object('id', x.id, 'nom', x.nom) order by x.lettre)
        from services x where x.site_id = s.id and x.actif), '[]') as services
      from sites s where s.organisation_id = ${organisation} ${site ? sql`and s.id = ${site}` : sql``} order by s.nom`,
    sql<{ id: number; nom: string; identifiant: string; role: string; site_id: number | null; actif: boolean; site: string | null; services: number[]; noms: string | null }[]>`
      select u.id, u.nom, u.identifiant, u.role, u.site_id, u.actif, s.nom as site,
        array(select service_id from agent_services a where a.utilisateur_id = u.id) as services,
        (select string_agg(x.nom, ', ' order by x.lettre) from agent_services a join services x on x.id = a.service_id where a.utilisateur_id = u.id) as noms
      from utilisateurs u left join sites s on s.id = u.site_id
      where u.organisation_id = ${organisation} and not u.automate
        ${site ? sql`and u.site_id = ${site}` : sql``} ${u.role === "responsable" ? sql`and u.role = 'agent'` : sql``}
      order by u.actif desc, u.role, u.nom`,
  ]);
  const roles = u.role === "responsable" ? ROLES.slice(0, 1) : site ? ROLES.slice(0, 2) : ROLES;
  if (!sites.length) return <p className="text-gris">Créez d’abord un site.</p>;
  return (
    <>
      <ul className="carte divide-y divide-trait">
        {membres.map((m) => (
          <li key={m.id}>
            <Ligne titre={m.nom} inactif={!m.actif}
              detail={[ROLES.find(([r]) => r === m.role)?.[1], m.site, m.role === "agent" && (m.noms ?? "aucun service attribué")].filter(Boolean).join(" · ")}>
              <Formulaire action={enregistrerMembre} className="space-y-5">
                <input type="hidden" name="id" value={m.id} /><input type="hidden" name="organisation" value={organisation} />
                <p className="text-gris">Identifiant : {m.identifiant}</p>
                <Champ nom="nom" libelle="Nom" defaultValue={m.nom} required maxLength={80} />
                <EditeurRole key={`${m.role}${m.site_id}${m.services}`} roles={roles} sites={sites} depart={{ role: m.role, site: m.site_id ?? sites[0]!.id, services: m.services }} />
                <div><Case nom="actif" libelle="Compte actif" defaultChecked={m.actif} /><Case nom="reinitialiser" libelle="Créer un nouveau mot de passe provisoire" /></div>
                <Envoyer>Enregistrer</Envoyer>
              </Formulaire>
            </Ligne>
          </li>
        ))}
        {!membres.length && <li className="px-5 py-6 text-gris">Aucun membre pour le moment.</li>}
      </ul>
      <Ajout titre="Ajouter une personne">
        <Formulaire vider action={enregistrerMembre} className="space-y-5">
          <input type="hidden" name="organisation" value={organisation} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Champ nom="nom" libelle="Nom" required maxLength={80} />
            <Champ nom="identifiant" libelle="Identifiant de connexion" required maxLength={40} placeholder="a.kouassi" />
          </div>
          <EditeurRole roles={roles} sites={sites} depart={{ role: "agent", site: sites[0]!.id, services: [] }} />
          <Envoyer>Créer le compte</Envoyer>
        </Formulaire>
      </Ajout>
    </>
  );
}
