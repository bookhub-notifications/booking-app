import pg from "pg";
import { DATABASE_URL } from "./env.js";

const { Pool } = pg;

const databaseUrl = new URL(DATABASE_URL);

// Gestiamo TLS esplicitamente nel driver PostgreSQL
databaseUrl.searchParams.delete("sslmode");

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  ssl: {
    rejectUnauthorized: true,
  },
});

/*
=================================================
POOL ERROR HANDLER
=================================================
*/

pool.on("error", (err) => {
  console.error(
    "Unexpected database error:",
    err
  );
});

/*
=================================================
GRACEFUL SHUTDOWN
=================================================
*/

process.on("SIGINT", async () => {
  try {
    await pool.end();
    console.log("Database pool closed");
    process.exit(0);
  } catch (err) {
    console.error(
      "Error closing database pool:",
      err
    );
    process.exit(1);
  }
});

process.on("SIGTERM", async () => {
  try {
    await pool.end();
    console.log("Database pool closed");
    process.exit(0);
  } catch (err) {
    console.error(
      "Error closing database pool:",
      err
    );
    process.exit(1);
  }
});