import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

const EXPECTED_DATABASE =
  "bookhub_payment_concurrency_test";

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

if (
  parsedUrl.pathname !== `/${EXPECTED_DATABASE}`
) {
  throw new Error("WRONG_TEST_DATABASE");
}

test("Verifica database PostgreSQL isolato", async () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
    max: 2,
  });

  try {
    const result = await pool.query(
      "SELECT current_database() AS db"
    );

    assert.equal(
      result.rows[0].db,
      EXPECTED_DATABASE
    );
  } finally {
    await pool.end();
  }
});

test("Due transazioni concorrenti creano una sola prenotazione", async () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
    max: 3,
  });

  const clients = [];

  async function finalize(client) {
    await client.query("BEGIN");

    try {
      await client.query("SET LOCAL lock_timeout = '5s'");
      await client.query("SET LOCAL statement_timeout = '10s'");

      const paymentResult = await client.query(
        `SELECT id, status, reservation_id
         FROM public.payment_orders
         WHERE id = 1
         FOR UPDATE`
      );

      const payment = paymentResult.rows[0];

      assert.ok(payment, "Pagamento fittizio non trovato");

      if (payment.status === "COMPLETED") {
        await client.query("COMMIT");
        return payment.reservation_id;
      }

      assert.equal(payment.status, "PROCESSING");

      const reservationResult = await client.query(
        `INSERT INTO public.reservations
         (customer_id, listing_id, slot_id, status, payment_order_id)
         VALUES (5, 10, 20, 'confirmed', 1)
         RETURNING id`
      );

      const reservationId = reservationResult.rows[0].id;

      await client.query(
        `UPDATE public.payment_orders
         SET status = 'COMPLETED',
             reservation_id = $1
         WHERE id = 1`,
        [reservationId]
      );

      await client.query("COMMIT");

      return reservationId;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    }
  }

  try {
    const check = await pool.query(
      "SELECT current_database() AS db"
    );

    assert.equal(check.rows[0].db, EXPECTED_DATABASE);

    const client1 = await pool.connect();
    clients.push(client1);

    const client2 = await pool.connect();
    clients.push(client2);

    const outcomes = await Promise.allSettled([
  finalize(client1),
  finalize(client2),
]);

const failures = outcomes.filter(
  (outcome) => outcome.status === "rejected"
);

assert.equal(
  failures.length,
  0,
  "Entrambe le finalizzazioni devono terminare senza errori"
);

const results = outcomes.map(
  (outcome) => outcome.value
);

assert.equal(
  results[0],
  results[1],
  "Le due richieste devono ottenere la stessa prenotazione"
);

    const countResult = await pool.query(
      `SELECT COUNT(*)::integer AS total
       FROM public.reservations
       WHERE payment_order_id = 1`
    );

    assert.equal(countResult.rows[0].total, 1);

 } finally {
  for (const client of clients) {
    client.release();
  }

  const cleanupClient = await pool.connect();

  try {
    const check = await cleanupClient.query(
      "SELECT current_database() AS db"
    );

    assert.equal(check.rows[0].db, EXPECTED_DATABASE);

    await cleanupClient.query("BEGIN");

    try {
      await cleanupClient.query(
        `UPDATE public.payment_orders
         SET reservation_id = NULL,
             status = 'PROCESSING'
         WHERE id = 1
           AND paypal_order_id = 'ORDER-CONCURRENCY-TEST-001'`
      );

      await cleanupClient.query(
        `DELETE FROM public.reservations
         WHERE payment_order_id = 1`
      );

      await cleanupClient.query("COMMIT");
    } catch (error) {
      await cleanupClient.query("ROLLBACK");
      throw error;
    }
  } finally {
    cleanupClient.release();
    await pool.end();
  }
}
});