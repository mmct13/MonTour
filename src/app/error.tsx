"use client";

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="text-4xl">Le service ne répond pas</h1>
      <p className="mt-4 text-xl">Si vous avez un ticket, il est conservé. Réessayez dans un instant.</p>
      <button onClick={reset} className="btn mt-8">Réessayer</button>
    </main>
  );
}
