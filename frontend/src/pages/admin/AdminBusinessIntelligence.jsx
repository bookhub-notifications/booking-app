import { useEffect, useState } from "react";

import AdminLayout from "../../components/admin/AdminLayout";

import {
  getBusinessIntelligence,
  getProviderAnalytics,
  getCustomerAnalytics,
} from "../../api/admin";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
export default function AdminBusinessIntelligence() {
  const [data, setData] =
    useState(null);
const [providers, setProviders] =
  useState([]);

const [customers, setCustomers] =
  useState([]);
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
  try {
    const response =
      await getBusinessIntelligence();

    const providerData =
      await getProviderAnalytics();

    const customerData =
      await getCustomerAnalytics();

    if (response.success) {
      setData(response);
    }

    if (providerData.success) {
      setProviders(
        providerData.providers
      );
    }

    if (customerData.success) {
      setCustomers(
        customerData.customers
      );
    }
  } catch (error) {
    console.error(error);
  }
}

const providersWithRevenue =
  providers
    .filter(
      (provider) =>
        Number(provider.revenue) > 0
    )
    .sort(
      (a, b) =>
        Number(b.revenue) -
        Number(a.revenue)
    );

const customersWithSpending =
  customers
    .filter(
      (customer) =>
        Number(customer.spent) > 0
    )
    .sort(
      (a, b) =>
        Number(b.spent) -
        Number(a.spent)
    );

const cardStyle = {
  background: "#fff",
  padding: "20px",
  borderRadius: "8px",
  border: "1px solid #ddd",
};

return (
    <AdminLayout>
      <h1>
        📈 Business Intelligence
      </h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          marginTop: "20px",
          marginBottom: "20px",
        }}
      >
        <div style={cardStyle}>
          <h3>💰 Ricavi Totali</h3>
         <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    marginTop: "10px",
  }}
>
  €
  {data?.revenue ?? 0}
</p>
        </div>

        <div style={cardStyle}>
          <h3>📅 Prenotazioni</h3>
          <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    marginTop: "10px",
  }}
>
  {data?.bookings ?? 0}
</p>
        </div>

        <div style={cardStyle}>
          <h3>👥 Clienti Attivi</h3>
          <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    marginTop: "10px",
  }}
>
  {data?.activeCustomers ?? 0}
</p>
        </div>

        <div style={cardStyle}>
          <h3>🏢 Provider Attivi</h3>
          <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    marginTop: "10px",
  }}
>
  {data?.activeProviders ?? 0}
</p>
</div>
</div>
<h2
  style={{
    marginTop: "30px",
    marginBottom: "15px",
  }}
>
  📈 Growth Metrics
</h2>

<div
  style={{
    display: "grid",
   gridTemplateColumns:
  "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "20px",
    marginBottom: "20px",
  }}
>
  <div style={cardStyle}>
    <h3>📈 Revenue Growth</h3>

   <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    color:
      Number(data?.revenueGrowth) > 0
        ? "#16a34a"
        : Number(data?.revenueGrowth) < 0
        ? "#dc2626"
        : "#6b7280",
  }}
>
  {Number(data?.revenueGrowth) > 0
    ? "↑ "
    : Number(data?.revenueGrowth) < 0
    ? "↓ "
    : "→ "}

  {Number(data?.revenueGrowth) > 0
    ? "+"
    : ""}

  {data?.revenueGrowth ?? 0}%
</p>

    <small>
  {Number(data?.revenueGrowth) > 0
    ? "↑ crescita rispetto al periodo precedente"
    : Number(data?.revenueGrowth) < 0
    ? "↓ calo rispetto al periodo precedente"
    : "→ nessuna variazione rispetto al periodo precedente"}
</small>
  </div>

  <div style={cardStyle}>
    <h3>📅 Booking Growth</h3>

   <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    color:
      Number(data?.bookingGrowth) > 0
        ? "#16a34a"
        : Number(data?.bookingGrowth) < 0
        ? "#dc2626"
        : "#6b7280",
  }}
>
  {Number(data?.bookingGrowth) > 0
    ? "↑ "
    : Number(data?.bookingGrowth) < 0
    ? "↓ "
    : "→ "}

  {Number(data?.bookingGrowth) > 0
    ? "+"
    : ""}

  {data?.bookingGrowth ?? 0}%
</p>

<small>
  {Number(data?.bookingGrowth) > 0
    ? "↑ crescita rispetto al periodo precedente"
    : Number(data?.bookingGrowth) < 0
    ? "↓ calo rispetto al periodo precedente"
    : "→ nessuna variazione rispetto al periodo precedente"}
</small>
  
  </div>
  <div style={cardStyle}>
  <h3>
    ⭐ Avg Rating
  </h3>

  <p
    style={{
      fontSize: "28px",
      fontWeight: "bold",
      color: "#f59e0b",
    }}
  >
    {data?.avgRating ?? 0}
  </p>

  <small>
    recensioni ricevute
  </small>
</div>
  </div>
    <div style={cardStyle}>
  <h3>
    🎟 Coupon Conversion
  </h3>

  <p
    style={{
      fontSize: "28px",
      fontWeight: "bold",
      color: "#f97316",
    }}
  >
    {data?.couponConversion ?? 0}%
  </p>

  <small>
    coupon → prenotazioni
  </small>
</div>
     <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
        }}
      >
        <div style={cardStyle}>
          <h3>
            🏢 Top Provider
          </h3>

          <p>
            {data?.topProvider?.name ??
              "-"}
          </p>

          <strong>
            €
            {data?.topProvider
              ?.revenue ?? 0}
          </strong>
        </div>

        <div style={cardStyle}>
          <h3>
            👑 Top Customer
          </h3>

          <p>
            {data?.topCustomer?.email ??
              "-"}
          </p>

          <strong>
            €
            {data?.topCustomer
              ?.spent ?? 0}
          </strong>
        </div>

        <div style={cardStyle}>
          <h3>
            🛠 Top Service
          </h3>

          <p>
            {data?.topService?.title ??
              "-"}
          </p>

          <strong>
            €
            {data?.topService
              ?.revenue ?? 0}
          </strong>
        </div>
            </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(500px, 1fr))",
          gap: "20px",
          marginTop: "20px",
        }}
      >
        <div style={cardStyle}>
          <h3>
            💰 Revenue by Provider
          </h3>

          <ResponsiveContainer
            width="100%"
            height={300}
          >
            <BarChart
              data={providersWithRevenue}
            >
              <CartesianGrid
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="name"
              />

              <YAxis />

              <Tooltip />

              <Bar
                dataKey="revenue"
                fill="#16a34a"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={cardStyle}>
          <h3>
            👥 Spending by Customer
          </h3>

          <ResponsiveContainer
            width="100%"
            height={300}
          >
            <BarChart
              data={customersWithSpending}
            >
              <CartesianGrid
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="email"
              />

              <YAxis />

              <Tooltip />

              <Bar
                dataKey="spent"
                fill="#2563eb"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </AdminLayout>
  );
}