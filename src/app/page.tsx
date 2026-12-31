import Link from "next/link";
import { Logo } from "@/composants/base.tsx";
import { enDemo } from "@/lib/demo.ts";
import { listerSites } from "@/lib/file.ts";

/** Page de présentation. Elle ne nomme jamais les clients : seuls les établissements fictifs peuvent y figurer. */
export default async function Accueil() {
  const demo = enDemo() ? [...Map.groupBy((await listerSites()).filter((s) => s.demo), (s) => s.org_slug).values()].map((x) => x[0]!) : [];
  return (
    <>
      <header className="bg-marque text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo clair />
          <Link href="/connexion" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Espace agent</Link>
        </div>
      </header>
      <main>
        <div className="bg-marque text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-14 lg:grid-cols-[1.4fr_1fr] lg:pt-14 lg:pb-20">
            <div>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl">Votre tour arrive. Pas besoin de faire la queue.</h1>
              <p className="mt-6 max-w-xl text-xl sm:text-2xl">
                Prenez votre ticket sur votre téléphone, suivez l’attente, et venez quand votre numéro approche.
              </p>
            </div>
            <div aria-hidden className="ticket-papier mx-auto hidden w-72 px-8 py-10 text-center text-encre lg:block">
              <p className="font-bold">Mon ticket</p>
              <p className="numero mt-3 text-8xl text-marque">A012</p>
              <p className="mt-5 border-t-2 border-dashed border-trait pt-5 text-xl font-bold">2 personnes avant vous</p>
              <p className="text-gris">10 à 15 min</p>
            </div>
          </div>
        </div>
        <div className="pagne" />
        <div className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="text-3xl sm:text-4xl">Pour prendre un ticket</h2>
          <p className="mt-3 text-xl">Scannez le QR code affiché dans votre établissement, ou ouvrez l’adresse qu’il vous a donnée.</p>
          {demo.length > 0 && (
            <section className="mt-14">
              <h2 className="text-2xl">Essayer la démonstration</h2>
              <p className="mt-2 text-gris">Trois établissements fictifs. Chacun a sa propre adresse et ne voit pas les autres.</p>
              <ul className="carte mt-4 divide-y divide-trait">
                {demo.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <span><strong className="block text-xl">{s.type_nom}</strong><span className="text-gris">{s.org_nom}</span></span>
                    <span className="flex flex-wrap gap-3">
                      <Link className="btn" href={`/lieu/${s.org_slug}`}>Prendre un ticket</Link>
                      <Link className="btn btn-clair" href={`/ecran/${s.org_slug}/${s.slug}`}>Écran TV</Link>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link className="btn btn-clair" href="/connexion">Se connecter comme agent ou responsable</Link>
                <Link className="btn btn-clair" href="/borne">Essayer la borne d’accueil</Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
