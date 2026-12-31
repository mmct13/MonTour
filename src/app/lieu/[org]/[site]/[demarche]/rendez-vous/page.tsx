import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Direct } from "@/composants/direct.tsx";
import { demarchesOuvertes, trouverSite } from "@/lib/file.ts";
import { joursLibres, lireRdv, reservable } from "@/lib/rendezvous.ts";
import { visiteur } from "@/lib/visiteur.ts";
import { VueCreneaux } from "@/vues/creneaux.tsx";

export const metadata: Metadata = { title: "Prendre rendez-vous" };

export default async function PageCreneaux({ params, searchParams }: {
  params: Promise<{ org: string; site: string; demarche: string }>; searchParams: Promise<{ de?: string }>;
}) {
  const [p, { de }] = await Promise.all([params, searchParams]);
  const s = await trouverSite(p.org, p.site);
  const d = s && (await demarchesOuvertes(s.id)).find((x) => String(x.id) === p.demarche);
  const ancien = typeof de === "string" ? await lireRdv(de) : undefined;
  if (!s || !d || (de && (ancien?.site_id !== s.id || ancien.demarche_id !== d.id)) || (!ancien && !reservable(s, d))) notFound();
  if (ancien && !ancien.modifiable) redirect(`/rendez-vous/${ancien.jeton}`);
  const [jours, qui] = await Promise.all([joursLibres(s, d, { sauf: ancien?.jeton }), visiteur(s)]);
  return <><Direct site={s.id} /><VueCreneaux s={s} d={d} jours={jours} de={ancien?.jeton} {...qui} /></>;
}
