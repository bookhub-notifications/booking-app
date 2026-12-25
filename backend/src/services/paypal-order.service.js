import {
  PAYPAL_API_BASE_URL,
  getPayPalAccessToken,
} from "../config/paypal.js";

export async function getPayPalOrderStatus(orderId) {
  if (!orderId || typeof orderId !== "string") {
    throw new Error("INVALID_PAYPAL_ORDER_ID");
  }

  const accessToken = await getPayPalAccessToken();

  const response = await fetch(
    `${PAYPAL_API_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const error = new Error("PAYPAL_ORDER_STATUS_ERROR");

    error.status = response.status;
    error.details = data;

    throw error;
  }

  return {
    orderId: data.id,
    status: data.status,
    captures:
      data.purchase_units?.flatMap(
        (unit) => unit.payments?.captures || []
      ) || [],
  };
}