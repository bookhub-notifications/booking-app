export function validatePayPalCapture(paypalOrder, payment) {
  if (!paypalOrder || !payment) {
    return {
      valid: false,
      reason: "MISSING_DATA",
    };
  }

  if (
    paypalOrder.orderId !== payment.paypal_order_id
  ) {
    return {
      valid: false,
      reason: "ORDER_ID_MISMATCH",
    };
  }

  if (paypalOrder.status !== "COMPLETED") {
    return {
      valid: false,
      reason: "ORDER_NOT_COMPLETED",
    };
  }

  const captures = Array.isArray(paypalOrder.captures)
    ? paypalOrder.captures
    : [];

  const validCaptures = captures.filter((capture) => {
    return (
      capture.id &&
      capture.status === "COMPLETED" &&
      capture.amount?.value ===
        Number(payment.amount).toFixed(2) &&
      capture.amount?.currency_code ===
        payment.currency
    );
  });

  if (validCaptures.length !== 1) {
    return {
      valid: false,
      reason: "INVALID_CAPTURE",
    };
  }

  return {
    valid: true,
    captureId: validCaptures[0].id,
  };
}