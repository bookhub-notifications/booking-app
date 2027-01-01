import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

const TEST_DATABASE =
  "bookhub_admin_password_reset_test";

test("Admin password reset HTTP", async (t) => {
  assert.equal(
    process.env.NODE_ENV,
    "test",
    "NODE_ENV deve essere test"
  );

  assert.ok(
    process.env.DATABASE_URL,
    "DATABASE_URL non impostata"
  );

  const dbUrl = new URL(process.env.DATABASE_URL);

  assert.ok(
    ["localhost", "127.0.0.1"].includes(dbUrl.hostname),
    "Database remoto non consentito"
  );

  assert.equal(
    dbUrl.pathname.slice(1),
    TEST_DATABASE,
    "Database di test non corretto"
  );

  const { default: app } = await import("../server.js");
  const { pool } = await import("../src/config/db.js");

  try {
    const db = await pool.query(
      "SELECT current_database() AS name"
    );

    assert.equal(db.rows[0].name, TEST_DATABASE);

    await t.test("Token non valido", async () => {
      const response = await request(app)
        .post("/api/admin/auth/reset-password")
        .send({
          token: "invalid-token",
          newPassword: "TestPassword2026!",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    await t.test("Email inesistente", async () => {
      const response = await request(app)
        .post("/api/admin/auth/forgot-password")
        .send({
          email: "not-existing-admin@example.com",
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
    });

    await t.test("Rate limiting", async () => {
      const responses = [];

      for (let i = 0; i < 6; i++) {
        const response = await request(app)
          .post("/api/admin/auth/reset-password")
          .send({
            token: "invalid-token",
            newPassword: "TestPassword2026!",
          });

        responses.push(response.status);
      }

      assert.ok(
        responses.includes(429),
        "Rate limiting non attivo"
      );
    });
  } finally {
    await pool.end();
  }
});