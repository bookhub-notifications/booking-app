import pg from "pg";
import { DATABASE_URL } from "./env.js";

const { Pool } = pg;

const databaseUrl = new URL(DATABASE_URL);

// Gestiamo TLS esplicitamente nel driver PostgreSQL
databaseUrl.searchParams.delete("sslmode");

const isLocalDatabase =
  ["localhost", "127.0.0.1", "::1"].includes(
    databaseUrl.hostname
  );

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  ssl: isLocalDatabase
    ? false
    : {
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