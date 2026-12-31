import { EventEmitter } from "node:events";
import { sql } from "./db.ts";

const g = globalThis as unknown as { __flux?: EventEmitter };

/** Une seule écoute PostgreSQL par serveur, redistribuée à tous les écrans connectés. */
export function flux() {
  if (!g.__flux) {
    const e = (g.__flux = new EventEmitter().setMaxListeners(0));
    sql.listen("mouvement", (site) => e.emit(site)).catch((err) => {
      console.error("[flux]", err);
      g.__flux = undefined;
    });
  }
  return g.__flux;
}
