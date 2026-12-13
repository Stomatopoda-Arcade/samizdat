import type { SQLiteDatabase } from 'expo-sqlite';

/** The subset of expo-sqlite's database API the app uses. Kept small so tests can supply a Node SQLite adapter. */
export type Db = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getFirstAsync' | 'getAllAsync' | 'withTransactionAsync'
>;

export interface Migration {
  /** Schema version after this migration runs. Versions start at 1 and increase by 1. */
  version: number;
  up(db: Db): Promise<void>;
}
