import { test, mock } from "node:test";
import assert from "node:assert/strict";

mock.module(
  new URL("../src/config/paypal.js", import.meta.url).href,
  {
    exports: {
      PAYPAL_API_BASE_URL: "https://example.invalid",
      getPayPalAccessToken: async () => "fake-token",
    },
  }
);

const { getPayPalOrderStatus } =
  await import("../src/services/paypal-order.service.js");

const originalFetch = globalThis.fetch;

function mockFetch(data, status = 200) {
  globalThis.fetch = async () => ({
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return data;
    },
  });
}

test("Legge ordine PayPal COMPLETED con cattura", async () => {
  mockFetch({
    id: "ORDER-TEST-123",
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
  });

  try {
    const result =
      await getPayPalOrderStatus("ORDER-TEST-123");

    assert.equal(result.status, "COMPLETED");
    assert.equal(result.captures.length, 1);
    assert.equal(
      result.captures[0].id,
      "CAPTURE-TEST-123"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Legge ordine PayPal non completato", async () => {
  mockFetch({
    id: "ORDER-TEST-123",
    status: "APPROVED",
    purchase_units: [],
  });

  try {
    const result =
      await getPayPalOrderStatus("ORDER-TEST-123");

    assert.equal(result.status, "APPROVED");
    assert.equal(result.captures.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gestisce errore HTTP PayPal", async () => {
  mockFetch(
    { error: "Simulated PayPal failure" },
    503
  );

  try {
    await assert.rejects(
      getPayPalOrderStatus("ORDER-TEST-123"),
      (error) =>
        error.message === "PAYPAL_ORDER_STATUS_ERROR" &&
        error.status === 503
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gestisce ordine senza catture", async () => {
  mockFetch({
    id: "ORDER-TEST-123",
    status: "COMPLETED",
    purchase_units: [{}],
  });

  try {
    const result =
      await getPayPalOrderStatus("ORDER-TEST-123");

    assert.equal(result.captures.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});