import Link from "next/link";

export default function Introuvable() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="text-4xl">Cette page n’existe pas</h1>
      <p className="mt-4 text-xl">Le lieu a peut-être changé d’adresse, ou votre ticket a expiré.</p>
      <Link href="/" className="btn mt-8">Retour à l’accueil</Link>
    </main>
  );
}
