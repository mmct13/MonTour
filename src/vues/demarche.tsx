import { prendre } from "@/app/actions-usager.ts";
import { EnTeteLieu, Habillage, PiedPublic } from "@/composants/base.tsx";
import { ChoixLangue } from "@/composants/choix-langue.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { reservable } from "@/lib/rendezvous.ts";
import type { Options } from "@/lib/catalogue.ts";
import { disponibilite, type Demarche, type EtatFile, type Site } from "@/lib/file.ts";
import type { Voix } from "@/lib/voix.ts";
import type { Langues } from "./accueil.tsx";
import { Quand } from "./creneaux.tsx";

export function VueDemarche({ s, v, d, etat, services, langues, langue }: Langues & { s: Site; v: Voix; d: Demarche; etat: EtatFile; services: { id: number; nom: string }[] }) {
  const { possible, etat: horaire } = disponibilite(s, d);
  const premier = d.etapes[0]!;
  return (
    <Habillage o={s.o} langue={langue?.code}>
      <EnTeteLieu organisation={v.d(d.nom)} site={`${s.org_nom}, ${s.nom}`} logo={null} retour={`/lieu/${s.org_slug}/${s.slug}`} retourTexte={v.t("demarche.autres")}
        langues={<ChoixLangue langues={langues} active={langue?.id ?? null} />} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        {reservable(s, d) && <Quand v={v} lieu={`/lieu/${s.org_slug}/${s.slug}/${d.id}`} rdv={false} />}
        <p className="font-titre text-3xl font-bold">{v.attente(etat.parService.get(premier) ?? null)}</p>
        <p className="text-gris">{etat.enAttente.get(premier) ?? 0} {v.t("accueil.enattente")}</p>
        {d.prix && <p className="mt-3 text-xl">{v.t("demarche.prix", { prix: v.d(d.prix) })}</p>}

        {d.etapes.length > 1 && (
          <section className="mt-9">
            <h2 className="text-2xl">{v.t("demarche.parcours")}</h2>
            <p className="mt-1 text-gris">{v.t("demarche.memeticket")}</p>
            <ol className="mt-4 space-y-3">
              {d.etapes.map((id, i) => (
                <li key={i} className="flex items-center gap-4 text-xl">
                  <span className="numero grid size-10 shrink-0 place-items-center rounded-full bg-marque text-lg text-sur-marque">{i + 1}</span>
                  {v.d(services.find((x) => x.id === id)?.nom ?? "")}
                </li>
              ))}
            </ol>
          </section>
        )}

        <Pieces v={v} pieces={d.pieces} />

        <Formulaire action={prendre} className="mt-9">
          <input type="hidden" name="demarche" value={d.id} />
          {d.champs.length > 0 && <div className="mb-9"><ChampsDemandes v={v} champs={d.champs} /></div>}
          <ChoixPriorite v={v} o={s.o} />
          <div className="mt-8">
            <Envoyer className="btn btn-grand" disabled={!possible}>{possible ? v.t("demarche.prendre") : v.horaire(horaire)}</Envoyer>
          </div>
        </Formulaire>
      </main>
      <PiedPublic v={v} prive={!d.champs.length} />
    </Habillage>
  );
}

export function Pieces({ v, pieces }: { v: Voix; pieces: string[] }) {
  if (!pieces.length) return null;
  return (
    <section className="mt-9">
      <h2 className="text-2xl">{v.t("demarche.pieces")}</h2>
      <ul className="carte mt-4 divide-y divide-trait">
        {pieces.map((x) => (
          <li key={x}>
            <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:text-gris">
              <input type="checkbox" className="size-6 shrink-0 accent-(--marque)" />{v.d(x)}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ChampsDemandes({ v, champs }: { v: Voix; champs: Demarche["champs"] }) {
  return (
    <fieldset className="space-y-4">
      <legend className="font-titre text-2xl font-bold">{v.t("demarche.champs")}</legend>
      <p className="text-gris">{v.t("demarche.effacees")}</p>
      {champs.map((c, i) => (
        <label key={c.libelle} className="block text-xl font-bold">{v.d(c.libelle)}
          <input name={`info${i}`} required={c.requis} maxLength={100} autoComplete="off" className="champ mt-1.5 min-h-14 font-normal" />
        </label>
      ))}
    </fieldset>
  );
}

export function ChoixPriorite({ v, o }: { v: Voix; o: Options }) {
  if (!o.priorites.length) return null;
  return (
    <fieldset>
      <legend className="font-titre text-2xl font-bold">{v.t("demarche.priorite")}</legend>
      <p className="mt-1 text-gris">{v.t("demarche.justificatif")}</p>
      <div className="carte mt-4 divide-y divide-trait">
        {[{ cle: "", libelle: v.t("demarche.non") }, ...o.priorites].map((x) => (
          <label key={x.cle} className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 text-xl has-checked:font-bold">
            <input type="radio" name="priorite" value={x.cle} defaultChecked={!x.cle} className="size-6 shrink-0 accent-(--marque)" />{v.d(x.libelle)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
