import { test, mock } from "node:test";
import assert from "node:assert/strict";

let paypalStatusCalls = 0;
let finalizationCalls = 0;
let simulatedPayPalStatus = "PENDING";
// Simula PayPal: ordine non completato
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
          status: simulatedPayPalStatus,
captures:
  simulatedPayPalStatus === "COMPLETED"
    ? [{
        id: "CAPTURE-TEST-123",
        status: "COMPLETED",
        amount: {
          value: "100.00",
          currency_code: "EUR",
        },
      }]
    : [],
        };
      },
    },
  }
);

// Simula la finalizzazione, senza database reale
mock.module(
  new URL(
    "../src/services/payment-finalization.service.js",
    import.meta.url
  ).href,
  {
    exports: {
      finalizePayment: async () => {
        finalizationCalls++;

        return {
          status: "COMPLETED",
          reservationId: 100,
        };
      },
    },
  }
);

const { recoverPayment } = await import(
  "../src/services/payment-recovery.service.js"
);

test(
  "Non finalizza un pagamento PayPal non verificato",
  async () => {
    paypalStatusCalls = 0;
    finalizationCalls = 0;

    const payment = {
      id: 1,
      paypal_order_id: "ORDER-TEST-123",
      customer_id: 5,
      amount: 100,
      currency: "EUR",
      status: "PROCESSING",
      reservation_id: null,
    };

    const result = await recoverPayment(payment);

    assert.equal(result.recoverable, false);

    assert.equal(
      result.reason,
      "ORDER_NOT_COMPLETED"
    );

    assert.equal(paypalStatusCalls, 1);

    assert.equal(
      finalizationCalls,
      0,
      "Non deve finalizzare un pagamento non verificato"
    );
  }
);
// TEST 2
test(
  "Finalizza un pagamento PayPal verificato",
  async () => {
    paypalStatusCalls = 0;
    finalizationCalls = 0;
    simulatedPayPalStatus = "COMPLETED";

    const payment = {
      id: 1,
      paypal_order_id: "ORDER-TEST-123",
      customer_id: 5,
      amount: 100,
      currency: "EUR",
      status: "PROCESSING",
      reservation_id: null,
    };

    const result = await recoverPayment(payment);

    assert.equal(result.recoverable, true);
    assert.equal(result.finalized, true);
    assert.equal(result.status, "COMPLETED");

    assert.equal(
      result.captureId,
      "CAPTURE-TEST-123"
    );

    assert.equal(
      paypalStatusCalls,
      1,
      "Deve verificare PayPal una sola volta"
    );

    assert.equal(
      finalizationCalls,
      1,
      "Deve finalizzare il pagamento una sola volta"
    );
  }
);