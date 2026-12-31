"use server";

import { revalidatePath } from "next/cache";
import type { Retour } from "@/composants/formulaire.tsx";
import { creerOrganisation, creerSite, json, modeleDepuisSite, noter } from "@/lib/admin.ts";
import { verifierContenu } from "@/lib/contenu.ts";
import { nouveauCode } from "@/lib/bornes.ts";
import { signaler, sql } from "@/lib/db.ts";
import { DEMO_JETABLE, enDemo, remettreAZero, SUPER_DEMO } from "@/lib/demo.ts";
import { verifierHoraires, type Horaires } from "@/lib/domaine/horaires.ts";
import { Refus, siteParId } from "@/lib/file.ts";
import { rdvSurFermeture } from "@/lib/rendezvous.ts";
import { pluriel } from "@/lib/domaine/texte.ts";
import { optionsOrganisation } from "@/lib/sites.ts";
import { CLES_TEXTE } from "@/lib/voix.ts";
import { adressePublique, identifiantComplet } from "@/lib/hote.ts";
import { hacher, motDePasseProvisoire } from "@/lib/motdepasse.ts";
import { CATALOGUE, dateValide, type Cle, type CleTexte } from "@/lib/catalogue.ts";
import type { ChampDemande, Modele } from "@/lib/reglages.ts";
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

function lireJson<T>(f: FormData, nom: string, defaut: T): T {
  try {
    const v = JSON.parse(String(f.get(nom) ?? "null")) as T | null;
    return v === null || Array.isArray(v) !== Array.isArray(defaut) ? defaut : v;
  } catch {
    return defaut;
  }
}
function lireHoraires(f: FormData, nom = "horaires"): Horaires {
  const h = verifierHoraires(lireJson<unknown>(f, nom, {}));
  if (typeof h === "string") throw new Refus(h);
  return h;
}

/** Vérifie une image envoyée et la rend sous forme de texte, ou null si aucune n'est fournie. */
async function lireImage(f: FormData, nom: string, libelle: string, ko: number) {
  const x = f.get(nom);
  if (!(x instanceof File) || !x.size) return null;
  if (x.size > ko * 1000) throw new Refus(`${libelle} : ${ko} Ko au maximum.`);
  const b = Buffer.from(await x.arrayBuffer());
  const type = b.subarray(0, 4).toString("hex") === "89504e47" ? "png" : b.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpeg"
    : b.subarray(8, 12).toString("latin1") === "WEBP" ? "webp" : null;
  if (!type) throw new Refus(`${libelle} : choisissez une image PNG, JPEG ou WebP.`);
  return `data:image/${type};base64,${b.toString("base64")}`;
}

const VIERGE: Modele = { reglages: {}, horaires: {}, services: [], demarches: [], guichets: [] };

/* ---------- Droits ---------- */

/** `droit` : ce qu'un responsable doit être autorisé à modifier. */
async function surSite(f: FormData, droit: Cle & `droits.${string}`) {
  const u = await exiger("super", "admin", "responsable");
  const site = await siteParId(ident(f, "site"));
  if (!site || !peutRegler(u, site.organisation_id, site.id)) throw new Refus("Vous n’avez pas accès à ce site.");
  if (u.role === "responsable" && !site.o[droit]) throw new Refus("Votre administrateur se réserve ce réglage.");
  return { u, site };
}

async function surOrganisation(f: FormData) {
  const u = await exiger("super", "admin");
  const id = ident(f, "organisation");
  const [o] = await sql<{ id: number; slug: string; demo: boolean }[]>`select id, slug, demo from organisations where id = ${id}`;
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
    if (DEMO_JETABLE) throw new Refus("Cette démonstration repart de zéro toute seule quand plus personne ne l’utilise.");
    if (!(await remettreAZero())) throw new Refus("Une remise à zéro est déjà en cours.");
    return "La démonstration est remise à zéro.";
  });
}

/* ---------- Site ---------- */

export async function enregistrerService(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f, "droits.services");
    const nom = texte(f, "nom", "Nom du service", { max: 60 });
    const lettre = texte(f, "lettre", "Lettre", { max: 1 }).toUpperCase();
    if (!/^[A-Z]$/.test(lettre)) throw new Refus("La lettre doit être comprise entre A et Z.");
    const duree = entier(f, "duree", "Durée moyenne", 1, 240);
    const id = ident(f, "id");
    const places = String(f.get("rdv_places") ?? "").trim() ? entier(f, "rdv_places", "Rendez-vous par créneau", 0, 500) : null;
    if (id) {
      await sql`update services set nom = ${nom}, lettre = ${lettre}, duree_min = ${duree}, rdv_places = ${places}, actif = ${coche(f, "actif")}
        where id = ${id} and site_id = ${site.id}`;
    } else {
      await sql`insert into services (site_id, nom, lettre, duree_min, rdv_places) values (${site.id}, ${nom}, ${lettre}, ${duree}, ${places})`;
    }
    await tracer(u, site.organisation_id, `${site.nom} : service « ${nom} » ${id ? "modifié" : "ajouté"}`);
    await signaler(sql, site.id);
    return id ? "Service enregistré." : "Service ajouté. Attribuez-le à des agents dans « Équipe ».";
  });
}

export async function enregistrerDemarche(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f, "droits.demarches");
    const nom = texte(f, "nom", "Nom de la démarche", { max: 80 });
    const description = texte(f, "description", "Description", { max: 200, requis: false });
    const pieces = texte(f, "pieces", "Pièces à fournir", { max: 2000, requis: false }).split("\n").map((x) => x.trim()).filter(Boolean);
    const etapes = f.getAll("etape").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
    if (!etapes.length || etapes.length > 8) throw new Refus("Choisissez entre 1 et 8 étapes.");
    const connus = await sql`select id from services where site_id = ${site.id} and id = any(${etapes})`;
    if (connus.length !== new Set(etapes).size) throw new Refus("Une étape ne correspond à aucun service de ce site.");
    const limite = String(f.get("limite") ?? "").trim() ? entier(f, "limite", "Tickets par jour", 1, 5000) : null;
    const icone = texte(f, "icone", "Icône", { max: 20, requis: false }), prix = texte(f, "prix", "Prix indicatif", { max: 60, requis: false });
    const champs = lireJson<ChampDemande[]>(f, "champs", []).map((c) => ({ libelle: String(c?.libelle ?? "").trim(), requis: c?.requis === true })).filter((c) => c.libelle);
    if (champs.length > 5 || champs.some((c) => c.libelle.length > 60) || new Set(champs.map((c) => c.libelle)).size !== champs.length) throw new Refus("Informations demandées : 5 au maximum, toutes différentes.");
    const horaires = f.has("horaires") ? json(lireHoraires(f)) : null;
    const id = ident(f, "id");
    if (id) {
      await sql`update demarches set nom = ${nom}, description = ${description}, pieces = ${json(pieces)}, etapes = ${etapes}, icone = ${icone}, prix = ${prix},
        champs = ${json(champs)}, horaires = ${horaires}, borne = ${coche(f, "borne")}, rdv = ${coche(f, "rdv")}, limite_jour = ${limite}, actif = ${coche(f, "actif")} where id = ${id} and site_id = ${site.id}`;
    } else {
      await sql`insert into demarches (site_id, nom, description, pieces, etapes, limite_jour, icone, prix, champs, horaires, borne, rdv, rang)
        values (${site.id}, ${nom}, ${description}, ${json(pieces)}, ${etapes}, ${limite}, ${icone}, ${prix}, ${json(champs)}, ${horaires}, ${coche(f, "borne")}, ${coche(f, "rdv")},
          (select coalesce(max(rang), 0) + 1 from demarches where site_id = ${site.id}))`;
    }
    await tracer(u, site.organisation_id, `${site.nom} : démarche « ${nom} » ${id ? "modifiée" : "ajoutée"}`);
    await signaler(sql, site.id);
    return id ? "Démarche enregistrée." : "Démarche ajoutée.";
  });
}

export async function enregistrerGuichet(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f, "droits.guichets");
    const nom = texte(f, "nom", "Nom", { max: 30 });
    const id = ident(f, "id");
    if (id) await sql`update guichets set nom = ${nom}, actif = ${coche(f, "actif")} where id = ${id} and site_id = ${site.id}`;
    else await sql`insert into guichets (site_id, nom, rang) values (${site.id}, ${nom}, (select coalesce(max(rang), 0) + 1 from guichets where site_id = ${site.id}))`;
    await tracer(u, site.organisation_id, `${site.nom} : « ${nom} » ${id ? "modifié" : "ajouté"}`);
    return "Enregistré.";
  });
}

export async function enregistrerSite(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f, "droits.horaires");
    const nom = texte(f, "nom", "Nom du site", { max: 80 });
    const adresse = texte(f, "adresse", "Adresse", { max: 160, requis: false });
    const horaires = lireHoraires(f);
    const fermetures = texte(f, "fermetures", "Jours de fermeture", { max: 3000, requis: false }).split(/\s+/).filter(Boolean).map((d) => {
      const iso = d.split("/").reverse().join("-");
      if (!dateValide(iso)) throw new Refus(`« ${d} » n’est pas une date valide. Écrivez JJ/MM ou JJ/MM/AAAA.`);
      return iso;
    });
    const actif = u.role === "responsable" ? site.actif : coche(f, "actif");
    // Module fermé : les heures déjà choisies sont gardées.
    const rdv = !site.o["module.rendezvous"] ? site.rdv_horaires : f.has("rdv_horaires") ? lireHoraires(f, "rdv_horaires") : null;
    await sql`update sites set nom = ${nom}, adresse = ${adresse}, horaires = ${json(horaires)}, rdv_horaires = ${rdv ? json(rdv) : null}, fermetures = ${json([...new Set(fermetures)].sort())},
      actif = ${actif} where id = ${site.id}`;
    await tracer(u, site.organisation_id, `Site « ${nom} » : informations et horaires modifiés`);
    await signaler(sql, site.id);
    const n = await rdvSurFermeture((await siteParId(site.id))!);
    return n ? `Site enregistré. Attention : ${pluriel(n, "rendez-vous déjà pris tombe", "rendez-vous déjà pris tombent")} un jour de fermeture. La page de chaque rendez-vous invite à choisir un autre créneau.` : "Site enregistré.";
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
    const modele: Modele = (source && (await modeleDepuisSite(source.id))) || VIERGE;
    await creerSite(o.id, nom, adresse, modele, source?.reglages);
    await tracer(u, o.id, `Site « ${nom} » créé`);
    return "Site créé. Ouvrez-le pour l’ajuster, puis ajoutez ses agents.";
  });
}

export async function enregistrerIdentite(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surOrganisation(f);
    const nom = texte(f, "nom", "Nom de l’organisation", { max: 80 });
    const [logo, image] = await Promise.all([lireImage(f, "logo", "Logo", 200), lireImage(f, "image", "Image d’accueil", 600)]);
    await sql`update organisations set nom = ${nom} where id = ${o.id}`;
    if (logo || coche(f, "sanslogo")) await sql`update organisations set logo = ${logo} where id = ${o.id}`;
    if (image || coche(f, "sansimage")) await sql`update organisations set image = ${image}, image_v = left(md5(${image}), 10) where id = ${o.id}`;
    await tracer(u, o.id, "Nom, logo ou image modifiés");
    return "Identité enregistrée.";
  });
}

/** Monte ou descend une démarche ou un guichet d'un cran. */
export async function deplacer(_: Retour, f: FormData) {
  return tenter(async () => {
    const quoi = f.get("quoi") === "guichets" ? "guichets" : "demarches";
    const { site } = await surSite(f, `droits.${quoi}`);
    await sql.begin(async (tx) => {
      const ids = (await tx<{ id: number }[]>`select id from ${tx(quoi)} where site_id = ${site.id} order by rang, id for update`).map((x) => x.id);
      const i = ids.indexOf(ident(f, "id")), j = f.get("sens") === "haut" ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
      await tx`update ${tx(quoi)} t set rang = x.n from unnest(${ids}::int[]) with ordinality x(id, n) where t.id = x.id`;
    });
    await signaler(sql, site.id);
    return "";
  });
}

/* ---------- Langues ---------- */

async function surLangues(f: FormData) {
  const { u, o } = await surOrganisation(f);
  if (!(await optionsOrganisation(o.id))["module.langues"]) throw new Refus("Le module « Plusieurs langues » n’est pas ouvert.");
  return { u, o };
}

function lireLangue(f: FormData) {
  const nom = texte(f, "nom", "Nom de la langue", { max: 30 });
  const code = texte(f, "code", "Code de la voix", { max: 8, requis: false });
  if (code && !/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(code)) throw new Refus("Le code de la voix ressemble à « en » ou « en-GB ». Laissez vide si vous ne le connaissez pas.");
  if (nom.toLowerCase() === "français") throw new Refus("Le français est déjà la langue d’origine.");
  return { nom, code };
}

export async function ajouterLangue(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surLangues(f);
    const { nom, code } = lireLangue(f);
    await sql`insert into langues (organisation_id, nom, code) values (${o.id}, ${nom}, ${code})`;
    await tracer(u, o.id, `Langue « ${nom} » ajoutée`);
    return "Langue ajoutée. Traduisez ses textes, puis proposez-la aux usagers.";
  });
}

export async function enregistrerLangue(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, o } = await surLangues(f);
    const id = ident(f, "id");
    if (f.get("geste") === "retirer") {
      const [l] = await sql<{ nom: string }[]>`delete from langues where id = ${id} and organisation_id = ${o.id} returning nom`;
      if (!l) throw new Refus("Cette langue n’existe plus.");
      await tracer(u, o.id, `Langue « ${l.nom} » retirée`);
      return "Langue retirée.";
    }
    const { nom, code } = lireLangue(f);
    const textes: Record<string, string> = {};
    for (const [champ, brut] of f.entries()) {
      if (!champ.startsWith("t:")) continue;
      const cle = champ.slice(2), v = String(brut).trim();
      const d = CLES_TEXTE.includes(cle as CleTexte) ? CATALOGUE[cle as CleTexte] : null;
      if (!v || (!d && !cle.startsWith("="))) continue;
      if (v.length > 600) throw new Refus(`Une traduction dépasse 600 caractères : « ${v.slice(0, 40)}… »`);
      const manque = d?.type === "texte" && d.vars?.find((x) => !v.includes(`{${x}}`));
      if (manque) throw new Refus(`« ${v} » doit contenir {${manque}}.`);
      textes[cle] = v;
    }
    const r = await sql`update langues set nom = ${nom}, code = ${code}, actif = ${coche(f, "actif")}, textes = ${json(textes)} where id = ${id} and organisation_id = ${o.id}`;
    if (!r.count) throw new Refus("Cette langue n’existe plus.");
    await tracer(u, o.id, `Langue « ${nom} » modifiée`);
    return "Traductions enregistrées.";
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
    if (u.role === "responsable" && !site!.o["droits.equipe"]) throw new Refus("Votre administrateur se réserve ce réglage.");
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
      retour = `Compte créé.\nConnexion : ${await adressePublique(o.slug)}/connexion\nIdentifiant : ${identifiantComplet(identifiant, o.slug)}\nMot de passe provisoire : ${mdp}\nNotez-le maintenant, il ne sera plus affiché.`;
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
    return `« ${nom} » est prête.\nConnexion : ${await adressePublique(o.slug)}/connexion\nIdentifiant : ${identifiantComplet(identifiant, o.slug)}\nMot de passe provisoire : ${mdp}\nNotez-le maintenant, il ne sera plus affiché.${estPublic(u) ? `\n${TEMPORAIRE}` : ""}`;
  });
}

export async function basculerOrganisation(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    if (estPublic(u) && (await sql`select 1 from organisations where id = ${ident(f, "organisation")} and demo`).length) {
      throw new Refus("En démonstration, les établissements fictifs restent ouverts. Créez une organisation pour essayer.");
    }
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
    const modele = ident(f, "site") ? await modeleDepuisSite(ident(f, "site")) : VIERGE;
    if (!modele) throw new Refus("Choisissez le site à prendre comme modèle.");
    modele.reglages = Object.fromEntries(Object.entries(modele.reglages).filter(([c]) => !c.startsWith("module.")));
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

/** Contenu d'un type : services, démarches, guichets et horaires proposés aux nouvelles organisations. */
export async function enregistrerContenu(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    const c = verifierContenu(lireJson<unknown>(f, "contenu", {}));
    if (typeof c === "string") throw new Refus(c);
    const [t] = await sql<{ nom: string }[]>`update types_etablissement set modele = modele || ${json(c)}
      where id = ${ident(f, "id")} and (ephemere or ${!estPublic(u)}) returning nom`;
    if (!t) throw new Refus("En démonstration, les types livrés sont protégés. Créez le vôtre à partir d’un site.");
    await tracer(u, null, `Type « ${t.nom} » : contenu modifié`);
    return "Contenu enregistré. Les organisations déjà créées ne changent pas.";
  });
}

export async function changerLogoProduit(_: Retour, f: FormData) {
  return tenter(async () => {
    const u = await exiger("super");
    if (estPublic(u)) throw new Refus("En démonstration, la plateforme est protégée.");
    const logo = await lireImage(f, "logo", "Logo", 200);
    if (logo) await sql`insert into parametres (cle, valeur) values ('logo', ${json(logo)}) on conflict (cle) do update set valeur = excluded.valeur`;
    else if (coche(f, "sanslogo")) await sql`delete from parametres where cle = 'logo'`;
    else throw new Refus("Choisissez une image.");
    await tracer(u, null, "Logo du produit modifié");
    return "Logo enregistré.";
  });
}

/* ---------- Bornes ---------- */

export async function gererBorne(_: Retour, f: FormData) {
  return tenter(async () => {
    const { u, site } = await surSite(f, "droits.bornes");
    if (!site.o["module.borne"]) throw new Refus("Le module « Borne d’accueil » n’est pas ouvert.");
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
