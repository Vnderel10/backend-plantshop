import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "./env";
import * as schema from "./schema";

// Aiven mewajibkan koneksi SSL. Di laptop (Laragon) DB_SSL tidak diisi, jadi tanpa SSL.
const ssl =
  env.DB_SSL === "true"
    ? env.DB_SSL_CA
      ? { ca: env.DB_SSL_CA.replace(/\\n/g, "\n") }
      : { rejectUnauthorized: false }
    : undefined;

const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD || undefined,
  database: env.DB_NAME,
  connectionLimit: env.DB_SSL === "true" ? 5 : 10,
  ssl,
});

export const db = drizzle(pool, { schema, mode: "default" });