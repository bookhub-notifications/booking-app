import { test, mock } from "node:test";
import assert from "node:assert/strict";

let executedQueries = [];
let reservationCalls = 0;
let connectionReleased = false;
let simulateExistingReservation = true;
let simulateReservationFailure = false;

// Database PostgreSQL simulato
const fakeDb = {
  async query(sql) {
    const query = sql.trim();

    executedQueries.push(query);

    if (
      query.includes("FROM payment_orders") &&
      query.includes("FOR UPDATE")
    ) {
      return {
        rows: [{
          id: 1,
          paypal_order_id: "ORDER-TEST-123",
          customer_id: 5,
          status: "PROCESSING",
          reservation_id: null,
        }],
      };
    }

    if (
  query.includes("FROM reservations") &&
  query.includes("payment_order_id")
) {
  return {
    rows: simulateExistingReservation
      ? [{
          id: 100,
          payment_order_id: 1,
          status: "confirmed",
        }]
      : [],
  };
}
    if (query.includes("UPDATE payment_orders")) {
  return {
    rows: [{ id: 1 }],
    rowCount: 1,
  };
}
    return { rows: [] };
  },

  release() {
    connectionReleased = true;
  },
};

const fakePool = {
  async connect() {
    return fakeDb;
  },
};

// Sostituisce PostgreSQL reale
mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: { pool: fakePool },
  }
);

// Sostituisce il servizio prenotazioni
mock.module(
  new URL(
    "../src/services/reservation.service.js",
    import.meta.url
  ).href,
  {
    exports: {
      createReservationInTransaction: async () => {
  reservationCalls++;

  if (simulateReservationFailure) {
    throw new Error("SIMULATED_RESERVATION_FAILURE");
  }

  return { id: 999 };
},
},
}
);

const { finalizePayment } =
  await import(
    "../src/services/payment-finalization.service.js"
  );

test(
  "Finalizza un pagamento con prenotazione già esistente",
  async () => {
    executedQueries = [];
    reservationCalls = 0;
    connectionReleased = false;
    simulateExistingReservation = true;
    simulateReservationFailure = false;

    const result = await finalizePayment(
      {
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
      },
      "CAPTURE-TEST-123"
    );

    assert.equal(result.alreadyCompleted, true);
    assert.equal(result.reservationId, 100);
    assert.equal(result.status, "COMPLETED");

    assert.equal(
      reservationCalls,
      0,
      "Non deve creare una seconda prenotazione"
    );

    assert.ok(executedQueries.includes("BEGIN"));
    assert.ok(executedQueries.includes("COMMIT"));

    assert.ok(
      executedQueries.some((sql) =>
        sql.includes("UPDATE payment_orders")
      )
    );

    assert.equal(connectionReleased, true);
  }
);
// TEST 2
test(
  "Finalizza un pagamento creando una nuova prenotazione",
  async () => {
    executedQueries = [];
    reservationCalls = 0;
    connectionReleased = false;
    simulateExistingReservation = false;

    const result = await finalizePayment(
      {
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
      },
      "CAPTURE-TEST-123"
    );

    assert.equal(result.alreadyCompleted, false);
    assert.equal(result.reservationId, 999);
    assert.equal(result.status, "COMPLETED");

    assert.equal(
      reservationCalls,
      1,
      "Deve creare una sola prenotazione"
    );

    assert.ok(
      executedQueries.some((sql) =>
        sql.includes("UPDATE payment_orders")
      )
    );

    assert.ok(executedQueries.includes("COMMIT"));
    assert.equal(connectionReleased, true);
  }
);
// TEST 3
test(
  "Esegue ROLLBACK se la prenotazione fallisce",
  async () => {
    executedQueries = [];
    reservationCalls = 0;
    connectionReleased = false;
    simulateExistingReservation = false;
    simulateReservationFailure = true;

    await assert.rejects(
      finalizePayment(
        {
          id: 1,
          paypal_order_id: "ORDER-TEST-123",
        },
        "CAPTURE-TEST-123"
      ),
      /SIMULATED_RESERVATION_FAILURE/
    );

    assert.equal(
      reservationCalls,
      1,
      "Deve tentare una sola creazione"
    );

    assert.ok(
      executedQueries.includes("ROLLBACK"),
      "Deve annullare la transazione"
    );

    assert.ok(
      !executedQueries.includes("COMMIT"),
      "Non deve confermare la transazione"
    );

    assert.ok(
      !executedQueries.some((sql) =>
        sql.includes("UPDATE payment_orders")
      ),
      "Non deve completare il pagamento"
    );

    assert.equal(
      connectionReleased,
      true,
      "La connessione deve essere rilasciata"
    );
  }
);