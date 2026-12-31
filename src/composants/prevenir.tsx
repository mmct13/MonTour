"use client";

import { useEffect, useState } from "react";
import { abonnerTicket } from "@/app/actions-usager.ts";

type Etat = "inconnu" | "possible" | "iphone" | "impossible" | "refuse" | "attente" | "actif" | "erreur";

const octets = (cle: string) =>
  Uint8Array.from(atob(cle.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(cle.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

/** Propose d'être prévenu même quand le téléphone est verrouillé. */
export function Prevenir({ jeton, cle }: { jeton: string; cle: string }) {
  const [etat, setEtat] = useState<Etat>("inconnu");

  const activer = async () => {
    setEtat("attente");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setEtat("refuse");
      const sw = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const abo = (await sw.pushManager.getSubscription())
        ?? (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) }));
      const { endpoint, keys } = abo.toJSON();
      setEtat((await abonnerTicket(jeton, { endpoint, p256dh: keys?.p256dh, auth: keys?.auth })) ? "actif" : "erreur");
    } catch {
      setEtat("erreur");
    }
  };

  useEffect(() => {
    const id = setTimeout(async () => {
      const possible = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!possible) return setEtat(/iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "impossible");
      if (Notification.permission === "denied") return setEtat("refuse");
      // Déjà autorisé pour un ticket précédent : on relie ce nouveau ticket sans redemander.
      if (Notification.permission === "granted") return activer();
      setEtat("possible");
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois par ticket
  }, [jeton]);

  if (etat === "inconnu" || etat === "impossible") return null;
  if (etat === "actif") return <p role="status" className="carte px-5 py-4 font-bold">✓ Vous serez prévenu, même téléphone verrouillé.</p>;
  if (etat === "refuse") return <p className="carte px-5 py-4">Les notifications sont bloquées sur ce téléphone. Gardez cette page ouverte pour être appelé.</p>;
  if (etat === "iphone") return (
    <div className="carte px-5 py-4">
      <p className="font-bold">Être prévenu téléphone verrouillé</p>
      <p>Sur iPhone : touchez Partager, puis « Sur l’écran d’accueil », et ouvrez Mon Tour depuis la nouvelle icône.</p>
    </div>
  );
  return (
    <div>
      <button className="btn btn-grand" onClick={activer} disabled={etat === "attente"}>Me prévenir quand c’est mon tour</button>
      <p role="status" className="mt-2 text-center text-gris">
        {etat === "erreur" ? "L’activation n’a pas marché. Réessayez, ou gardez cette page ouverte." : "Même si votre téléphone est verrouillé."}
      </p>
    </div>
  );
}
