"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Relit la page régulièrement, sauf quand l'onglet est caché. */
export function Periodique({ secondes }: { secondes: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) router.refresh(); }, secondes * 1000);
    return () => clearInterval(id);
  }, [router, secondes]);
  return null;
}
