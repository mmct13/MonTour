"use client";

import { Fragment, startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type Retour = { erreur?: string; ok?: string } | null;
export type Action = (avant: Retour, donnees: FormData) => Promise<Retour>;

/**
 * Un refus ne fait jamais perdre ce qui a été tapé. `vider` : remettre le formulaire à neuf après un succès.
 * On envoie nous-mêmes, car React efface les champs après chaque envoi, même refusé.
 */
export function Formulaire({ action, children, className, vider = false }: { action: Action; children: ReactNode; className?: string; vider?: boolean }) {
  const [{ retour, tour }, agir] = useActionState(async (avant: { retour: Retour; tour: number }, f: FormData) => {
    const r = await action(avant.retour, f);
    return { retour: r, tour: avant.tour + (vider && r?.ok ? 1 : 0) };
  }, { retour: null, tour: 0 });
  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => agir(f));
  };
  return (
    <form action={agir} onSubmit={envoyer} className={className}>
      <Fragment key={tour}>{children}</Fragment>
      <div aria-live="polite" className="empty:hidden">
        {retour?.erreur && <p className="mt-3 rounded-lg border-l-4 border-alerte bg-red-50 px-4 py-3 font-bold text-alerte">{retour.erreur}</p>}
        {retour?.ok && <p className="mt-3 rounded-lg border-l-4 border-marque bg-fond px-4 py-3 font-bold whitespace-pre-line">{retour.ok}</p>}
      </div>
    </form>
  );
}

export function Envoyer({ children, className = "btn", confirmer, actif, titre, ...reste }: {
  children: ReactNode; className?: string; confirmer?: string; actif?: boolean; titre?: string; name?: string; value?: string; disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      {...reste}
      type="submit"
      aria-pressed={actif}
      aria-label={titre}
      title={titre}
      className={className}
      disabled={pending || reste.disabled}
      onClick={(e) => { if (confirmer && !confirm(confirmer)) e.preventDefault(); }}
    >
      {children}
    </button>
  );
}
