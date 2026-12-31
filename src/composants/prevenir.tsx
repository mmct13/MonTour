"use client";

import { useEffect, useState } from "react";

type Etat = "inconnu" | "possible" | "iphone" | "impossible" | "refuse" | "attente" | "actif" | "erreur";

const octets = (cle: string) =>
  Uint8Array.from(atob(cle.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(cle.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

type Textes = Record<"bouton" | "sous" | "actif" | "refus" | "erreur" | "iphone", string>;

/** Propose d'être prévenu même quand le téléphone est verrouillé. */
export function Prevenir({ jeton, cle, abonner, textes: t }: { jeton: string; cle: string; abonner: (jeton: string, a: unknown) => Promise<boolean>; textes: Textes }) {
  const [etat, setEtat] = useState<Etat>("inconnu");

  const activer = async () => {
    setEtat("attente");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setEtat("refuse");
      const sw = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      // Un ancien abonnement, fait avec d'autres clés, ne recevrait plus rien : on le remplace.
      const ancien = await sw.pushManager.getSubscription();
      const garde = ancien && String(new Uint8Array(ancien.options.applicationServerKey ?? new ArrayBuffer(0))) === String(octets(cle));
      if (ancien && !garde) await ancien.unsubscribe();
      const abo = (garde ? ancien : null) ?? (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) }));
      const { endpoint, keys } = abo.toJSON();
      setEtat((await abonner(jeton, { endpoint, p256dh: keys?.p256dh, auth: keys?.auth })) ? "actif" : "erreur");
    } catch {
      setEtat("erreur");
    }
  };

  useEffect(() => {
    const id = setTimeout(async () => {
      const possible = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!possible) return setEtat(/iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "impossible");
      if (Notification.permission === "denied") return setEtat("refuse");
      // Déjà autorisé auparavant : on relie ce nouveau ticket sans redemander.
      if (Notification.permission === "granted") return activer();
      setEtat("possible");
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois par ticket
  }, [jeton]);

  if (etat === "inconnu" || etat === "impossible") return null;
  if (etat === "actif") return <p role="status" className="carte px-5 py-4 font-bold">✓ {t.actif}</p>;
  if (etat === "refuse") return <p className="carte px-5 py-4">{t.refus}</p>;
  if (etat === "iphone") return (
    <div className="carte px-5 py-4">
      <p className="font-bold">{t.bouton}</p>
      <p>{t.iphone}</p>
    </div>
  );
  return (
    <div>
      <button className="btn btn-grand" onClick={activer} disabled={etat === "attente"}>{t.bouton}</button>
      <p role="status" className="mt-2 text-center text-gris">
        {etat === "erreur" ? t.erreur : t.sous}
      </p>
    </div>
  );
}
