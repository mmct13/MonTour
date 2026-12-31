"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type Retour = { erreur?: string; ok?: string } | null;
export type Action = (avant: Retour, donnees: FormData) => Promise<Retour>;

export function Formulaire({ action, children, className }: { action: Action; children: ReactNode; className?: string }) {
  const [retour, agir] = useActionState(action, null);
  return (
    <form action={agir} className={className}>
      {children}
      <div aria-live="polite" className="empty:hidden">
        {retour?.erreur && <p className="mt-3 rounded-lg border-l-4 border-alerte bg-red-50 px-4 py-3 font-bold text-alerte">{retour.erreur}</p>}
        {retour?.ok && <p className="mt-3 rounded-lg border-l-4 border-marque bg-fond px-4 py-3 font-bold whitespace-pre-line">{retour.ok}</p>}
      </div>
    </form>
  );
}

export function Envoyer({ children, className = "btn", confirmer, actif, ...reste }: {
  children: ReactNode; className?: string; confirmer?: string; actif?: boolean; name?: string; value?: string; disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      {...reste}
      type="submit"
      aria-pressed={actif}
      className={className}
      disabled={pending || reste.disabled}
      onClick={(e) => { if (confirmer && !confirm(confirmer)) e.preventDefault(); }}
    >
      {children}
    </button>
  );
}
