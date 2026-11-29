import service from './service.mts';

const { db: binding } = service.load();
// Serializable transactions keep stock/cart/order mutations consistent.
export const db = binding.clientWith({ transactionOptions: { isolationLevel: 'Serializable' } });
export const orm = db.orm.public;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type SqlQueryErrorLike = { kind?: unknown; sqlState?: unknown };
const sqlStateOf = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && (error as SqlQueryErrorLike).kind === 'sql_query'
    ? (error as SqlQueryErrorLike).sqlState as string | undefined
    : undefined;

// Retrying serialization failures keeps stock/cart/order mutations consistent.
export async function transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await db.transaction(work); }
    catch (error) {
      const sqlState = sqlStateOf(error);
      if ((sqlState === '40001' || sqlState === '23505') && attempt < 3) continue;
      throw error;
    }
  }
}
