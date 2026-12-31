import { Annonces } from "@/composants/annonces.tsx";
import { Habillage } from "@/composants/base.tsx";
import { Defile } from "@/composants/defile.tsx";
import { Horloge } from "@/composants/temps.tsx";
import { fuseau } from "@/lib/domaine/horaires.ts";
import type { EtatFile, Site, Statut } from "@/lib/file.ts";
import type { Voix } from "@/lib/voix.ts";

type Appel = { id: string; numero: string; guichet: string; statut: Statut; annonce: string };

export function VueEcran({ s, v, appels, etat, services, qr }: { s: Site; v: Voix; appels: Appel[]; etat: EtatFile; services: { id: number; nom: string; lettre: string }[]; qr: string }) {
  const { o } = s;
  const [dernier, ...avant] = appels;
  const cote = o["ecran.attente"] || o["ecran.qr"];
  const place = o["ecran.appels"];
  return (
    <Habillage o={o} className="flex h-dvh flex-col overflow-hidden bg-fond">
      <header className="flex items-center justify-between bg-marque px-[2.5vw] py-[1.4vh] text-sur-marque">
        <div className="flex items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logo && <img src={s.logo} alt="" className="size-[7vh] rounded-lg bg-white object-contain p-1" />}
          <p className="font-titre text-[clamp(1.4rem,2.6vw,3.5rem)] leading-tight font-bold">{s.org_nom}<span className="block text-[0.6em] font-normal">{s.nom}</span></p>
        </div>
        {o["ecran.horloge"] && <p className="numero text-[clamp(2rem,4vw,5rem)]"><Horloge fuseau={fuseau()} /></p>}
      </header>
      <div className="pagne shrink-0" />
      <main className={`grid min-h-0 flex-1 ${cote ? "grid-cols-[1.75fr_1fr]" : ""}`}>
        <section className="flex min-h-0 flex-col">
          <div key={dernier?.annonce} className={`grid min-h-0 flex-1 place-content-center px-[2vw] text-center ${dernier?.statut === "appele" ? "clignote bg-appel text-sur-appel" : "bg-white"}`}>
            {dernier ? (
              <>
                <p className="numero whitespace-nowrap" style={{ fontSize: `min(${84 / Math.max(4, dernier.numero.length)}vw, 40vh)` }}>{dernier.numero}</p>
                <p className="mt-[2vh] font-titre text-[min(6.5vw,12vh)] leading-none font-bold">{dernier.guichet}</p>
              </>
            ) : <p className="font-titre text-[4vw] font-bold">{v.t("ecran.bienvenue")}</p>}
          </div>
          {place > 0 && (
            <ol className={`grid shrink-0 gap-px border-t border-trait bg-trait ${place > 4 ? "h-[26vh] grid-rows-2" : "h-[17vh]"}`} style={{ gridTemplateColumns: `repeat(${place > 4 ? Math.ceil(place / 2) : place}, minmax(0, 1fr))` }}>
              {Array.from({ length: place > 4 ? Math.ceil(place / 2) * 2 : place }, (_, i) => avant[i]).map((a, i) => (
                <li key={a?.id ?? `vide${i}`} className="grid place-content-center bg-white px-2 text-center">
                  {a && <><span className="numero text-[min(4vw,7vh)]">{a.numero}</span><span className="mt-1 truncate text-[min(1.6vw,2.8vh)]">{a.guichet}</span></>}
                </li>
              ))}
            </ol>
          )}
        </section>
        {cote && (
          <aside className="flex min-h-0 flex-col justify-between gap-[2vh] border-l border-trait px-[2vw] py-[3vh]">
            {o["ecran.attente"] && (
              <div className="min-h-0 overflow-hidden">
                <h1 className="text-[min(2.4vw,4.2vh)]">{v.t("ecran.titreAttente")}</h1>
                <ul className="mt-[1.5vh] divide-y divide-trait text-[min(1.55vw,2.8vh)]">
                  {services.map((x) => (
                    <li key={x.id} className="flex items-baseline justify-between gap-3 py-[1.2vh]">
                      <span>{o["numero.lettre"] && <strong>{x.lettre}</strong>} {x.nom}</span>
                      <strong className="shrink-0 text-marque-texte">{v.attente(etat.parService.get(x.id) ?? null)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {o["ecran.qr"] && (
              <div className={`flex items-center gap-[1.5vw] ${o["ecran.attente"] ? "" : "my-auto flex-col text-center"}`}>
                <div className={`shrink-0 rounded-lg bg-white p-3 [&_svg]:size-full ${o["ecran.attente"] ? "size-[min(11vw,20vh)]" : "size-[min(24vw,44vh)]"}`} dangerouslySetInnerHTML={{ __html: qr }} />
                <p className="text-[min(1.7vw,3vh)] leading-snug font-bold">{v.t("ecran.invitation")}</p>
              </div>
            )}
          </aside>
        )}
      </main>
      <footer className="flex min-h-[7vh] shrink-0 items-center justify-between gap-6 bg-encre px-[2.5vw] py-[1.6vh] text-[min(1.7vw,3vh)] text-white">
        <Defile messages={o["ecran.messages"]} secondes={o["ecran.duree"]} />
        {(o["ecran.carillon"] || o["ecran.voix"]) && (
          <Annonces modele={o["ecran.voix"] ? v.t("ecran.annonce") : null} carillon={o["ecran.carillon"]} fois={o["ecran.repetitions"]} vitesse={Number(o["ecran.vitesse"])}
            appels={appels.filter((a) => a.statut === "appele").map(({ numero, guichet, annonce }) => ({ numero, guichet, annonce }))} />
        )}
      </footer>
    </Habillage>
  );
}
