"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Rafraîchit la page dès que la file bouge, et prévient honnêtement quand la connexion est perdue. */
export function Direct({ site, secours = 30 }: { site: number; secours?: number }) {
  const router = useRouter();
  const [perduA, setPerduA] = useState<string | null>(null);

  useEffect(() => {
    let attente: ReturnType<typeof setTimeout> | undefined;
    const rafraichir = () => {
      clearTimeout(attente);
      attente = setTimeout(() => router.refresh(), 150);
    };
    const flux = new EventSource(`/api/flux/${site}`);
    flux.onmessage = rafraichir;
    flux.onopen = () => { setPerduA(null); rafraichir(); };
    flux.onerror = () =>
      setPerduA((p) => p ?? new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    const minuteur = setInterval(rafraichir, secours * 1000);
    return () => { flux.close(); clearInterval(minuteur); clearTimeout(attente); };
  }, [site, secours, router]);

  if (!perduA) return null;
  return (
    <p role="status" className="fixed inset-x-0 bottom-0 z-50 bg-encre px-5 py-3 text-center font-bold text-white">
      Connexion perdue. Informations de {perduA}, reprise automatique.
    </p>
  );
}
