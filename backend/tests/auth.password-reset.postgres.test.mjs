import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

const EXPECTED_DATABASE = "bookhub_password_reset_test";
const databaseUrl = process.env.DATABASE_URL;

if (process.env.NODE_ENV !== "test") {
  throw new Error("NODE_ENV_MUST_BE_TEST");
}

if (!databaseUrl) {
  throw new Error("DATABASE_URL_MISSING");
}

const parsedUrl = new URL(databaseUrl);

if (
  parsedUrl.hostname !== "localhost" &&
  parsedUrl.hostname !== "127.0.0.1"
) {
  throw new Error("REMOTE_DATABASE_FORBIDDEN");
}

if (parsedUrl.pathname !== `/${EXPECTED_DATABASE}`) {
  throw new Error("WRONG_TEST_DATABASE");
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: false,
  max: 5,
});

test("Un token di recupero password viene utilizzato una sola volta", async () => {
  const token = `TEST_RESET_${Date.now()}`;
  const email = `test-reset-${Date.now()}@example.invalid`;

  let userId;

  try {
    const dbCheck = await pool.query(
      "SELECT current_database() AS db"
    );

    assert.equal(dbCheck.rows[0].db, EXPECTED_DATABASE);

    const inserted = await pool.query(
      `
      INSERT INTO users (
        email,
        password,
        reset_token,
        reset_token_expires
      )
      VALUES ($1, $2, $3, NOW() + INTERVAL '1 hour')
      RETURNING id
      `,
      [email, "INITIAL_TEST_HASH", token]
    );

    userId = inserted.rows[0].id;

    const updateQuery = `
      UPDATE users
      SET
        password = $1,
        reset_token = NULL,
        reset_token_expires = NULL
      WHERE reset_token = $2
        AND reset_token_expires > NOW()
      RETURNING id
    `;

    const results = await Promise.all([
      pool.query(updateQuery, ["HASH_ONE", token]),
      pool.query(updateQuery, ["HASH_TWO", token]),
    ]);

    const successfulUpdates = results.filter(
      (result) => result.rowCount === 1
    ).length;

    assert.equal(successfulUpdates, 1);

    const finalResult = await pool.query(
      `
      SELECT password, reset_token, reset_token_expires
      FROM users
      WHERE id = $1
      `,
      [userId]
    );

    assert.equal(finalResult.rows.length, 1);

    assert.ok(
      ["HASH_ONE", "HASH_TWO"].includes(
        finalResult.rows[0].password
      )
    );

    assert.equal(finalResult.rows[0].reset_token, null);
    assert.equal(finalResult.rows[0].reset_token_expires, null);
  } finally {
    if (userId) {
      await pool.query(
        "DELETE FROM users WHERE id = $1",
        [userId]
      );
    }

    await pool.end();
  }
});