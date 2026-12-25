import { test, mock } from "node:test";
import assert from "node:assert/strict";

let reservationCalls = 0;
let connectionCount = 0;

const payment = {
  id: 1,
  paypal_order_id: "ORDER-TEST-123",
  customer_id: 5,
  listing_id: 10,
  slot_id: 20,
  status: "PROCESSING",
  reservation_id: null,
  paypal_capture_id: null,
};

let existingReservation = null;

// Simula un blocco esclusivo PostgreSQL.
let lockQueue = Promise.resolve();

function createFakeConnection() {
  let releaseLock = null;

  return {
    async query(sql, params = []) {
      const query = sql.trim();

      if (query === "BEGIN") {
        return { rows: [] };
      }

      if (
        query.includes("FROM payment_orders") &&
        query.includes("FOR UPDATE")
      ) {
        const previousLock = lockQueue;

        let unlock;

        lockQueue = new Promise((resolve) => {
          unlock = resolve;
        });

        await previousLock;

        releaseLock = unlock;

        return {
          rows: [{ ...payment }],
        };
      }

      if (
        query.includes("FROM reservations") &&
        query.includes("payment_order_id")
      ) {
        return {
          rows: existingReservation
            ? [{ ...existingReservation }]
            : [],
        };
      }

      if (query.includes("UPDATE payment_orders")) {
        payment.status = "COMPLETED";
        payment.paypal_capture_id = params[0];
        payment.reservation_id = params[1];

        return {
          rows: [{ id: payment.id }],
          rowCount: 1,
        };
      }

      if (
        query === "COMMIT" ||
        query === "ROLLBACK"
      ) {
        if (releaseLock) {
          releaseLock();
          releaseLock = null;
        }

        return { rows: [] };
      }

      return { rows: [] };
    },

    release() {
      if (releaseLock) {
        releaseLock();
        releaseLock = null;
      }
    },
  };
}

const fakePool = {
  async connect() {
    connectionCount++;
    return createFakeConnection();
  },
};

mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: {
      pool: fakePool,
    },
  }
);

mock.module(
  new URL(
    "../src/services/reservation.service.js",
    import.meta.url
  ).href,
  {
    exports: {
      createReservationInTransaction: async () => {
        reservationCalls++;

        existingReservation = {
          id: 100,
          payment_order_id: payment.id,
          status: "confirmed",
        };

        return { ...existingReservation };
      },
    },
  }
);

const { finalizePayment } = await import(
  "../src/services/payment-finalization.service.js"
);

test(
  "Impedisce due finalizzazioni simultanee dello stesso pagamento",
  async () => {
    const paymentData = {
      id: 1,
      paypal_order_id: "ORDER-TEST-123",
    };

    const results = await Promise.all([
      finalizePayment(
        paymentData,
        "CAPTURE-TEST-123"
      ),
      finalizePayment(
        paymentData,
        "CAPTURE-TEST-123"
      ),
    ]);

    assert.equal(connectionCount, 2);

    assert.equal(
      reservationCalls,
      1,
      "Deve creare una sola prenotazione"
    );

    assert.equal(
      payment.status,
      "COMPLETED"
    );

    assert.equal(
      payment.reservation_id,
      100
    );

    assert.equal(
      results[0].reservationId,
      100
    );

    assert.equal(
      results[1].reservationId,
      100
    );

    assert.equal(
      results.filter(
        (result) => result.alreadyCompleted === false
      ).length,
      1
    );

    assert.equal(
      results.filter(
        (result) => result.alreadyCompleted === true
      ).length,
      1
    );
  }
);