import { NextResponse, type NextRequest } from "next/server";
import { horsDeChezElle, orgDeLHote } from "./lib/domaine/adresse.ts";

/** À l'adresse d'un client, seules ses pages existent. */
export function proxy(req: NextRequest) {
  const org = orgDeLHote(req.headers.get("host"));
  if (!org) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname === "/") return NextResponse.rewrite(new URL(`/lieu/${encodeURIComponent(org)}`, req.url));
  if (horsDeChezElle(pathname, org)) return NextResponse.rewrite(new URL("/introuvable", req.url), { status: 404 });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/|icon.svg|apple-icon.png|icone-|sw.js|call.mp3).*)"] };
