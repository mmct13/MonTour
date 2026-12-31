import { commenterVisite, noterVisite } from "@/app/actions-usager.ts";
import type { TicketPublic } from "@/lib/file.ts";
import type { Voix } from "@/lib/voix.ts";
import { Envoyer, Formulaire } from "./formulaire.tsx";

/** `score` : de 0 (mécontent) à 1 (content). La bouche suit. */
export function Visage({ score, className }: { score: number; className?: string }) {
  const c = score * 12 - 6;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="16" cy="16" r="13.5" /><path d={`M10 ${20.7 - c * 0.29}q6 ${c} 12 0`} />
      <circle cx="11.5" cy="12.5" r="1" fill="currentColor" /><circle cx="20.5" cy="12.5" r="1" fill="currentColor" />
    </svg>
  );
}

/** Un seul geste. Fonctionne aussi pour un ticket papier, par son QR code. */
export function Avis({ t, v }: { t: TicketPublic; v: Voix }) {
  const choix = t.site.o["avis.choix"];
  const n = choix.length;
  const donne = t.avis_sur === n ? t.avis : null;
  return (
    <section className="carte mt-5 px-5 py-6 text-center">
      <h2 className="text-2xl">{v.t("avis.question")}</h2>
      <Formulaire action={noterVisite}>
        <input type="hidden" name="jeton" value={t.jeton} />
        <div className={n > 3 ? "mt-4 grid gap-2.5" : "mt-4 grid auto-cols-fr grid-flow-col gap-2.5"}>
          {choix.map((c, i) => (
            <Envoyer key={c} name="note" value={String(n - i)} actif={donne === n - i}
              className={`btn ${n > 3 ? "justify-start text-xl" : "flex-col px-1 py-4 text-base leading-tight"} ${donne === n - i ? "" : "btn-clair"}`}>
              <Visage score={1 - i / (n - 1)} className={n > 3 ? "size-10" : "size-14"} />{v.d(c)}
            </Envoyer>
          ))}
        </div>
      </Formulaire>
      <p role="status" className="mt-4 text-gris">{v.t(t.avis ? "avis.merci" : "avis.note")}</p>
      {!!t.avis && t.site.o["avis.commentaire"] && (
        <Formulaire action={commenterVisite} className="mt-5 text-left">
          <input type="hidden" name="jeton" value={t.jeton} />
          <label className="block font-bold">{v.t("avis.invite")}
            <textarea key={t.commentaire} name="commentaire" rows={3} maxLength={500} defaultValue={t.commentaire ?? ""} className="champ mt-1.5 font-normal" />
          </label>
          <Envoyer className="btn mt-3 w-full">{v.t("avis.envoyer")}</Envoyer>
        </Formulaire>
      )}
    </section>
  );
}
