import { manifeste } from "@/lib/manifeste.ts";

export const GET = async (_: Request, { params }: { params: Promise<{ jeton: string }> }) => manifeste("rendez-vous", (await params).jeton);
