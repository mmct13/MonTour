"use server";

import { redirect } from "next/navigation";
import type { Retour } from "@/composants/formulaire.tsx";
import { sql } from "@/lib/db.ts";
import {
  appelerSuivant, commencer, declarerAbsent, fermerPoste, lireTicket, mettreEnPause, ouvrirPoste, prendreTicket, rappeler, Refus, terminer, ticketDe, transferer,
} from "@/lib/file.ts";
import { hacher, verifier } from "@/lib/motdepasse.ts";
import { accueilDe, connecter, deconnecter, exiger, utilisateur } from "@/lib/session.ts";

export async function seConnecter(_: Retour, f: FormData): Promise<Retour> {
  const erreur = await connecter(String(f.get("identifiant") ?? "").trim(), String(f.get("motdepasse") ?? ""));
  if (erreur) return { erreur };
  redirect("/connexion");
}

export async function seDeconnecter(): Promise<Retour> {
  const u = await utilisateur();
  if (u?.role === "agent") {
    if (await ticketDe(u.id)) return { erreur: "Terminez d’abord le ticket en cours." };
    await fermerPoste(u.id);
  }
  await deconnecter();
  redirect("/connexion");
}

export async function changerMotDePasse(_: Retour, f: FormData): Promise<Retour> {
  const u = await exiger("super", "admin", "responsable", "agent");
  if ((u.role === "super" && u.identifiant === "super.demo") || (await sql`select 1 from organisations where id = ${u.organisation_id} and demo`).length)
    return { erreur: "Les comptes de démonstration gardent leur mot de passe." };
  const nouveau = String(f.get("nouveau") ?? "");
  if (nouveau.length < 10) return { erreur: "Choisissez au moins 10 caractères." };
  if (nouveau !== f.get("confirmation")) return { erreur: "Les deux nouveaux mots de passe sont différents." };
  const [c] = await sql<{ hash: string }[]>`select hash from utilisateurs where id = ${u.id}`;
  if (!c || !(await verifier(String(f.get("actuel") ?? ""), c.hash))) return { erreur: "Le mot de passe actuel est incorrect." };
  await sql`update utilisateurs set hash = ${await hacher(nouveau)} where id = ${u.id}`;
  await sql`delete from sessions where utilisateur_id = ${u.id}`;
  await deconnecter();
  redirect(accueilDe(u));
}

export async function agir(_: Retour, f: FormData): Promise<Retour> {
  const u = await exiger("agent");
  try {
    switch (f.get("geste")) {
      case "installer": await ouvrirPoste(u.id, Number(f.get("guichet"))); return null;
      case "suivant": return (await appelerSuivant(u.id)) ? null : { ok: "Personne n’attend pour vos services." };
      case "rappeler": await rappeler(u.id); return null;
      case "commencer": await commencer(u.id); return null;
      case "absent": await declarerAbsent(u.id); return null;
      case "terminer": await terminer(u.id); return null;
      case "enchainer": await terminer(u.id); await appelerSuivant(u.id); return null;
      case "transferer": await transferer(u.id, Number(f.get("service"))); return null;
      case "pause": await mettreEnPause(u.id, true); return null;
      case "reprise": await mettreEnPause(u.id, false); return null;
      case "quitter": await fermerPoste(u.id); return null;
    }
    return { erreur: "Action inconnue." };
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}

export type TicketAccueil = { erreur?: string; jeton?: string; numero?: string } | null;

export async function creerPourQuelquun(_: TicketAccueil, f: FormData): Promise<TicketAccueil> {
  const u = await exiger("agent");
  const id = Number(f.get("demarche"));
  const [d] = Number.isSafeInteger(id) ? await sql`select 1 from demarches where id = ${id} and site_id = ${u.site_id}` : [];
  if (!d) return { erreur: "Cette démarche n’est plus proposée." };
  try {
    const jeton = await prendreTicket(id, String(f.get("priorite") ?? "") || null, null, "accueil");
    return { jeton, numero: (await lireTicket(jeton))!.numero };
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    throw e;
  }
}
