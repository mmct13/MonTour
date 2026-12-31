import { direCode, fichierAgenda } from "@/lib/domaine/creneaux.ts";
import { adressePublique, orgImposee } from "@/lib/hote.ts";
import { voixDe } from "@/lib/langues.ts";
import { lireRdv } from "@/lib/rendezvous.ts";

/** Le rendez-vous au format des agendas de téléphone et d'ordinateur. */
export async function GET(_: Request, { params }: { params: Promise<{ jeton: string }> }) {
  const r = await lireRdv((await params).jeton);
  if (!r || r.statut !== "pris" || ((await orgImposee()) ?? r.site.org_slug) !== r.site.org_slug) return new Response(null, { status: 404 });
  const v = await voixDe(r.site, r.langue_id), lien = `${await adressePublique(r.site.org_slug)}/rendez-vous/${r.jeton}`;
  const texte = [`${v.t("rdv.code")} : ${direCode(r.code)}`, ...(r.pieces.length ? [`${v.t("demarche.pieces")} : ${r.pieces.map(v.d).join(", ")}`] : []), lien].join("\n");
  const fichier = fichierAgenda({
    uid: `${r.jeton}@montour`, debut: r.prevu_a, minutes: r.site.o["rdv.duree"], titre: `${v.d(r.demarche)}, ${r.site.org_nom}`,
    lieu: [r.site.org_nom, r.site.nom, r.site.adresse].filter(Boolean).join(", "), texte, lien, rappel: r.site.o["rdv.rappel"],
  });
  return new Response(fichier, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": "attachment; filename=\"rendez-vous.ics\"", "Cache-Control": "private, no-store" } });
}
