"use client";

import { useState } from "react";
import { Envoyer } from "./formulaire.tsx";

type Demo = { comptes: { identifiant: string; role: string; ou: string }[]; motDePasse: string } | null;

export function ChampsConnexion({ demo }: { demo: Demo }) {
  const [id, setId] = useState("");
  const [mdp, setMdp] = useState("");
  return (
    <>
      <label className="block font-bold">Identifiant
        <input name="identifiant" className="champ mt-1.5 font-normal" autoComplete="username" autoCapitalize="none" required value={id} onChange={(e) => setId(e.target.value)} />
      </label>
      <label className="mt-5 block font-bold">Mot de passe
        <input name="motdepasse" type="password" className="champ mt-1.5 font-normal" autoComplete="current-password" required value={mdp} onChange={(e) => setMdp(e.target.value)} />
      </label>
      <div className="mt-7"><Envoyer className="btn btn-grand">Se connecter</Envoyer></div>
      {demo && (
        <section className="mt-9">
          <h2 className="text-xl">Comptes de démonstration</h2>
          <p className="mt-1 text-gris">Choisissez un compte pour remplir le formulaire.</p>
          <ul className="carte mt-3 divide-y divide-trait">
            {demo.comptes.map((c) => (
              <li key={c.identifiant}>
                <button type="button" className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left hover:bg-fond"
                  onClick={() => { setId(c.identifiant); setMdp(demo.motDePasse); }}>
                  <span className="font-bold">{c.role}</span><span className="text-gris">{c.ou}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
