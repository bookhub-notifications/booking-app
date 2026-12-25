import { pool } from "../config/db.js";

import {
  createReservationInTransaction,
} from "./reservation.service.js";

export async function finalizePayment(
  payment,
  captureId
) {
  if (!payment?.id || !captureId) {
    throw new Error(
      "INVALID_PAYMENT_FINALIZATION_DATA"
    );
  }

  const db = await pool.connect();

  try {
    await db.query("BEGIN");

    // Blocca la riga del pagamento fino alla fine
// della transazione.
const paymentResult = await db.query(
  `
  SELECT *
  FROM payment_orders
  WHERE id = $1
    AND paypal_order_id = $2
  FOR UPDATE
  `,
  [
    payment.id,
    payment.paypal_order_id,
  ]
);

if (paymentResult.rows.length !== 1) {
  throw new Error("PAYMENT_NOT_FOUND");
}

const lockedPayment = paymentResult.rows[0];

// Pagamento già completato
if (
  lockedPayment.status === "COMPLETED" &&
  lockedPayment.reservation_id
) {
  await db.query("COMMIT");

  return {
    alreadyCompleted: true,
    reservationId: lockedPayment.reservation_id,
    status: "COMPLETED",
  };
}

// Solo PROCESSING può essere finalizzato
if (lockedPayment.status !== "PROCESSING") {
  throw new Error("PAYMENT_NOT_PROCESSING");
}

// Cerca una prenotazione già collegata al pagamento
const existingReservationResult = await db.query(
  `
  SELECT *
  FROM reservations
  WHERE payment_order_id = $1
  FOR UPDATE
  `,
  [lockedPayment.id]
);

const existingReservation =
  existingReservationResult.rows[0] || null;

if (existingReservation) {
  await db.query(
    `
    UPDATE payment_orders
    SET
      status = 'COMPLETED',
      paypal_capture_id = $1,
      reservation_id = $2,
      updated_at = NOW()
    WHERE id = $3
    `,
    [
      captureId,
      existingReservation.id,
      lockedPayment.id,
    ]
  );

  await db.query("COMMIT");

  return {
    alreadyCompleted: true,
    reservationId: existingReservation.id,
    status: "COMPLETED",
  };
}

// Crea la prenotazione nella transazione esistente
const reservation = await createReservationInTransaction(
  db,
  {
    customer_id: lockedPayment.customer_id,
    listing_id: lockedPayment.listing_id,
    slot_id: lockedPayment.slot_id,
    payment_status: "completed",
    payment_order_id: lockedPayment.id,
    coupon_code: lockedPayment.coupon_code || null,
    discount_percent: lockedPayment.discount_percent || 0,
  }
);

// Collega il pagamento alla nuova prenotazione
const updateResult = await db.query(
  `
  UPDATE payment_orders
  SET
    status = 'COMPLETED',
    paypal_capture_id = $1,
    reservation_id = $2,
    updated_at = NOW()
  WHERE id = $3
    AND status = 'PROCESSING'
  RETURNING id
  `,
  [
    captureId,
    reservation.id,
    lockedPayment.id,
  ]
);

if (updateResult.rows.length !== 1) {
  throw new Error("PAYMENT_FINALIZATION_FAILED");
}

// Conferma entrambe le operazioni
await db.query("COMMIT");

return {
  alreadyCompleted: false,
  reservationId: reservation.id,
  reservation,
  status: "COMPLETED",
};
  } catch (error) {
    await db.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    db.release();
  }
}