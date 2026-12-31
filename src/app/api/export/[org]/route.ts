import type { NextRequest } from "next/server";
import { sql } from "@/lib/db.ts";
import { intervalle, lirePeriode, versCsv } from "@/lib/domaine/statistiques.ts";
import { orgImposee } from "@/lib/hote.ts";
import { peutRegler, utilisateur } from "@/lib/session.ts";
import { optionsOrganisation, siteParId } from "@/lib/sites.ts";
import { aujourdhui, detail, parJour, rdvParJour } from "@/lib/statistiques.ts";

const ISSUES: Record<string, string> = { termine: "Terminé", suite: "Étape suivante", transfert: "Réorienté", absent: "Absent" };
const CANAUX: Record<string, string> = { mobile: "Téléphone", borne: "Borne", accueil: "Accueil" };

export async function GET(req: NextRequest, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const u = await utilisateur();
  const q = req.nextUrl.searchParams;
  const site = q.has("site") ? Number(q.get("site")) : undefined;
  const [o] = await sql<{ id: number; slug: string }[]>`select id, slug from organisations where slug = ${org}`;
  if (!u || !o || ((await orgImposee()) ?? org) !== org || !peutRegler(u, o.id, site)) return new Response("Accès refusé.", { status: 403 });
  const options = site ? (await siteParId(site))?.o : await optionsOrganisation(o.id);
  if (!options?.["module.statistiques"] || (u.role === "responsable" && !options["droits.statistiques"])) return new Response("Accès refusé.", { status: 403 });
  // Le site demandé est toujours recherché dans cette organisation.
  const sites = (await sql<{ id: number; nom: string }[]>`select id, nom from sites where organisation_id = ${o.id} order by nom`)
    .filter((s) => site === undefined || s.id === site);
  if (!sites.length) return new Response("Site inconnu.", { status: 404 });

  const d = intervalle(lirePeriode(q.get("periode"), options["stats.periodes"]), await aujourdhui());
  const ids = sites.map((s) => s.id);
  let csv: string;
  if (q.get("quoi") === "passages") {
    csv = versCsv(["Date", "Site", "Ticket", "Démarche", "Service", "Guichet", "Pris par", "Prioritaire", "Arrivée", "Appel", "Fin", "Attente (min)", "Au guichet (min)", "Résultat"],
      (await detail(ids, d)).map((l) => [l.jour, l.site, l.numero, l.demarche, l.service, l.guichet, CANAUX[l.canal] ?? l.canal, l.prioritaire ? "Oui" : "Non",
        l.arrivee, l.appel, l.fin, l.attente, l.duree, ISSUES[l.issue] ?? l.issue]));
  } else if (q.get("quoi") === "rendezvous") {
    if (!options["module.rendezvous"]) return new Response("Accès refusé.", { status: 403 });
    csv = versCsv(["Date", "Site", "Rendez-vous pris", "Honorés", "Dont en retard", "Annulés", "Manqués", "Encore attendus"],
      (await rdvParJour(ids, d)).map((l) => [l.jour, l.site, l.pris, l.honores, l.tard, l.annules, l.manques, l.attendus]));
  } else {
    const blocs = await Promise.all(sites.map(async (s) => (await parJour([s.id], d)).map((j) =>
      [j.jour, s.nom, j.tickets, j.termines, j.annules, j.appels, j.absents, j.attente, j.duree, j.content, j.moyen, j.mecontent])));
    csv = versCsv(["Date", "Site", "Tickets", "Terminés", "Annulés", "Appels", "Absents", "Attente moyenne (min)", "Au guichet (min)", "Avis satisfait", "Avis moyen", "Avis pas satisfait"], blocs.flat());
  }
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, no-store",
    "Content-Disposition": `attachment; filename="mon-tour_${o.slug}_${d.de}_${d.a}.csv"`,
  } });
}
