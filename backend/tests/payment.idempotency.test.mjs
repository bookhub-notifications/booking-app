import { test, mock } from "node:test";
import assert from "node:assert/strict";

let executedQueries = [];
let paypalCalls = 0;
let reservationCalls = 0;
let capturedRequestIds = [];
const fakePool = {
  async query(sql) {
    executedQueries.push(sql);

    if (sql.includes("FROM payment_orders")) {
      return {
        rows: [{
          id: 1,
          paypal_order_id: "ORDER-TEST-123",
          customer_id: 5,
          status: "COMPLETED",
          reservation_id: 100,
        }],
      };
    }

    if (sql.includes("FROM users")) {
      return {
        rows: [{
          email: "cliente@example.com",
        }],
      };
    }

        return { rows: [] };
  },

  async connect() {
    return {
      query: (...args) => fakePool.query(...args),
      release() {},
    };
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
  new URL("../src/config/paypal.js", import.meta.url).href,
  {
    exports: {
      PAYPAL_API_BASE_URL: "https://example.invalid",
      getPayPalAccessToken: async () => {
        paypalCalls++;
        return "fake-token";
      },
    },
  }
);

mock.module(
  new URL("../src/services/reservation.service.js", import.meta.url).href,
  {
    exports: {
      createReservationService: async () => {
        reservationCalls++;
        return { id: 100 };
      },

      createReservationInTransaction: async () => {
        reservationCalls++;
        return { id: 100 };
      },
    },
  }
);

mock.module(
  new URL("../src/config/email.js", import.meta.url).href,
  {
    exports: {
      sendMail: async () => {},
    },
  }
);

const { captureOrder } =
  await import("../src/controllers/payment.controller.js");
const originalFetch = globalThis.fetch;

function mockPayPalFetch() {
  globalThis.fetch = async (url, options) => {
    capturedRequestIds.push(
      options?.headers?.["PayPal-Request-Id"]
    );

    return {
      ok: false,
      status: 503,
      async json() {
        return {
          error: "Simulated PayPal failure",
        };
      },
    };
  };
}

function restoreFetch() {
  globalThis.fetch = originalFetch;
}

test("Non duplica un pagamento già completato", async () => {
  executedQueries = [];
  paypalCalls = 0;
  reservationCalls = 0;

  let responseData = null;

  const req = {
    user: { id: 5 },
    body: {
      orderId: "ORDER-TEST-123",
    },
  };

  const res = {
    json(data) {
      responseData = data;
      return this;
    },
    status() {
      return this;
    },
  };

  await captureOrder(req, res);

  assert.equal(responseData.success, true);
  assert.equal(responseData.alreadyCompleted, true);
  assert.equal(responseData.reservationId, 100);

  assert.equal(paypalCalls, 0);
  assert.equal(reservationCalls, 0);

  assert.ok(
    !executedQueries.some((sql) =>
      sql.includes("INSERT INTO reservations")
    )
  );
});
test("Non ripete la cattura PayPal quando il pagamento è PROCESSING", async () => {
  capturedRequestIds = [];

  const originalQuery = fakePool.query;
let simulatedPaymentStatus = "CREATED";
  fakePool.query = async (sql) => {
  if (
    sql.includes("UPDATE payment_orders") &&
    sql.includes("PROCESSING")
  ) {
    if (simulatedPaymentStatus !== "CREATED") {
      return { rows: [], rowCount: 0 };
    }

    simulatedPaymentStatus = "PROCESSING";

    return {
      rows: [{
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
        customer_id: 5,
        status: "PROCESSING",
      }],
      rowCount: 1,
    };
  }

  if (sql.includes("FROM payment_orders")) {
    return {
      rows: [{
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
        customer_id: 5,
        amount: 100,
        currency: "EUR",
        status: simulatedPaymentStatus,
        reservation_id: null,
      }],
    };
  }

  if (sql.includes("FROM users")) {
    return {
      rows: [{
        email: "cliente@example.com",
      }],
    };
  }

  return { rows: [], rowCount: 0 };
};

  mockPayPalFetch();

  try {
    const req = {
      user: { id: 5 },
      body: {
        orderId: "ORDER-TEST-123",
      },
    };

    const res = {
      status() {
        return this;
      },
      json(data) {
        return data;
      },
    };

    await captureOrder(req, res);
    await captureOrder(req, res);

    assert.equal(
  capturedRequestIds.length,
  1,
  "La seconda richiesta non deve ripetere la cattura"
);

assert.equal(
  capturedRequestIds[0],
  "capture-ORDER-TEST-123"
);

assert.equal(
  simulatedPaymentStatus,
  "PROCESSING"
);

  } finally {
    restoreFetch();
    fakePool.query = originalQuery;
  }
});
// TEST 3
test("Impedisce due prenotazioni con catture simultanee", async () => {
  reservationCalls = 0;
let commitCalls = 0;
 const originalConnect = fakePool.connect;

fakePool.connect = async () => {
  const db = await originalConnect.call(fakePool);

  return {
    ...db,
    query: async (...args) => {
      if (args[0].trim() === "COMMIT") {
        commitCalls++;
      }

      return db.query(...args);
    },
  };
}
const originalQuery = fakePool.query;
  const savedFetch = globalThis.fetch;
let simulatedPaymentStatus = "CREATED";
  fakePool.query = async (sql) => {
   // Finalizzazione del pagamento dopo la cattura PayPal
  if (
    sql.includes("UPDATE payment_orders") &&
    sql.includes("status = 'COMPLETED'") &&
    sql.includes("RETURNING id")
  ) {
    if (simulatedPaymentStatus !== "PROCESSING") {
      return { rows: [], rowCount: 0 };
    }

    simulatedPaymentStatus = "COMPLETED";

    return {
      rows: [{ id: 1 }],
      rowCount: 1,
    };
  }
    if (
    sql.includes("UPDATE payment_orders") &&
    sql.includes("PROCESSING")
  ) {
    if (simulatedPaymentStatus !== "CREATED") {
      return { rows: [], rowCount: 0 };
    }

    simulatedPaymentStatus = "PROCESSING";

    return {
      rows: [{
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
        customer_id: 5,
        status: "PROCESSING",
      }],
      rowCount: 1,
    };
  }

  if (sql.includes("FROM payment_orders")) {
    return {
      rows: [{
        id: 1,
        paypal_order_id: "ORDER-TEST-123",
        customer_id: 5,
        listing_id: 1,
        slot_id: 10,
        amount: 100,
        currency: "EUR",
        status: simulatedPaymentStatus,
        reservation_id: null,
      }],
    };
  }

  if (sql.includes("FROM users")) {
    return {
      rows: [{ email: "cliente@example.com" }],
    };
  }

  return { rows: [], rowCount: 0 };
};
  globalThis.fetch = async () => ({
    ok: true,
    status: 201,
    async json() {
      return {
        status: "COMPLETED",
        purchase_units: [{
          payments: {
           captures: [{
  id: "CAPTURE-TEST-123",
  status: "COMPLETED",
  amount: {
    value: "100.00",
    currency_code: "EUR",
  },
}],
},
}],
};
 },
});

  try {
    const req = {
      user: { id: 5 },
      body: { orderId: "ORDER-TEST-123" },
    };

    const makeResponse = () => ({
      status() {
        return this;
      },
      json(data) {
        return data;
      },
    });

    const results = await Promise.all([
  captureOrder(req, makeResponse()),
  captureOrder(req, makeResponse()),
]);

assert.equal(
  results.filter((result) => result.success === true).length,
  1,
  "Una sola richiesta deve completare il pagamento"
);

    assert.equal(
      reservationCalls,
      1,
      "Una sola richiesta deve creare la prenotazione"
    );
 assert.equal(
  commitCalls,
  1,
  "Una sola transazione deve eseguire COMMIT"
);
} finally {
  globalThis.fetch = savedFetch;
  fakePool.query = originalQuery;
  fakePool.connect = originalConnect;
}
});
// TEST 4
test("Una sola richiesta acquisisce il diritto di elaborare il pagamento", async () => {
  let paymentStatus = "CREATED";
  let successfulClaims = 0;

  // Simula un aggiornamento atomico del database
  const claimPayment = async () => {
    if (paymentStatus !== "CREATED") {
      return false;
    }

    // Nessun await tra controllo e aggiornamento
    paymentStatus = "PROCESSING";
    successfulClaims++;

    return true;
  };

  const results = await Promise.all([
    claimPayment(),
    claimPayment(),
  ]);

  assert.equal(
    results.filter(Boolean).length,
    1,
    "Una sola richiesta deve ottenere il pagamento"
  );

  assert.equal(
    successfulClaims,
    1
  );

  assert.equal(
    paymentStatus,
    "PROCESSING"
  );
});
// TEST 5
test("Non cattura nuovamente un pagamento PROCESSING", async () => {
  const originalQuery = fakePool.query;
  const originalFetch = globalThis.fetch;

  let fetchCalls = 0;
  let responseData = null;
  let responseStatus = 200;

  paypalCalls = 0;
  reservationCalls = 0;

  fakePool.query = async (sql) => {
    if (sql.includes("FROM payment_orders")) {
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

    if (sql.includes("FROM users")) {
      return {
        rows: [{ email: "cliente@example.com" }],
      };
    }

    return { rows: [], rowCount: 0 };
  };

  globalThis.fetch = async () => {
    fetchCalls++;
    throw new Error("UNEXPECTED_PAYPAL_REQUEST");
  };

  try {
    const req = {
      user: { id: 5 },
      body: { orderId: "ORDER-TEST-123" },
    };

    const res = {
      status(code) {
        responseStatus = code;
        return this;
      },
      json(data) {
        responseData = data;
        return this;
      },
    };

    await captureOrder(req, res);

    assert.equal(responseStatus, 409);
    assert.equal(responseData.success, false);
    assert.equal(fetchCalls, 0);
    assert.equal(paypalCalls, 0);
    assert.equal(reservationCalls, 0);
  } finally {
    fakePool.query = originalQuery;
    globalThis.fetch = originalFetch;
  }
});
// TEST 6 - Protezione degli errori HTTP
test("Non espone errori tecnici del database", async () => {
  const originalQuery = fakePool.query;
  const originalFetch = globalThis.fetch;

  let responseStatus = 200;
  let responseData = null;
  let fetchCalls = 0;

  fakePool.query = async () => {
    throw new Error("DATABASE_SECRET_INTERNAL_ERROR");
  };

  globalThis.fetch = async () => {
    fetchCalls++;
    throw new Error("UNEXPECTED_PAYPAL_REQUEST");
  };

  try {
    const req = {
      user: { id: 5 },
      body: { orderId: "ORDER-TEST-123" },
    };

    const res = {
      status(code) {
        responseStatus = code;
        return this;
      },
      json(data) {
        responseData = data;
        return this;
      },
    };

    await captureOrder(req, res);

    assert.equal(responseStatus, 500);
    assert.equal(responseData.success, false);

    assert.equal(
      responseData.error,
      "Errore durante la conferma del pagamento"
    );

    assert.equal(
      JSON.stringify(responseData).includes(
        "DATABASE_SECRET_INTERNAL_ERROR"
      ),
      false
    );

    assert.equal(fetchCalls, 0);
  } finally {
    fakePool.query = originalQuery;
    globalThis.fetch = originalFetch;
  }
});