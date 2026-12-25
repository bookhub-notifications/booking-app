import {
  getPayPalOrderStatus,
} from "./paypal-order.service.js";

import {
  validatePayPalCapture,
} from "./paypal-capture-validation.service.js";
import {
  finalizePayment,
} from "./payment-finalization.service.js";
export async function inspectPaymentRecovery(payment) {
  if (!payment || !payment.paypal_order_id) {
    return {
      recoverable: false,
      reason: "INVALID_PAYMENT",
    };
  }
// Un pagamento già completato e collegato
// a una prenotazione non deve essere recuperato.
if (
  payment.status === "COMPLETED" &&
  payment.reservation_id
) {
  return {
    recoverable: false,
    reason: "ALREADY_COMPLETED",
    reservationId: payment.reservation_id,
  };
}
  const paypalOrder = await getPayPalOrderStatus(
    payment.paypal_order_id
  );

  const validation = validatePayPalCapture(
    paypalOrder,
    payment
  );

  if (!validation.valid) {
    return {
      recoverable: false,
      reason: validation.reason,
      paypalStatus: paypalOrder.status,
    };
  }

  return {
    recoverable: true,
    captureId: validation.captureId,
    paypalStatus: paypalOrder.status,
  };
}
export async function recoverPayment(payment) {
  const inspection =
    await inspectPaymentRecovery(payment);

  // Non finalizzare se PayPal non conferma
  // una cattura valida.
  if (!inspection.recoverable) {
    return inspection;
  }

  // Finalizza soltanto dopo la verifica PayPal.
  const finalization = await finalizePayment(
    payment,
    inspection.captureId
  );

  return {
    recoverable: true,
    finalized: true,
    captureId: inspection.captureId,
    ...finalization,
  };
}