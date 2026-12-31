import { sql } from "@/lib/db.ts";

export async function GET() {
  try {
    await sql`select 1`;
    return Response.json({ etat: "ok" });
  } catch {
    return Response.json({ etat: "base injoignable" }, { status: 503 });
  }
}
