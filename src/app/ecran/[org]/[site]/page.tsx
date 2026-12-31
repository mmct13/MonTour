import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Habillage } from "@/composants/base.tsx";
import { Direct } from "@/composants/direct.tsx";
import { Annonces } from "@/composants/annonces.tsx";
import { Horloge } from "@/composants/temps.tsx";
import { sql } from "@/lib/db.ts";
import { direAttente } from "@/lib/domaine/estimation.ts";
import { adressePublique } from "@/lib/hote.ts";
import { appelsRecents, etatFile, trouverSite } from "@/lib/file.ts";

export const metadata: Metadata = { title: "Écran" };

export default async function Ecran({ params }: { params: Promise<{ org: string; site: string }> }) {
  const p = await params;
  const s = await trouverSite(p.org, p.site);
  if (!s) notFound();
  const base = await adressePublique(p.org);
  const [appels, etat, services, qr] = await Promise.all([
    appelsRecents(s.id, 5), etatFile(s.id),
    sql<{ id: number; nom: string; lettre: string }[]>`select id, nom, lettre from services where site_id = ${s.id} and actif order by lettre`,
    QRCode.toString(`${base}/lieu/${p.org}/${p.site}`, { type: "svg", margin: 0, color: { dark: "#0f211a" } }),
  ]);
  const [dernier, ...avant] = appels;
  return (
    <Habillage couleur={s.reglages.apparence.couleur} className="flex h-dvh flex-col overflow-hidden bg-fond">
      <Direct site={s.id} secours={15} />
      <header className="flex items-center justify-between bg-marque px-[2.5vw] py-[1.4vh] text-sur-marque">
        <div className="flex items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logo && <img src={s.logo} alt="" className="size-[7vh] rounded-lg bg-white object-contain p-1" />}
          <p className="font-titre text-[clamp(1.4rem,2.6vw,3.5rem)] leading-tight font-bold">{s.org_nom}<span className="block text-[0.6em] font-normal">{s.nom}</span></p>
        </div>
        <p className="numero text-[clamp(2rem,4vw,5rem)]"><Horloge /></p>
      </header>
      <div className="pagne shrink-0" />
      <main className="grid min-h-0 flex-1 grid-cols-[1.75fr_1fr]">
        <section className="flex min-h-0 flex-col">
          <div key={dernier?.annonce} className={`grid min-h-0 flex-1 place-content-center px-[2vw] text-center ${dernier?.statut === "appele" ? "clignote bg-appel" : "bg-white"}`}>
            {dernier ? (
              <>
                <p className="numero text-[min(21vw,40vh)]">{dernier.numero}</p>
                <p className="mt-[2vh] font-titre text-[min(6.5vw,12vh)] leading-none font-bold">{dernier.guichet}</p>
              </>
            ) : <p className="font-titre text-[4vw] font-bold">Bienvenue</p>}
          </div>
          <ol className="grid h-[17vh] shrink-0 grid-cols-4 divide-x divide-trait border-t border-trait bg-white">
            {avant.map((a) => (
              <li key={a.id} className="grid place-content-center px-2 text-center">
                <span className="numero text-[min(4vw,7vh)]">{a.numero}</span>
                <span className="mt-1 text-[min(1.6vw,2.8vh)]">{a.guichet}</span>
              </li>
            ))}
          </ol>
        </section>
        <aside className="flex min-h-0 flex-col justify-between gap-[2vh] border-l border-trait px-[2vw] py-[3vh]">
          <div className="min-h-0 overflow-hidden">
            <h1 className="text-[min(2.4vw,4.2vh)]">Temps d’attente</h1>
            <ul className="mt-[1.5vh] divide-y divide-trait text-[min(1.55vw,2.8vh)]">
              {services.map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-3 py-[1.2vh]">
                  <span><strong>{x.lettre}</strong> {x.nom}</span>
                  <strong className="shrink-0 text-marque">{direAttente(etat.parService.get(x.id) ?? null)}</strong>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center gap-[1.5vw]">
            <div className="size-[min(11vw,20vh)] shrink-0 rounded-lg bg-white p-3 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="text-[min(1.7vw,3vh)] leading-snug font-bold">Prenez votre ticket avec votre téléphone</p>
          </div>
        </aside>
      </main>
      <footer className="flex shrink-0 items-center justify-between gap-6 bg-encre px-[2.5vw] py-[1.6vh] text-[min(1.7vw,3vh)] text-white">
        <p>{s.reglages.messages.ecran}</p>
        <Annonces modele={s.reglages.messages.annonce} appels={appels.filter((a) => a.statut === "appele").map(({ numero, guichet, annonce }) => ({ numero, guichet, annonce }))} />
      </footer>
    </Habillage>
  );
}
