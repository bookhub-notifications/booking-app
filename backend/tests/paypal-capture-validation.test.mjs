import { test } from "node:test";
import assert from "node:assert/strict";

import {
  validatePayPalCapture,
} from "../src/services/paypal-capture-validation.service.js";

const payment = {
  paypal_order_id: "ORDER-TEST-123",
  amount: 100,
  currency: "EUR",
};

function createPayPalOrder() {
  return {
    orderId: "ORDER-TEST-123",
    status: "COMPLETED",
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
}

test("Accetta una cattura PayPal valida", () => {
  const result = validatePayPalCapture(
    createPayPalOrder(),
    payment
  );

  assert.equal(result.valid, true);
  assert.equal(result.captureId, "CAPTURE-TEST-123");
});

test("Rifiuta importo PayPal diverso", () => {
  const order = createPayPalOrder();
  order.captures[0].amount.value = "90.00";

  const result = validatePayPalCapture(order, payment);

  assert.equal(result.valid, false);
  assert.equal(result.reason, "INVALID_CAPTURE");
});

test("Rifiuta valuta PayPal diversa", () => {
  const order = createPayPalOrder();
  order.captures[0].amount.currency_code = "USD";

  const result = validatePayPalCapture(order, payment);

  assert.equal(result.valid, false);
  assert.equal(result.reason, "INVALID_CAPTURE");
});

test("Rifiuta ordine PayPal non completato", () => {
  const order = createPayPalOrder();
  order.status = "APPROVED";

  const result = validatePayPalCapture(order, payment);

  assert.equal(result.valid, false);
  assert.equal(result.reason, "ORDER_NOT_COMPLETED");
});

test("Rifiuta identificativo ordine diverso", () => {
  const order = createPayPalOrder();
  order.orderId = "ORDER-DIFFERENT";

  const result = validatePayPalCapture(order, payment);

  assert.equal(result.valid, false);
  assert.equal(result.reason, "ORDER_ID_MISMATCH");
});

test("Rifiuta cattura PayPal mancante", () => {
  const order = createPayPalOrder();
  order.captures = [];

  const result = validatePayPalCapture(order, payment);

  assert.equal(result.valid, false);
  assert.equal(result.reason, "INVALID_CAPTURE");
});