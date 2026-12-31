import type { Metadata } from "next";
import Link from "next/link";
import type { IconType } from "react-icons";
import { FaGithub, FaLinkedin, FaWhatsapp } from "react-icons/fa6";
import { LuCheck, LuMail, LuPhone } from "react-icons/lu";
import { Logo } from "@/composants/base.tsx";
import { enDemo } from "@/lib/demo.ts";
import { listerSites } from "@/lib/file.ts";
import { lirePlateforme } from "@/lib/plateforme.ts";

export async function generateMetadata(): Promise<Metadata> {
  const p = await lirePlateforme(), title = `${p.nom} : ${p.titre}`;
  return { title: { absolute: title }, description: p.accroche, openGraph: { title, description: p.accroche, siteName: p.nom, locale: "fr_CI", type: "website" } };
}

const CADRE = "mx-auto max-w-6xl px-5";
/** Un « ? » ou un « : » ne commence jamais une ligne. */
const lier = (t: string) => t.replace(/ ([?!:;»])/g, "\u00a0$1");
const chiffres = (t: string) => t.replace(/\D/g, "");

/** Page de présentation. Elle ne nomme jamais les clients : seuls les établissements fictifs peuvent y figurer. */
export default async function Accueil() {
  const p = await lirePlateforme();
  const demo = enDemo() ? [...Map.groupBy((await listerSites()).filter((s) => s.demo), (s) => s.org_slug).values()].map((x) => x[0]!) : [];
  const publics = ([["Pour les usagers", p.usagers], ["Pour les agents", p.agents], ["Pour l’administration", p.direction]] as const).filter(([, l]) => l.length);
  const tel = p["contact.telephone"], wa = p["contact.whatsapp"], mail = p["contact.courriel"];
  const liens = ([
    [tel, `tel:+${chiffres(tel)}`, "Téléphone", tel, LuPhone],
    [wa, `https://wa.me/${chiffres(wa)}`, "WhatsApp", wa, FaWhatsapp],
    [mail, `mailto:${mail}`, "E-mail", mail, LuMail],
    [p["contact.linkedin"], p["contact.linkedin"], "LinkedIn", "Voir mon profil", FaLinkedin],
    [p["contact.github"], p["contact.github"], "GitHub", p["contact.github"].replace(/^https:\/\/(www\.)?github\.com\/|\/$/g, ""), FaGithub],
  ] as [string, string, string, string, IconType][]).filter(([v]) => v);

  return (
    <>
      <header className="bg-marque text-white">
        <div className={`${CADRE} flex items-center justify-between gap-4 py-4`}>
          <Logo clair />
          <nav aria-label="Navigation" className="flex items-center gap-6 font-bold *:inline-flex *:min-h-11 *:items-center *:underline-offset-4 *:hover:underline">
            {demo.length > 0 && <a href="#demonstration" className="max-sm:hidden!">Démonstration</a>}
            {liens.length > 0 && <a href="#contact" className="max-sm:hidden!">Contact</a>}
            <Link href="/connexion">Se connecter</Link>
          </nav>
        </div>
      </header>
      <main>
        <section className="overflow-hidden bg-marque text-white">
          <div className={`${CADRE} grid items-center gap-12 pt-8 pb-14 lg:grid-cols-[1fr_1.05fr] lg:pt-12 lg:pb-20`}>
            <div>
              <h1 className="text-5xl sm:text-6xl">{lier(p.titre)}</h1>
              <p className="mt-6 max-w-xl text-xl sm:text-2xl">{lier(p.accroche)}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {demo.length > 0 && <a href="#demonstration" className="btn min-h-14 border-appel bg-appel px-6 text-xl text-sur-appel">Essayer la démonstration</a>}
                {liens.length > 0 && <a href="#contact" className="btn min-h-14 border-white px-6 text-xl">Me contacter</a>}
              </div>
            </div>
            <Scene />
          </div>
        </section>
        <div className="pagne" />

        {p.etapes.length > 0 && (
          <section className={`${CADRE} py-16 lg:py-20`}>
            <h2 className="text-4xl sm:text-5xl">Comment ça marche</h2>
            <ol className="mt-10 grid gap-x-10 gap-y-9 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
              {p.etapes.map((e, i) => {
                const [titre, ...suite] = e.split("|");
                return (
                  <li key={e} className="border-t-4 border-marque pt-5">
                    <span aria-hidden className="numero text-6xl text-marque-texte">{i + 1}</span>
                    <h3 className="mt-4 text-2xl">{titre!.trim()}</h3>
                    <p className="mt-2 text-xl">{suite.join("|").trim()}</p>
                  </li>
                );
              })}
            </ol>
            {p.comment && <p className="mt-10 max-w-3xl text-xl"><strong>Déjà sur place ?</strong> {p.comment}</p>}
          </section>
        )}

        {publics.length > 0 && (
          <section className="border-y border-trait bg-white">
            <div className={`${CADRE} py-16 lg:py-20`}>
              <h2 className="max-w-3xl text-4xl sm:text-5xl">Tout le monde y gagne du temps</h2>
              <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
                {publics.map(([titre, l]) => (
                  <div key={titre}>
                    <h3 className="text-2xl">{titre}</h3>
                    <ul className="mt-3 divide-y divide-trait">
                      {l.map((x) => <li key={x} className="flex gap-3 py-3"><LuCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-marque-texte" />{x}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {demo.length > 0 && (
          <section id="demonstration" className={`${CADRE} grid scroll-mt-4 gap-x-14 gap-y-8 py-16 lg:grid-cols-[1fr_1.6fr] lg:py-20`}>
            <div>
              <h2 className="text-4xl sm:text-5xl">Essayez par vous-même</h2>
              <p className="mt-4 text-xl">Ces établissements sont fictifs, mais l’application est la vraie. Prenez un ticket, puis regardez l’écran TV l’appeler.</p>
              <div className="mt-6 flex flex-wrap gap-x-6 font-bold *:inline-flex *:min-h-11 *:items-center *:underline *:underline-offset-4">
                <Link href="/connexion">Entrer comme agent ou administrateur</Link>
                <Link href="/borne">Essayer la borne d’accueil</Link>
              </div>
            </div>
            <ul className="carte divide-y divide-trait self-start">
              {demo.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:flex-nowrap">
                  <span className="min-w-0"><strong className="block text-xl">{s.type_nom}</strong><span className="text-gris">{s.org_nom}</span></span>
                  <span className="flex flex-wrap gap-3 sm:shrink-0">
                    <Link className="btn" href={`/lieu/${s.org_slug}`}>Prendre un ticket</Link>
                    <Link className="btn btn-clair" href={`/ecran/${s.org_slug}/${s.slug}`}>Écran TV</Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {liens.length > 0 && (
          <section id="contact">
            <div className="pagne" />
            <div className="bg-marque text-white">
              <div className={`${CADRE} grid gap-x-14 gap-y-10 py-16 lg:grid-cols-2 lg:py-20`}>
                <div>
                  <h2 className="text-4xl sm:text-5xl">{lier(p["contact.titre"])}</h2>
                  {p["contact.texte"] && <p className="mt-5 max-w-xl text-xl">{lier(p["contact.texte"])}</p>}
                  {p["contact.nom"] && <p className="mt-8 text-xl">Conçu et développé par<strong className="block font-titre text-2xl">{p["contact.nom"]}</strong></p>}
                </div>
                <ul className="divide-y divide-trait self-start overflow-hidden rounded-xl bg-white text-encre">
                  {liens.map(([, href, nom, texte, I]) => (
                    <li key={nom}>
                      <a href={href} {...(href.startsWith("https") && { target: "_blank", rel: "noopener noreferrer" })} className="flex min-h-20 items-center gap-5 px-6 py-4 -outline-offset-4 hover:bg-fond">
                        <I aria-hidden className="size-8 shrink-0 text-marque-texte" />
                        <span className="min-w-0"><span className="block text-base text-gris">{nom}</span><strong className="block text-xl wrap-anywhere sm:text-2xl">{texte}</strong></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </main>
      <footer className={`${CADRE} flex flex-wrap items-center justify-between gap-4 py-8`}>
        <Logo />
        <p className="text-gris">Fait en Côte d’Ivoire</p>
      </footer>
    </>
  );
}

/** Le moment clé : l'écran de la salle et le téléphone affichent le même numéro. */
function Scene() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-xl pb-16 select-none sm:pb-20">
      <div className="rounded-2xl bg-encre p-2.5 shadow-[0_18px_0_-6px_rgb(0_0_0/0.22)] sm:p-3.5">
        <div className="overflow-hidden rounded-lg bg-white text-encre">
          <p className="px-5 py-3 font-titre text-lg font-bold sm:text-xl">Salle d’attente</p>
          <div className="bg-appel px-5 py-6 text-sur-appel sm:py-9">
            <p className="numero text-7xl sm:text-9xl">A012</p>
            <p className="mt-3 font-titre text-2xl font-bold sm:text-4xl">Guichet 3</p>
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-4 pr-36 text-base sm:pr-52">
            {[["B007", "Guichet 1"], ["A011", "Guichet 2"]].map(([n, g]) => <p key={n}><span className="numero block text-2xl sm:text-3xl">{n}</span><span className="text-gris">{g}</span></p>)}
          </div>
        </div>
      </div>
      <div className="absolute right-3 bottom-0 w-36 rotate-3 rounded-[1.6rem] bg-encre p-2 shadow-[0_14px_0_-4px_rgb(0_0_0/0.25)] sm:right-6 sm:w-48 sm:rounded-[2rem] sm:p-2.5">
        <div className="overflow-hidden rounded-[1.2rem] bg-marque px-3 pt-7 pb-6 sm:rounded-[1.5rem] sm:px-4 sm:pt-9 sm:pb-8">
          <div className="ticket-papier px-2 py-6 text-center text-encre sm:py-8">
            <p className="text-sm sm:text-base">Votre numéro</p>
            <p className="numero mt-1.5 text-4xl text-marque-texte sm:text-5xl">A012</p>
            <p className="mt-3 text-base leading-tight font-bold sm:text-lg">C’est votre tour</p>
          </div>
        </div>
      </div>
    </div>
  );
}
