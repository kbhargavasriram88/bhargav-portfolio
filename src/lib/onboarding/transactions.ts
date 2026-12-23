import mongoose, { type ClientSession } from "mongoose";

export interface TransactionOptions {
  /**
   * When true, refuses to run outside a real MongoDB replica-set transaction.
   * Defaults to true in production and false in local standalone dev.
   */
  requireTransaction?: boolean;
}

export interface TransactionExecutionMeta {
  usedTransaction: boolean;
  attempts: number;
}

function isStandaloneReplicaSetError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("Transaction numbers are only allowed on a replica set member or mongos") ||
    msg.includes("sessions are not supported")
  );
}

/**
 * Executes a multi-document onboarding workflow inside a MongoDB ClientSession transaction
 * with snapshot read concern and majority write concern.
 *
 * - Automatically aborts and rolls back on any thrown error.
 * - Retries transient transaction conflicts via Mongoose/driver `withTransaction`.
 * - In production (or when `requireTransaction: true`), fails closed if MongoDB is not a replica set.
 */
export async function runInTransaction<T>(
  work: (session: ClientSession | null) => Promise<T>,
  options: TransactionOptions = {}
): Promise<T> {
  const requireTx =
    options.requireTransaction ?? process.env.NODE_ENV === "production";

  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(
      async () => {
        result = await work(session);
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      }
    );
    return result;
  } catch (err) {
    if (!requireTx && isStandaloneReplicaSetError(err)) {
      console.warn(
        "MongoDB standalone detected (non-production): executing without replica-set transaction."
      );
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
