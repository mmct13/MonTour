"use server";

import { revalidatePath } from "next/cache";
import type { Retour } from "@/composants/formulaire.tsx";
import { creerOrganisation, creerSite, json, modeleDepuisSite, noter } from "@/lib/admin.ts";
import { nouveauCode } from "@/lib/bornes.ts";
import { signaler, sql } from "@/lib/db.ts";
import { enDemo, remettreAZero, SUPER_DEMO } from "@/lib/demo.ts";
import { slugifier } from "@/lib/domaine/texte.ts";
import { JOURS, type Horaires } from "@/lib/domaine/horaires.ts";
import { Refus, siteParId } from "@/lib/file.ts";
import { adressePublique } from "@/lib/hote.ts";
import { hacher, motDePasseProvisoire } from "@/lib/motdepasse.ts";
import type { Modele, Reglages } from "@/lib/reglages.ts";
import { exiger, peutRegler, type Utilisateur } from "@/lib/session.ts";

/* ---------- Lecture des formulaires ---------- */

function texte(f: FormData, nom: string, libelle: string, { max = 120, requis = true } = {}) {
  const v = String(f.get(nom) ?? "").trim();
  if (requis && !v) throw new Refus(`Renseignez « ${libelle} ».`);
  if (v.length > max) throw new Refus(`« ${libelle} » dépasse ${max} caractères.`);
  return v;
}

function entier(f: FormData, nom: string, libelle: string, min: number, max: number) {
  const n = Number(f.get(nom));
  if (!Number.isInteger(n) || n < min || n > max) throw new Refus(`« ${libelle} » doit être un nombre entre ${min} et ${max}.`);
  return n;
}

const ident = (f: FormData, nom: string) => {
  const n = Number(f.get(nom));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
};
const coche = (f: FormData, nom: string) => f.get(nom) === "on";

async function tenter(agir: () => Promise<string>): Promise<Retour> {
  try {
    const ok = await agir();
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    if (e instanceof Refus) return { erreur: e.message };
    const code = (e as { code?: string }).code;
    if (code === "23505") return { erreur: "Ce nom, cette lettre ou cet identifiant est déjà utilisé." };
    throw e;
  }
}

/* ---------- Droits ---------- */

async function surSite(f: FormData) {
  const u = await exiger("super", "admin", "responsable");
  const site = await siteParId(ident(f, "site"));
  if (!site || !peutRegler(u, site.organisation_id, site.id)) throw new Refus("Vous n’avez pas accès à ce site.");
  return { u, site };
}

async function surOrganisation(f: FormData) {
  const u = await exiger("super", "admin");
  const id = ident(f, "organisation");
  const [o] = await sql<{ id: number; reglages: Reglages; demo: boolean }[]>`select id, reglages, demo from organisations where id = ${id}`;
  if (!o || !peutRegler(u, o.id)) throw new Refus("Vous n’avez pas accès à cette organisation.");
  return { u, o };
}

const tracer = (u: Utilisateur, organisation: number | null, action: string) => noter(organisation, u.nom, action);

/** Le compte super de démonstration, dont le mot de passe est public. */
const estPublic = (u: Utilisateur) => u.identifiant === SUPER_DEMO;
const TEMPORAIRE = "Créé avec le compte de démonstration : effacé à la prochaine remise à zéro.";

export async function razDemo(): Promise<Retour> {
  return tenter(async () => {
    await exiger("super");
    if (!enDemo()) throw new Refus("Le mode démonstration n’est pas actif.");
    if (!(await remettreAZero())) throw new Refus("Une remise à zéro est déjà en cours.");
    return "La démonstration est remise à zéro.";
  });
}

/* ---------- Site ---------- */

export async function enregistrerService(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f);
    const nom = texte(f, "nom", "Nom du service", { max: 60 });
    const lettre = texte(f, "lettre", "Lettre", { max: 1 }).toUpperCase();
    if (!/^[A-Z]$/.test(lettre)) throw new Refus("La lettre doit être comprise entre A et Z.");
    const duree = entier(f, "duree", "Durée moyenne", 1, 240);
    const id = ident(f, "id");
    if (id) {
      await sql`update services set nom = ${nom}, lettre = ${lettre}, duree_min = ${duree}, actif = ${coche(f, "actif")}
        where id = ${id} and site_id = ${site.id}`;
    } else {
      await sql`insert into services (site_id, nom, lettre, duree_min) values (${site.id}, ${nom}, ${lettre}, ${duree})`;
    }
    await tracer(u, site.organisation_id, `${site.nom} : service « ${nom} » ${id ? "modifié" : "ajouté"}`);
    await signaler(sql, site.id);
    return id ? "Service enregistré." : "Service ajouté. Attribuez-le à des agents dans « Équipe ».";
  });
}

export async function enregistrerDemarche(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f);
    const nom = texte(f, "nom", "Nom de la démarche", { max: 80 });
    const description = texte(f, "description", "Description", { max: 200, requis: false });
    const pieces = texte(f, "pieces", "Pièces à fournir", { max: 2000, requis: false }).split("\n").map((x) => x.trim()).filter(Boolean);
    const etapes = f.getAll("etape").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
    if (!etapes.length || etapes.length > 8) throw new Refus("Choisissez entre 1 et 8 étapes.");
    const connus = await sql`select id from services where site_id = ${site.id} and id = any(${etapes})`;
    if (connus.length !== new Set(etapes).size) throw new Refus("Une étape ne correspond à aucun service de ce site.");
    const limite = String(f.get("limite") ?? "").trim() ? entier(f, "limite", "Tickets par jour", 1, 5000) : null;
    const id = ident(f, "id");
    if (id) {
      await sql`update demarches set nom = ${nom}, description = ${description}, pieces = ${json(pieces)}, etapes = ${etapes},
        limite_jour = ${limite}, actif = ${coche(f, "actif")} where id = ${id} and site_id = ${site.id}`;
    } else {
      await sql`insert into demarches (site_id, nom, description, pieces, etapes, limite_jour)
        values (${site.id}, ${nom}, ${description}, ${json(pieces)}, ${etapes}, ${limite})`;
    }
    await tracer(u, site.organisation_id, `${site.nom} : démarche « ${nom} » ${id ? "modifiée" : "ajoutée"}`);
    await signaler(sql, site.id);
    return id ? "Démarche enregistrée." : "Démarche ajoutée.";
  });
}

export async function enregistrerGuichet(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f);
    const nom = texte(f, "nom", "Nom", { max: 30 });
    const id = ident(f, "id");
    if (id) await sql`update guichets set nom = ${nom}, actif = ${coche(f, "actif")} where id = ${id} and site_id = ${site.id}`;
    else await sql`insert into guichets (site_id, nom) values (${site.id}, ${nom})`;
    await tracer(u, site.organisation_id, `${site.nom} : « ${nom} » ${id ? "modifié" : "ajouté"}`);
    return "Enregistré.";
  });
}

export async function enregistrerSite(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f);
    const nom = texte(f, "nom", "Nom du site", { max: 80 });
    const adresse = texte(f, "adresse", "Adresse", { max: 160, requis: false });
    const horaires: Horaires = {};
    JOURS.forEach((jour, i) => {
      const plages: [string, string][] = [];
      for (const n of [1, 2]) {
        const a = String(f.get(`j${i + 1}a${n}`) ?? ""), b = String(f.get(`j${i + 1}b${n}`) ?? "");
        if (!a && !b) continue;
        if (!/^\d\d:\d\d$/.test(a) || !/^\d\d:\d\d$/.test(b) || a >= b) throw new Refus(`${jour} : vérifiez les heures d’ouverture et de fermeture.`);
        const avant = plages.at(-1);
        if (avant && a < avant[1]) throw new Refus(`${jour} : les deux plages se chevauchent.`);
        plages.push([a, b]);
      }
      if (plages.length) horaires[String(i + 1)] = plages;
    });
    const fermetures = texte(f, "fermetures", "Jours de fermeture", { max: 3000, requis: false }).split(/\s+/).filter(Boolean).map((d) => {
      const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(d);
      const iso = m && `${m[3]}-${m[2]}-${m[1]}`;
      const date = iso ? new Date(`${iso}T00:00:00Z`) : null;
      if (!iso || !date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) throw new Refus(`« ${d} » n’est pas une date valide. Écrivez JJ/MM/AAAA.`);
      return iso;
    });
    const actif = u.role === "responsable" ? site.actif : coche(f, "actif");
    await sql`update sites set nom = ${nom}, adresse = ${adresse}, horaires = ${json(horaires)}, fermetures = ${json([...new Set(fermetures)].sort())},
      actif = ${actif} where id = ${site.id}`;
    await tracer(u, site.organisation_id, `Site « ${nom} » : informations et horaires modifiés`);
    await signaler(sql, site.id);
    return "Site enregistré.";
  });
}

/* ---------- Organisation ---------- */

export async function ajouterSite(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surOrganisation(f);
    const nom = texte(f, "nom", "Nom du site", { max: 80 });
    const adresse = texte(f, "adresse", "Adresse", { max: 160, requis: false });
    const source = await siteParId(ident(f, "source"));
    if (source && source.organisation_id !== o.id) throw new Refus("Vous n’avez pas accès à ce site.");
    const modele: Modele = (source && (await modeleDepuisSite(source.id))) || { reglages: o.reglages, horaires: {}, services: [], demarches: [], guichets: [] };
    await creerSite(o.id, nom, adresse, modele);
    await tracer(u, o.id, `Site « ${nom} » créé`);
    return "Site créé. Ouvrez-le pour l’ajuster, puis ajoutez ses agents.";
  });
}

export async function enregistrerApparence(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surOrganisation(f);
    const nom = texte(f, "nom", "Nom de l’organisation", { max: 80 });
    const couleur = texte(f, "couleur", "Couleur", { max: 7 });
    if (!/^#[0-9a-f]{6}$/i.test(couleur)) throw new Refus("La couleur n’est pas valide.");
    const reglages: Reglages = { ...o.reglages, apparence: { couleur } };
    await sql`update organisations set nom = ${nom}, reglages = ${json(reglages)} where id = ${o.id}`;
    const logo = f.get("logo");
    if (coche(f, "sanslogo")) await sql`update organisations set logo = null where id = ${o.id}`;
    else if (logo instanceof File && logo.size) {
      if (logo.size > 200_000) throw new Refus("Le logo doit peser moins de 200 Ko.");
      const b = Buffer.from(await logo.arrayBuffer());
      const type = b.subarray(0, 4).toString("hex") === "89504e47" ? "png" : b.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpeg"
        : b.subarray(8, 12).toString("latin1") === "WEBP" ? "webp" : null;
      if (!type) throw new Refus("Le logo doit être une image PNG, JPEG ou WebP.");
      await sql`update organisations set logo = ${`data:image/${type};base64,${b.toString("base64")}`} where id = ${o.id}`;
    }
    await tracer(u, o.id, "Apparence modifiée");
    return "Apparence enregistrée.";
  });
}

export async function enregistrerReglages(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surOrganisation(f);
    const libelles = f.getAll("p_libelle").map((x) => String(x).trim());
    const avances = f.getAll("p_avance").map(Number);
    const vues = new Set<string>();
    const priorites = libelles.flatMap((libelle, i) => {
      if (!libelle) return [];
      const avance = avances[i] ?? 0;
      if (libelle.length > 80 || !Number.isInteger(avance) || avance < 1 || avance > 240) throw new Refus(`Priorité « ${libelle} » : l’avance doit être entre 1 et 240 minutes.`);
      const cle = slugifier(libelle);
      if (!cle || vues.has(cle)) throw new Refus(`La priorité « ${libelle} » est en double ou illisible.`);
      vues.add(cle);
      return [{ cle, libelle, avance }];
    });
    const annonce = texte(f, "annonce", "Annonce vocale", { max: 200 });
    if (!annonce.includes("{numero}") || !annonce.includes("{guichet}")) throw new Refus("L’annonce doit contenir {numero} et {guichet}.");
    const reglages: Reglages = {
      ...o.reglages,
      vocabulaire: {
        usager: texte(f, "usager", "Une personne", { max: 30 }),
        usagers: texte(f, "usagers", "Plusieurs personnes", { max: 30 }),
        guichet: texte(f, "guichet", "Le lieu d’appel", { max: 30 }),
      },
      priorites,
      fonctionnement: {
        delaiAbsent: entier(f, "delaiAbsent", "Délai avant absence", 0, 600),
        delaiRetour: entier(f, "delaiRetour", "Délai de retour", 0, 240),
        horsHoraires: coche(f, "horsHoraires"),
        avis: coche(f, "avis"),
      },
      messages: {
        accueil: texte(f, "accueil", "Message aux usagers", { max: 240, requis: false }),
        ecran: texte(f, "ecran", "Message de l’écran", { max: 160, requis: false }),
        annonce,
      },
    };
    await sql`update organisations set reglages = ${json(reglages)} where id = ${o.id}`;
    await tracer(u, o.id, "Règles de fonctionnement modifiées");
    return "Règles enregistrées.";
  });
}

/* ---------- Équipe ---------- */

export async function enregistrerMembre(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super", "admin", "responsable");
    const role = String(f.get("role"));
    const site = role === "admin" ? undefined : await siteParId(ident(f, "site"));
    const orgId = site?.organisation_id ?? ident(f, "organisation");
    if (!["admin", "responsable", "agent"].includes(role)) throw new Refus("Choisissez un rôle.");
    if (role !== "admin" && !site) throw new Refus("Choisissez un site.");
    if (!peutRegler(u, orgId, site?.id) || (u.role === "responsable" && role !== "agent")) throw new Refus("Vous n’avez pas le droit d’attribuer ce rôle.");
    const [o] = await sql<{ demo: boolean; slug: string }[]>`select demo, slug from organisations where id = ${orgId}`;
    if (!o) throw new Refus("Organisation inconnue.");

    const nom = texte(f, "nom", "Nom", { max: 80 });
    const services = role === "agent" ? f.getAll("service").map(Number).filter(Number.isSafeInteger) : [];
    const id = ident(f, "id");
    let retour = "Membre enregistré.";

    if (id) {
      const [cible] = await sql<{ role: string; site_id: number | null; organisation_id: number | null }[]>`
        select role, site_id, organisation_id from utilisateurs where id = ${id} and not automate`;
      if (!cible || cible.organisation_id !== orgId || (u.role === "responsable" && (cible.role !== "agent" || cible.site_id !== u.site_id)))
        throw new Refus("Vous n’avez pas accès à ce compte.");
      const actif = coche(f, "actif");
      if (id === u.id && (!actif || role !== u.role)) throw new Refus("Vous ne pouvez pas retirer vos propres droits.");
      if (o.demo && (!actif || role !== cible.role || coche(f, "reinitialiser"))) throw new Refus("Les comptes de démonstration restent actifs, avec leur rôle et leur mot de passe.");
      await sql.begin(async (tx) => {
        await tx`update utilisateurs set nom = ${nom}, role = ${role}, site_id = ${site?.id ?? null}, actif = ${actif} where id = ${id}`;
        await tx`delete from agent_services where utilisateur_id = ${id}`;
        await tx`insert into agent_services select ${id}::int, id from services where site_id = ${site?.id ?? 0} and id = any(${services})`;
        if (!actif || cible.site_id !== (site?.id ?? null) || cible.role !== role) {
          await tx`delete from postes where utilisateur_id = ${id}`;
          await tx`delete from sessions where utilisateur_id = ${id}`;
        }
        if (coche(f, "reinitialiser")) {
          const mdp = motDePasseProvisoire();
          await tx`update utilisateurs set hash = ${await hacher(mdp)} where id = ${id}`;
          await tx`delete from sessions where utilisateur_id = ${id}`;
          retour = `Nouveau mot de passe provisoire : ${mdp}\nNotez-le maintenant, il ne sera plus affiché.`;
        }
      });
    } else {
      const identifiant = texte(f, "identifiant", "Identifiant", { max: 40 }).toLowerCase();
      if (!/^[a-z0-9._-]{3,40}$/.test(identifiant)) throw new Refus("L’identifiant accepte les lettres sans accent, chiffres, points et tirets (3 au minimum).");
      const mdp = motDePasseProvisoire();
      await sql.begin(async (tx) => {
        const [n] = await tx<{ id: number }[]>`
          insert into utilisateurs (organisation_id, site_id, identifiant, nom, hash, role)
          values (${orgId}, ${site?.id ?? null}, ${identifiant}, ${nom}, ${await hacher(mdp)}, ${role}) returning id`;
        await tx`insert into agent_services select ${n!.id}::int, id from services where site_id = ${site?.id ?? 0} and id = any(${services})`;
      });
      retour = `Compte créé.\nConnexion : ${await adressePublique(o.slug)}/connexion\nIdentifiant : ${identifiant}\nMot de passe provisoire : ${mdp}\nNotez-le maintenant, il ne sera plus affiché.`;
    }
    await tracer(u, orgId, `Équipe : ${nom} (${role}) ${id ? "modifié" : "ajouté"}`);
    if (site) await signaler(sql, site.id);
    return retour;
  });
}

/* ---------- Super-administration ---------- */

export async function nouvelleOrganisation(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    const nom = texte(f, "nom", "Nom de l’administration", { max: 80 });
    const site = texte(f, "site", "Premier site", { max: 80 });
    const admin = texte(f, "admin", "Nom de l’administrateur", { max: 80 });
    const identifiant = texte(f, "identifiant", "Identifiant", { max: 40 }).toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(identifiant)) throw new Refus("L’identifiant accepte les lettres sans accent, chiffres, points et tirets (3 au minimum).");
    const o = await creerOrganisation(nom, ident(f, "type"), false, estPublic(u));
    if (!o) throw new Refus("Choisissez un type d’établissement.");
    await creerSite(o.id, site, "", o.modele);
    const mdp = motDePasseProvisoire();
    await sql`insert into utilisateurs (organisation_id, identifiant, nom, hash, role)
      values (${o.id}, ${identifiant}, ${admin}, ${await hacher(mdp)}, 'admin')`;
    await tracer(u, o.id, `Organisation « ${nom} » créée`);
    return `« ${nom} » est prête.\nConnexion : ${await adressePublique(o.slug)}/connexion\nIdentifiant : ${identifiant}\nMot de passe provisoire : ${mdp}\nNotez-le maintenant, il ne sera plus affiché.${estPublic(u) ? `\n${TEMPORAIRE}` : ""}`;
  });
}

export async function basculerOrganisation(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    const [o] = await sql<{ id: number; nom: string; actif: boolean }[]>`
      update organisations set actif = not actif where id = ${ident(f, "organisation")} returning id, nom, actif`;
    if (!o) throw new Refus("Organisation inconnue.");
    await tracer(u, o.id, `Organisation « ${o.nom} » ${o.actif ? "réactivée" : "suspendue"}`);
    return o.actif ? "Réactivée." : "Suspendue.";
  });
}

export async function creerType(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    const nom = texte(f, "nom", "Nom du type", { max: 60 });
    const description = texte(f, "description", "Description", { max: 200, requis: false });
    const modele = await modeleDepuisSite(ident(f, "site"));
    if (!modele) throw new Refus("Choisissez le site à prendre comme modèle.");
    await sql`insert into types_etablissement (nom, description, modele, ephemere) values (${nom}, ${description}, ${json(modele)}, ${estPublic(u)})`;
    await tracer(u, null, `Type « ${nom} » créé`);
    return `Le type « ${nom} » est disponible pour les nouvelles organisations.${estPublic(u) ? `\n${TEMPORAIRE}` : ""}`;
  });
}

export async function modifierType(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    const nom = texte(f, "nom", "Nom du type", { max: 60 });
    if (estPublic(u) && !(await sql`select 1 from types_etablissement where id = ${ident(f, "id")} and ephemere`).length) {
      throw new Refus("En démonstration, les types livrés sont protégés. Créez le vôtre à partir d’un site.");
    }
    await sql`update types_etablissement set nom = ${nom}, description = ${texte(f, "description", "Description", { max: 200, requis: false })},
      actif = ${coche(f, "actif")} where id = ${ident(f, "id")}`;
    await tracer(u, null, `Type « ${nom} » modifié`);
    return "Type enregistré.";
  });
}

/* ---------- Bornes ---------- */

export async function gererBorne(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f);
    const id = ident(f, "id");
    if (f.get("geste") === "retirer") {
      const [b] = await sql<{ nom: string }[]>`delete from bornes where id = ${id} and site_id = ${site.id} returning nom`;
      if (!b) throw new Refus("Cette borne n’existe plus.");
      await tracer(u, site.organisation_id, `${site.nom} : borne « ${b.nom} » retirée`);
      return "Borne retirée.";
    }
    let borne = id;
    if (!id) {
      const nom = texte(f, "nom", "Nom de la borne", { max: 40 });
      const [b] = await sql<{ id: number }[]>`insert into bornes (site_id, nom) values (${site.id}, ${nom}) returning id`;
      borne = b!.id;
      await tracer(u, site.organisation_id, `${site.nom} : borne « ${nom} » ajoutée`);
    }
    const code = await nouveauCode(borne, site.id);
    return `Sur la borne, ouvrez ${await adressePublique(site.org_slug)}/borne\nCode : ${code}\nValable 15 minutes, une seule fois.`;
  });
}
