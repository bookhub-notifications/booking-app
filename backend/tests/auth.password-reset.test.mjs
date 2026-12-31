import { test, mock } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";

// Database simulato: nessuna connessione reale.
let savedToken = "VALID_RESET_TOKEN";
let tokenExpires = Date.now() + 60_000;
let savedPasswordHash = null;
let successfulUpdates = 0;

mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: {
      pool: {
        connect: async () => {
          throw new Error("REAL_DATABASE_ACCESS_BLOCKED");
        },
        query: async (sql, params = []) => {
          if (!sql.includes("UPDATE users")) {
            throw new Error("UNEXPECTED_DATABASE_QUERY");
          }

          if (
            !sql.includes("reset_token = NULL") ||
            !sql.includes("reset_token_expires = NULL") ||
            !sql.includes("reset_token_expires > NOW()")
          ) {
            throw new Error("NON_ATOMIC_RESET_QUERY");
          }

          const [passwordHash, token] = params;

          // Simula l'atomicità di PostgreSQL.
          if (
            token !== savedToken ||
            Date.now() >= tokenExpires
          ) {
            return { rows: [] };
          }

          savedToken = null;
          tokenExpires = 0;
          savedPasswordHash = passwordHash;
          successfulUpdates++;

          return { rows: [{ id: 1 }] };
        },
      },
    },
  }
);

const { resetPassword } = await import(
  "../src/modules/auth/auth.service.js"
);

test("Aggiorna la password con un token valido", async () => {
  const result = await resetPassword(
    "VALID_RESET_TOKEN",
    "PasswordSicura123!"
  );

  assert.equal(result.success, true);
  assert.equal(successfulUpdates, 1);

  assert.equal(
    await bcrypt.compare(
      "PasswordSicura123!",
      savedPasswordHash
    ),
    true
  );
});

test("Impedisce il riutilizzo del token", async () => {
  await assert.rejects(
    resetPassword(
      "VALID_RESET_TOKEN",
      "AltraPassword123!"
    ),
    /INVALID_RESET_TOKEN/
  );

  assert.equal(successfulUpdates, 1);
});

test("Rifiuta un token scaduto", async () => {
  savedToken = "EXPIRED_RESET_TOKEN";
  tokenExpires = Date.now() - 1000;

  await assert.rejects(
    resetPassword(
      "EXPIRED_RESET_TOKEN",
      "PasswordNuova123!"
    ),
    /INVALID_RESET_TOKEN/
  );
});

test("Rifiuta password troppo corte", async () => {
  await assert.rejects(
    resetPassword(
      "TOKEN",
      "123"
    ),
    /INVALID_RESET_REQUEST/
  );
});

test("Impedisce due reset simultanei", async () => {
  savedToken = "CONCURRENT_RESET_TOKEN";
  tokenExpires = Date.now() + 60_000;

  const before = successfulUpdates;

  const results = await Promise.allSettled([
    resetPassword(
      "CONCURRENT_RESET_TOKEN",
      "PasswordUno123!"
    ),
    resetPassword(
      "CONCURRENT_RESET_TOKEN",
      "PasswordDue123!"
    ),
  ]);

  assert.equal(
    results.filter(r => r.status === "fulfilled").length,
    1
  );

  assert.equal(
    results.filter(r => r.status === "rejected").length,
    1
  );

  assert.equal(successfulUpdates, before + 1);
});