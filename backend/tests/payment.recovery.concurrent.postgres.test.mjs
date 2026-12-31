import { test, mock, after } from "node:test";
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

let paypalStatusCalls = 0;

mock.module(
  new URL(
    "../src/services/paypal-order.service.js",
    import.meta.url
  ).href,
  {
    exports: {
      getPayPalOrderStatus: async (orderId) => {
        paypalStatusCalls++;

        return {
          orderId,
          status: "COMPLETED",
          captures: [
            {
              id: "CAPTURE-CONCURRENCY-TEST-001",
              status: "COMPLETED",
              amount: {
                value: "100.00",
                currency_code: "EUR",
              },
            },
          ],
        };
      },
    },
  }
);

// Pool PostgreSQL dedicato esclusivamente ai test locali
const testPool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: false,
  max: 3,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 1000,
  query_timeout: 10000,
  statement_timeout: 10000,
  lock_timeout: 5000,
});


// Sostituisce il pool del backend con quello locale
mock.module(
  new URL(
    "../src/config/db.js",
    import.meta.url
  ).href,
  {
    exports: {
      pool: testPool,
    },
  }
);

// Conta le prenotazioni create durante il test
let reservationCalls = 0;

mock.module(
  new URL(
    "../src/services/reservation.service.js",
    import.meta.url
  ).href,
  {
    exports: {
      createReservationInTransaction: async (db, data) => {
        reservationCalls++;

        const result = await db.query(
          `
          INSERT INTO public.reservations (
            customer_id,
            listing_id,
            slot_id,
            status,
            payment_order_id
          )
          VALUES ($1, $2, $3, 'confirmed', $4)
          RETURNING id
          `,
          [
            data.customer_id,
            data.listing_id,
            data.slot_id,
            data.payment_order_id,
          ]
        );

        return {
          id: result.rows[0].id,
        };
      },
    },
  }
);
// Importiamo il servizio reale dopo aver configurato i mock
const { recoverPayment } = await import(
  "../src/services/payment-recovery.service.js"
);

test("Verifica isolamento database per recupero concorrente", async () => {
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

async function cleanupTestPayment() {
  const client = await testPool.connect();

  try {
    const check = await client.query(
      "SELECT current_database() AS db"
    );

    assert.equal(
      check.rows[0].db,
      EXPECTED_DATABASE
    );

    await client.query("BEGIN");

    try {
      const paymentCheck = await client.query(
  `
  SELECT id
  FROM public.payment_orders
  WHERE id = 1
    AND paypal_order_id = 'ORDER-CONCURRENCY-TEST-001'
  FOR UPDATE
  `
);

assert.equal(
  paymentCheck.rows.length,
  1,
  "Pagamento fittizio non trovato"
);
      // Ripristina esclusivamente il pagamento fittizio
      await client.query(
        `
        UPDATE public.payment_orders
        SET
          status = 'PROCESSING',
          reservation_id = NULL,
          paypal_capture_id = NULL,
          updated_at = NOW()
        WHERE id = 1
          AND paypal_order_id = 'ORDER-CONCURRENCY-TEST-001'
        `
      );

      // Elimina soltanto la prenotazione di prova
      await client.query(
        `
        DELETE FROM public.reservations
        WHERE payment_order_id = 1
        `
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    client.release();
  }
}
test("Recupero concorrente PayPal con PostgreSQL reale", async () => {
  paypalStatusCalls = 0;
  reservationCalls = 0;

  const payment = {
    id: 1,
    paypal_order_id: "ORDER-CONCURRENCY-TEST-001",
    amount: 100,
    currency: "EUR",
    status: "PROCESSING",
    reservation_id: null,
  };

  try {
    // Verifica il database locale
    const dbCheck = await testPool.query(
      "SELECT current_database() AS db"
    );

    assert.equal(
      dbCheck.rows[0].db,
      EXPECTED_DATABASE
    );

    // Verifica lo stato iniziale
    const initial = await testPool.query(
      `
      SELECT status, reservation_id
      FROM public.payment_orders
      WHERE id = 1
        AND paypal_order_id = 'ORDER-CONCURRENCY-TEST-001'
      `
    );

    assert.equal(initial.rows.length, 1);
    assert.equal(initial.rows[0].status, "PROCESSING");
    assert.equal(initial.rows[0].reservation_id, null);

    // Due recuperi simultanei
    const outcomes = await Promise.allSettled([
      recoverPayment(payment),
      recoverPayment(payment),
    ]);

    const failures = outcomes.filter(
      (result) => result.status === "rejected"
    );

    assert.equal(
      failures.length,
      0,
      "Entrambi i recuperi devono terminare senza errori"
    );

    const results = outcomes.map(
      (result) => result.value
    );

    assert.equal(results[0].finalized, true);
    assert.equal(results[1].finalized, true);

    assert.equal(
      results[0].reservationId,
      results[1].reservationId
    );

    assert.equal(
      reservationCalls,
      1,
      "Deve essere creata una sola prenotazione"
    );

    assert.equal(
      paypalStatusCalls,
      2,
      "Ogni recupero deve verificare lo stato PayPal"
    );

    const count = await testPool.query(
      `
      SELECT COUNT(*)::integer AS total
      FROM public.reservations
      WHERE payment_order_id = 1
      `
    );

    assert.equal(count.rows[0].total, 1);

    const finalPayment = await testPool.query(
      `
      SELECT status, reservation_id
      FROM public.payment_orders
      WHERE id = 1
      `
    );

    assert.equal(finalPayment.rows[0].status, "COMPLETED");
    assert.equal(
      finalPayment.rows[0].reservation_id,
      results[0].reservationId
    );

  } finally {
    await cleanupTestPayment();
  }
});
after(async () => {
  await testPool.end();
});