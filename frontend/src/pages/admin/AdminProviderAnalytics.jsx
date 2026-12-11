import { useEffect, useState } from "react";

import AdminLayout from "../../components/admin/AdminLayout";

import {
  getProviderAnalytics,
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
export default function AdminProviderAnalytics() {
  const [providers, setProviders] =
    useState([]);

  const totalProviders =
    providers.length;

  const totalBookings =
    providers.reduce(
      (sum, provider) =>
        sum + Number(provider.bookings),
      0
    );

  const totalRevenue =
    providers.reduce(
      (sum, provider) =>
        sum + Number(provider.revenue),
      0
    );
const providersWithRevenue =
  providers.filter(
    (provider) =>
      Number(provider.revenue) > 0
  );
  const ratedProviders =
  providers.filter(
    (provider) =>
      Number(provider.rating) > 0
  );

const averageRating =
  ratedProviders.length > 0
    ? (
        ratedProviders.reduce(
          (sum, provider) =>
            sum +
            Number(provider.rating),
          0
        ) / ratedProviders.length
      ).toFixed(1)
    : 0;
  const cardStyle = {
    background: "#fff",
    padding: "20px",
    borderRadius: "8px",
    border: "1px solid #ddd",
  };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const data =
        await getProviderAnalytics();

      console.log(
        "PROVIDER ANALYTICS:",
        data
      );

      if (data.success) {
        setProviders(
          data.providers
        );
      }
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <AdminLayout>
      <h1>
        📈 Provider Analytics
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
          <h3>👤 Provider Totali</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            {totalProviders}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>📅 Prenotazioni Totali</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            {totalBookings}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>💰 Ricavi Totali</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            €{totalRevenue.toFixed(2)}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>⭐ Rating Medio</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            {averageRating}
          </p>
        </div>
            </div>

      <div
        style={{
          background: "#fff",
          padding: "20px",
          borderRadius: "8px",
          border: "1px solid #ddd",
          marginBottom: "20px",
        }}
      >
        <h3>
          💰 Revenue by Provider
        </h3>

        <ResponsiveContainer
          width="100%"
          height={350}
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

      <table
        style={{
          width: "100%",
          background: "#fff",
          borderCollapse: "collapse",
        }}
      >
        <thead>
  <tr>
    <th>Provider</th>
    <th>Prenotazioni</th>
    <th>Ricavi</th>
    <th>Quota Ricavi</th>
    <th>Rating</th>
    <th>Servizi</th>
  </tr>
</thead>
<tbody>
  {providers.map((provider) => {
    const revenueShare =
      totalRevenue > 0
        ? (
            (Number(provider.revenue) /
              totalRevenue) *
            100
          ).toFixed(2)
        : 0;

    return (
      <tr key={provider.id}>
        <td>
          {provider.name}
        </td>

        <td>
          {provider.bookings}
        </td>

        <td>
          €
          {Number(
            provider.revenue
          ).toFixed(2)}
        </td>

        <td>
          {revenueShare}%
        </td>

       <td>
  {Number(provider.rating) > 0
    ? `⭐ ${Number(
        provider.rating
      ).toFixed(1)}`
    : "—"}
</td>

        <td>
          {provider.services}
        </td>
      </tr>
    );
  })}
</tbody>
</table>
</AdminLayout>
);
}