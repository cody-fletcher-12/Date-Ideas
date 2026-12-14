import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Both drivers expose the same query API. The app never uses interactive
 * transactions (Neon's HTTP driver doesn't support them), so treating them
 * as one type is safe.
 */
export type DB = NeonHttpDatabase<typeof schema>;

let _db: DB | undefined;

function isNeon(url: string) {
  return /\.neon\.tech|neon\.build/.test(url);
}

function getDb(): DB {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
      );
    }
    _db = isNeon(url)
      ? drizzleNeon({ client: neon(url), schema })
      : // Plain Postgres (local development and tests).
        (drizzlePg({ client: new Pool({ connectionString: url }), schema }) as unknown as DB);
  }
  return _db;
}

/**
 * Lazily-connected Drizzle client. Connecting on first use (not on import)
 * lets `next build` run without a database.
 */
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
