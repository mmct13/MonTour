import { lirePlateforme } from "./plateforme.ts";

/** Manifeste propre à une page : ajoutée à l'écran d'accueil d'un iPhone, l'icône rouvre cette page. */
export async function manifeste(espace: "ticket" | "rendez-vous", jeton: string) {
  if (!/^[0-9a-f-]{36}$/i.test(jeton)) return new Response(null, { status: 404 });
  const { nom } = await lirePlateforme();
  return Response.json({
    name: nom, short_name: nom.slice(0, 12), start_url: `/${espace}/${jeton}`, scope: "/", display: "standalone",
    background_color: "#ffffff", theme_color: "#00664a",
    icons: [192, 512].map((n) => ({ src: `/icone-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  }, { headers: { "Content-Type": "application/manifest+json" } });
}
