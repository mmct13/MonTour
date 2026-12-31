import { flux } from "@/lib/flux.ts";

export async function GET(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const { site } = await params;
  if (!/^\d{1,9}$/.test(site)) return new Response(null, { status: 404 });
  const bus = flux();
  const encoder = new TextEncoder();
  let nettoyer = () => {};
  const corps = new ReadableStream({
    start(c) {
      const ecrire = (s: string) => { try { c.enqueue(encoder.encode(s)); } catch { nettoyer(); } };
      const bouger = () => ecrire("data: maj\n\n");
      const pouls = setInterval(() => ecrire(": ok\n\n"), 25_000);
      nettoyer = () => { clearInterval(pouls); bus.off(site, bouger); };
      bus.on(site, bouger);
      req.signal.addEventListener("abort", () => { nettoyer(); try { c.close(); } catch {} });
      ecrire("retry: 3000\n\n");
    },
    cancel: () => nettoyer(),
  });
  return new Response(corps, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
