import postgres from "postgres";

const URL_LOCALE = "postgres://montour:montour@127.0.0.1:5433/montour";

// Une seule réserve de connexions, même quand Next recharge les modules en développement.
const g = globalThis as unknown as { __sql?: postgres.Sql };

export const sql: postgres.Sql = (g.__sql ??= postgres(process.env.DATABASE_URL ?? URL_LOCALE, {
  max: 10,
  onnotice: () => {},
}));

export type Requete = postgres.Sql | postgres.TransactionSql;

/** Prévient tous les écrans d'un site que sa file a bougé. */
export async function signaler(q: Requete, siteId: number) {
  await q`select pg_notify('mouvement', ${String(siteId)})`;
}
