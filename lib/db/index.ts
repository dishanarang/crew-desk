import "server-only";

import { parseEnv } from "@neon/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import config from "@/neon";
import * as schema from "./schema";

// App traffic goes through Neon's pooled (-pooler) connection string.
const { postgres } = parseEnv(config, ["DATABASE_URL"]);

// Reuse one pool across hot reloads in development instead of leaking a new
// pool on every module re-evaluation.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForDb.pgPool ?? new Pool({ connectionString: postgres.databaseUrl, max: 10 });

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;

export const db = drizzle({ client: pool, schema });
export type Db = typeof db;
