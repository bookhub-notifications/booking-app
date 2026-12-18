import axios from "axios";
import { API_BASE_URL } from "../config/api";

const API = axios.create({
  baseURL: `${API_BASE_URL}/admin`,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/*
=====================================
ADMIN STATS
=====================================
*/

export async function getStats() {
  const response = await API.get("/stats");
  return response.data;
}

/*
=====================================
PENDING PROVIDERS
=====================================
*/

export async function getPendingProviders() {
  const response = await API.get(
    "/providers/pending"
  );

  return response.data;
}

export async function approveProvider(id) {
  const response = await API.put(
    `/providers/${id}/approve`
  );

  return response.data;
}

export async function rejectProvider(id) {
  const response = await API.put(
    `/providers/${id}/reject`
  );

  return response.data;
}

/*
=====================================
PENDING SERVICES
=====================================
*/

export async function getPendingServices() {
  const response = await API.get(
    "/services/pending"
  );

  return response.data;
}

export async function approveService(id) {
  const response = await API.put(
    `/services/${id}/approve`
  );

  return response.data;
}

export async function rejectService(id) {
  const response = await API.put(
    `/services/${id}/reject`
  );

  return response.data;
}

/*
=====================================
ADMIN RESERVATIONS
=====================================
*/

export async function getReservations() {
  const response =
    await API.get("/reservations");

  return response.data;
}

/*
=====================================
ADMIN USERS
=====================================
*/

export async function getUsers() {
  const response =
    await API.get("/users");

  return response.data;
}

export async function changeUserRole(
  id,
  role
) {
  const response = await API.patch(
    `/users/${id}/role`,
    { role }
  );

  return response.data;
}

export async function suspendUser(id) {
  const response = await API.patch(
    `/users/${id}/suspend`
  );

  return response.data;
}

export async function reactivateUser(id) {
  const response = await API.patch(
    `/users/${id}/reactivate`
  );

  return response.data;
}

export async function getUserDetails(id) {
  const response = await API.get(
    `/users/${id}`
  );

  return response.data;
}

export async function deleteUser(id) {
  const response = await API.delete(
    `/users/${id}`
  );

  return response.data;
}

/*
=====================================
ADMIN REVIEWS
=====================================
*/

export async function getReviews() {
  const response =
    await API.get("/reviews");

  return response.data;
}

export async function deleteReview(id) {
  const response = await API.delete(
    `/reviews/${id}`
  );

  return response.data;
}

/*
=====================================
ADMIN COUPONS
=====================================
*/

export async function getCoupons() {
  const response =
    await API.get("/coupons");

  return response.data;
}
export async function createCoupon(
  code,
  discount_percent,
  expires_at
) {
  const response =
    await API.post("/coupons", {
      code,
      discount_percent,
      expires_at,
    });

  return response.data;
}
export async function deleteCoupon(id) {
  const response =
    await API.delete(
      `/coupons/${id}`
    );

  return response.data;
}
export async function toggleCoupon(
  id
) {
  const response =
    await API.patch(
      `/coupons/${id}/toggle`
    );

  return response.data;
}
export async function getCouponStats() {
  const response =
    await API.get("/coupon-stats");

  return response.data;
}
export async function getDashboardStats() {
  const response =
    await API.get("/dashboard-stats");

  return response.data;
}
export async function sendCouponEmail(
  couponCode,
  discountPercent
) {
  const response =
    await API.post(
      "/send-coupon-email",
      {
        couponCode,
        discountPercent,
      }
    );

  return response.data;
}
export async function getCouponCampaigns() {
  const response =
    await API.get(
      "/coupon-campaigns"
    );

  return response.data;
}
export async function getProviderAnalytics(
  period = "30d"
) {
  const response =
    await API.get(
      `/provider-analytics?period=${period}`
    );

  return response.data;
}
export async function getCustomerAnalytics(
  period = "30d"
) {
  const response =
    await API.get(
      `/customer-analytics?period=${period}`
    );

  return response.data;
}
export async function getBusinessIntelligence(
  period = "30d"
) {
  const response =
    await API.get(
      `/business-intelligence?period=${period}`
    );

  return response.data;
}
export async function getServiceAnalytics(
  period = "30d"
) {
  const response =
    await API.get(
      `/service-analytics?period=${period}`
    );

  return response.data;
}
export async function getGrowthAnalytics(
  period = "30d"
) {
  const response = await API.get(
    `/growth-analytics?period=${period}`
  );

  return response.data;
}