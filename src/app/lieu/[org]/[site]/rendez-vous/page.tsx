import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { trouverSite } from "@/lib/file.ts";
import { rdvDuTelephone } from "@/lib/rendezvous.ts";
import { lireAppareil, visiteur } from "@/lib/visiteur.ts";
import { VueRetrouver } from "@/vues/rendezvous.tsx";

export const metadata: Metadata = { title: "Mon rendez-vous", robots: { index: false } };

export default async function Retrouver({ params }: { params: Promise<{ org: string; site: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  if (!s?.o["module.rendezvous"]) notFound();
  const [siens, qui] = await Promise.all([rdvDuTelephone(s.id, await lireAppareil()), visiteur(s)]);
  return <VueRetrouver s={s} siens={siens} {...qui} />;
}
