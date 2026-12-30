import { test, mock } from "node:test";
import assert from "node:assert/strict";
// Impedisce l'utilizzo del database reale durante il test
mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: {
      pool: {
        connect: async () => {
          throw new Error(
            "REAL_DATABASE_ACCESS_BLOCKED_IN_TEST"
          );
        },
        query: async () => {
          throw new Error(
            "REAL_DATABASE_ACCESS_BLOCKED_IN_TEST"
          );
        },
      },
    },
  }
);
let paypalStatusCalls = 0;
let simulatedPayPalStatus = "COMPLETED";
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
          captures: [
            {
              id: "CAPTURE-TEST-123",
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

const { inspectPaymentRecovery } =
  await import("../src/services/payment-recovery.service.js");

test(
  "Recupera una cattura PayPal senza ripetere il pagamento",
  async () => {
    paypalStatusCalls = 0;

    const payment = {
      paypal_order_id: "ORDER-TEST-123",
      amount: 100,
      currency: "EUR",
      status: "PROCESSING",
    };

    const result =
      await inspectPaymentRecovery(payment);

    assert.equal(result.recoverable, true);
    assert.equal(
      result.captureId,
      "CAPTURE-TEST-123"
    );

    assert.equal(paypalStatusCalls, 1);
  }
);

test(
  "Non duplica una prenotazione già esistente",
  async () => {
    paypalStatusCalls = 0;

    const payment = {
      paypal_order_id: "ORDER-TEST-123",
      amount: 100,
      currency: "EUR",
      status: "COMPLETED",
      reservation_id: 100,
    };

    const result =
      await inspectPaymentRecovery(payment);

    assert.equal(result.recoverable, false);

    assert.equal(
      result.reason,
      "ALREADY_COMPLETED"
    );

    assert.equal(
      paypalStatusCalls,
      0,
      "Non deve interrogare PayPal per un pagamento già completato"
    );
  }
);

test(
  "Non ripete una cattura PayPal con esito incerto",
  async () => {
    paypalStatusCalls = 0;
    simulatedPayPalStatus = "PENDING";

    const payment = {
      paypal_order_id: "ORDER-TEST-123",
      amount: 100,
      currency: "EUR",
      status: "PROCESSING",
      reservation_id: null,
    };

    const result =
      await inspectPaymentRecovery(payment);

    assert.equal(result.recoverable, false);

    assert.equal(
      result.reason,
      "ORDER_NOT_COMPLETED"
    );

    assert.equal(
      paypalStatusCalls,
      1,
      "Deve verificare lo stato PayPal una sola volta"
    );
  }
);
