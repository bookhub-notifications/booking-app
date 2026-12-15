import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import {
  getBusinessIntelligence,
  getProviderAnalytics,
  getCustomerAnalytics,
} from "../../api/admin";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
export default function AdminExecutiveDashboard() {
  const [data, setData] = useState(null);
const [providers, setProviders] = useState([]);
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

    setData(response);
console.log(
  "TOP SERVICES:",
  response.topServices
);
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
  const cardStyle = {
    background: "#fff",
    border: "1px solid #ddd",
    borderRadius: "8px",
    padding: "20px",
  };
const topProviders = providers
  .filter(
    (provider) =>
      Number(provider.revenue) > 0
  )
  .sort(
    (a, b) =>
      Number(b.revenue) -
      Number(a.revenue)
  )
  .slice(0, 5);
 const forecastRevenue =
  Number(data?.revenue ?? 0);
  const topCustomers = customers
  .filter(
    (customer) =>
      Number(customer.spent) > 0
  )
  .sort(
    (a, b) =>
      Number(b.spent) -
      Number(a.spent)
  )
  .slice(0, 5);

  return (
    <AdminLayout>
      <h1
        style={{
          marginBottom: "20px",
        }}
      >
        📊 Executive Dashboard
      </h1>

      {/* KPI PRINCIPALI */}
<div
  style={{
    ...cardStyle,
    marginBottom: "20px",
    background: "#f8fafc",
    borderLeft: "5px solid #2563eb",
    lineHeight: "1.8",
  }}
>
  <h3>📋 Executive Summary</h3>

  <p>
    💰 Revenue totale:
    <strong>
      {" "}
      €{Number(data?.revenue ?? 0).toFixed(2)}
    </strong>
    {" "}generato da{" "}
    <strong>
      {data?.bookings ?? 0}
    </strong>
    {" "}prenotazioni.
  </p>

  <p>
    🏆 Miglior provider:
    <strong>
      {" "}
      {data?.topProvider?.name ?? "-"}
    </strong>
    {" "}(
    €{data?.topProvider?.revenue ?? 0}
    )
  </p>

  <p>
    👑 Miglior cliente:
    <strong>
      {" "}
      {data?.topCustomer?.email ?? "-"}
    </strong>
    {" "}(
    €{data?.topCustomer?.spent ?? 0}
    )
  </p>

  <p>
    🎟️ Coupon Conversion:
    <strong>
      {" "}
      {data?.couponConversion ?? 0}%
    </strong>
  </p>
</div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          marginBottom: "20px",
        }}
      >
        <div style={cardStyle}>
          <h3>💰 Revenue</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
           €
{Number(
  data?.revenue ?? 0
).toFixed(2)}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>📅 Bookings</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            {data?.bookings ?? 0}
          </p>
        </div>
<div style={cardStyle}>
  <h3>💵 Avg Booking Value</h3>

  <p
    style={{
      fontSize: "32px",
      fontWeight: "bold",
    }}
  >
    €
    {(
      Number(data?.revenue ?? 0) /
      Number(data?.bookings || 1)
    ).toFixed(2)}
  </p>
</div>
     <div style={cardStyle}>
  <h3>📈 Revenue Forecast</h3>

  <p
    style={{
      fontSize: "32px",
      fontWeight: "bold",
      color: "#16a34a",
    }}
  >
   €
{forecastRevenue.toFixed(2)}
  </p>

  <small
    style={{
      color: "#666",
    }}
  >
    Proiezione sui prossimi 30 giorni
  </small>
</div>   
        <div style={cardStyle}>
          <h3>👥 Customers</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            {data?.activeCustomers ?? 0}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>🏢 Providers</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            {data?.activeProviders ?? 0}
          </p>
        </div>
      </div>

      {/* GROWTH METRICS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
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
    color: "#2563eb",
  }}
>
  {data?.revenueGrowth === "new"
    ? "🆕 Nuovo"
    : `${data?.revenueGrowth ?? 0}%`}
</p>

          <small
            style={{
              color: "#666",
            }}
          >
            {data?.revenueGrowth === "new"
              ? "Primo periodo disponibile per il confronto"
              : "Confronto con il periodo precedente"}
          </small>
        </div>

        <div style={cardStyle}>
          <h3>📅 Booking Growth</h3>

          <p
  style={{
    fontSize: "28px",
    fontWeight: "bold",
    color: "#2563eb",
  }}
>
  {data?.bookingGrowth === "new"
    ? "🆕 Nuovo"
    : `${data?.bookingGrowth ?? 0}%`}
</p>
          <small
            style={{
              color: "#666",
            }}
          >
            {data?.bookingGrowth === "new"
              ? "Primo periodo disponibile per il confronto"
              : "Confronto con il periodo precedente"}
          </small>
        </div>

        <div style={cardStyle}>
          <h3>🎟️ Coupon Conversion</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            {data?.couponConversion ?? 0}%
          </p>
        </div>

        <div style={cardStyle}>
          <h3>⭐ Avg Rating</h3>

          <p
            style={{
              fontSize: "28px",
              fontWeight: "bold",
            }}
          >
            {Number(
              data?.avgRating ?? 0
            ).toFixed(1)}
          </p>
        </div>
      </div>
          <div style={cardStyle}>
        <h3>📈 Revenue Trend</h3>

        <ResponsiveContainer
          width="100%"
          height={350}
        >
          <LineChart
            data={data?.revenueTrend ?? []}
          >
            <CartesianGrid
              strokeDasharray="3 3"
            />

            <XAxis
              dataKey="day"
            />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#16a34a"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    <div
  style={{
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "20px",
    marginTop: "20px",
  }}
>
  <div style={cardStyle}>
    <h3>🥇 Top Provider</h3>

    <p
      style={{
        fontSize: "18px",
        fontWeight: "bold",
      }}
    >
      {data?.topProvider?.name ?? "-"}
    </p>

    <strong>
      €{data?.topProvider?.revenue ?? 0}
    </strong>
  </div>

  <div style={cardStyle}>
    <h3>👑 Top Customer</h3>

    <p
      style={{
        fontSize: "18px",
        fontWeight: "bold",
      }}
    >
      {data?.topCustomer?.email ?? "-"}
    </p>

    <strong>
      €{data?.topCustomer?.spent ?? 0}
    </strong>
  </div>

  <div style={cardStyle}>
    <h3>🛠️ Top Service</h3>

    <p
      style={{
        fontSize: "18px",
        fontWeight: "bold",
      }}
    >
      {data?.topService?.title ??
        data?.topService?.name ??
        "-"}
    </p>

    <strong>
  €{data?.topService?.revenue ?? 0}
</strong>
  </div>
</div>
<div
  style={{
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(450px, 1fr))",
    gap: "20px",
    marginTop: "20px",
  }}
>
  <div style={cardStyle}>
  <h3>🏆 Providers Ranking</h3>

  <small
    style={{
      color: "#6b7280",
      display: "block",
      marginBottom: "10px",
    }}
  >
    Top 5 provider per ricavi
  </small>

  {topProviders.length === 0 ? (
      <p>Nessun dato disponibile</p>
    ) : (
      topProviders.map((provider, index) => (
        <div
          key={provider.id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "10px 0",
            borderBottom: "1px solid #eee",
          }}
        >
          <span>
            {index === 0
              ? "🥇"
              : index === 1
              ? "🥈"
              : index === 2
              ? "🥉"
              : `#${index + 1}`}
            {" "}
            {provider.name}
            {" "}
            ({provider.bookings} booking)
          </span>

          <strong>
            €{Number(provider.revenue).toFixed(2)}
          </strong>
        </div>
      ))
    )}
  </div>

  <div style={cardStyle}>
  <h3>👑 Customers Ranking</h3>

  <small
    style={{
      color: "#6b7280",
      display: "block",
      marginBottom: "10px",
    }}
  >
    Top 5 clienti per spesa
  </small>

  {topCustomers.length === 0 ? (
      <p>Nessun dato disponibile</p>
    ) : (
      topCustomers.map((customer, index) => (
        <div
          key={customer.id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "10px 0",
            borderBottom: "1px solid #eee",
          }}
        >
          <span>
            {index === 0
              ? "🥇"
              : index === 1
              ? "🥈"
              : index === 2
              ? "🥉"
              : `#${index + 1}`}
            {" "}
            {customer.email}
            {" "}
            ({customer.bookings} booking)
          </span>

          <strong>
            €{Number(customer.spent).toFixed(2)}
          </strong>
        </div>
      ))
    )}
  </div>
</div>
</AdminLayout>
 );
}