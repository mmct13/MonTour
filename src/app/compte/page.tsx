import type { Metadata } from "next";
import { changerMotDePasse } from "@/app/actions-equipe.ts";
import { BarreEquipe } from "@/composants/barre-equipe.tsx";
import { Envoyer, Formulaire } from "@/composants/formulaire.tsx";
import { accueilDe, exiger } from "@/lib/session.ts";
import { optionsOrganisation } from "@/lib/sites.ts";

export const metadata: Metadata = { title: "Mon compte" };

export default async function Compte() {
  const u = await exiger("super", "admin", "responsable", "agent");
  const minimum = (await optionsOrganisation(u.organisation_id))["securite.motdepasse"];
  return (
    <>
      <BarreEquipe nom={u.nom} accueil={accueilDe(u)} />
      <main className="mx-auto max-w-md px-5 py-10">
        <h1 className="text-4xl">Mon compte</h1>
        <p className="mt-2 text-gris">Identifiant : {u.identifiant}</p>
        <Formulaire vider action={changerMotDePasse} className="mt-8 space-y-5">
          <h2 className="text-2xl">Changer de mot de passe</h2>
          <label className="block font-bold">Mot de passe actuel<input name="actuel" type="password" autoComplete="current-password" required className="champ mt-1.5 font-normal" /></label>
          <label className="block font-bold">Nouveau mot de passe ({minimum} caractères minimum)<input name="nouveau" type="password" autoComplete="new-password" minLength={minimum} required className="champ mt-1.5 font-normal" /></label>
          <label className="block font-bold">Confirmer le nouveau mot de passe<input name="confirmation" type="password" autoComplete="new-password" required className="champ mt-1.5 font-normal" /></label>
          <Envoyer>Changer et me reconnecter</Envoyer>
        </Formulaire>
      </main>
    </>
  );
}
