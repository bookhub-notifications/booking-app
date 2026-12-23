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
test("Usa lo stesso PayPal-Request-Id nei retry", async () => {
  capturedRequestIds = [];

  const originalQuery = fakePool.query;

  fakePool.query = async (sql) => {
    if (sql.includes("FROM payment_orders")) {
      return {
        rows: [{
          id: 1,
          paypal_order_id: "ORDER-TEST-123",
          customer_id: 5,
          amount: 100,
          currency: "EUR",
          status: "CREATED",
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

    return { rows: [] };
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

    assert.equal(capturedRequestIds.length, 2);

    assert.equal(
      capturedRequestIds[0],
      capturedRequestIds[1]
    );

    assert.equal(
      capturedRequestIds[0],
      "capture-ORDER-TEST-123"
    );

  } finally {
    restoreFetch();
    fakePool.query = originalQuery;
  }
});