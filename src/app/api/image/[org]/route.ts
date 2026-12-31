import { sql } from "@/lib/db.ts";
import { orgImposee } from "@/lib/hote.ts";

/** Image d'accueil d'une organisation. L'adresse change avec l'image : elle peut rester en mémoire. */
export async function GET(_: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const [o] = ((await orgImposee()) ?? org) === org ? await sql<{ image: string | null }[]>`select image from organisations where slug = ${org} and actif` : [];
  const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(o?.image ?? "");
  if (!m) return new Response(null, { status: 404 });
  return new Response(Buffer.from(m[2]!, "base64"), { headers: { "Content-Type": m[1]!, "Cache-Control": "public, max-age=31536000, immutable" } });
}
