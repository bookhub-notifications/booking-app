import { test } from "node:test";
import assert from "node:assert/strict";

// Query che utilizzeremo per acquisire un pagamento
const CLAIM_PAYMENT_SQL = `
  UPDATE payment_orders
  SET
    status = 'PROCESSING',
    updated_at = NOW()
  WHERE paypal_order_id = $1
    AND customer_id = $2
    AND status = 'CREATED'
  RETURNING *;
`;

// Database simulato
function createFakePool() {
  let paymentStatus = "CREATED";

  return {
    async query(sql, params) {
      assert.equal(sql, CLAIM_PAYMENT_SQL);

      const [orderId, customerId] = params;

      if (
        orderId !== "ORDER-TEST-123" ||
        customerId !== 5 ||
        paymentStatus !== "CREATED"
      ) {
        return { rows: [], rowCount: 0 };
      }

      // Simula l'aggiornamento atomico
      paymentStatus = "PROCESSING";

      return {
        rows: [{
          paypal_order_id: orderId,
          customer_id: customerId,
          status: paymentStatus,
        }],
        rowCount: 1,
      };
    },

    getStatus() {
      return paymentStatus;
    },
  };
}

test("Solo una richiesta acquisisce atomicamente il pagamento", async () => {
  const fakePool = createFakePool();

  const claimPayment = async () => {
    const result = await fakePool.query(
      CLAIM_PAYMENT_SQL,
      ["ORDER-TEST-123", 5]
    );

    return result.rowCount === 1;
  };

  const results = await Promise.all([
    claimPayment(),
    claimPayment(),
  ]);

  assert.deepEqual(results, [true, false]);
  assert.equal(fakePool.getStatus(), "PROCESSING");
});