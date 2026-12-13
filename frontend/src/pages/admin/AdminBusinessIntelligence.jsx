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
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import * as XLSX from "xlsx";

export default function AdminBusinessIntelligence() {
  const [data, setData] =
  useState(null);

const [providers, setProviders] =
  useState([]);

const [customers, setCustomers] =
  useState([]);

const [period, setPeriod] =
  useState("30d");

useEffect(() => {
  loadData();
}, [period]);

  async function loadData() {
  try {
   const response =
  await getBusinessIntelligence(
    period
  );

    const providerData =
  await getProviderAnalytics(
    period
  );

const customerData =
  await getCustomerAnalytics(
    period
  );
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

function exportCsv() {
  if (!data) return;

  const rows = [
  ["Period", period],
  [],
  ["Metric", "Value"],
    ["Revenue", data.revenue ?? 0],
    ["Bookings", data.bookings ?? 0],
    ["Active Customers", data.activeCustomers ?? 0],
    ["Active Providers", data.activeProviders ?? 0],
    ["Revenue Growth", data.revenueGrowth ?? 0],
    ["Booking Growth", data.bookingGrowth ?? 0],
    ["Avg Rating", data.avgRating ?? 0],
    ["Coupon Conversion", data.couponConversion ?? 0],
  ];

  const csvContent =
    rows.map(row => row.join(","))
        .join("\n");

  const blob = new Blob(
    [csvContent],
    {
      type:
        "text/csv;charset=utf-8;",
    }
  );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;

  link.download =
    `business-intelligence-${period}.csv`;

  link.click();

  URL.revokeObjectURL(url);
}
function exportExcel() {
  if (!data) return;

  const rows = [
    {
      Metric: "Revenue",
      Value: data.revenue ?? 0,
    },
    {
      Metric: "Bookings",
      Value: data.bookings ?? 0,
    },
    {
      Metric: "Active Customers",
      Value: data.activeCustomers ?? 0,
    },
    {
      Metric: "Active Providers",
      Value: data.activeProviders ?? 0,
    },
    {
      Metric: "Revenue Growth",
      Value: data.revenueGrowth ?? 0,
    },
    {
      Metric: "Booking Growth",
      Value: data.bookingGrowth ?? 0,
    },
    {
      Metric: "Avg Rating",
      Value: data.avgRating ?? 0,
    },
    {
      Metric: "Coupon Conversion",
      Value: data.couponConversion ?? 0,
    },
  ];

  const worksheet =
    XLSX.utils.json_to_sheet(rows);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Business Intelligence"
  );

  XLSX.writeFile(
    workbook,
    `business-intelligence-${period}.xlsx`
  );
}
return (

    <AdminLayout>
      <h1>
        📈 Business Intelligence
      </h1>
<div
  style={{
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "20px",
    marginBottom: "20px",
  }}
>
  {[
    ["7d", "📅 7 Days"],
    ["30d", "📅 30 Days"],
    ["90d", "📅 90 Days"],
    ["12m", "📅 12 Months"],
  ].map(([value, label]) => (
    <button
      key={value}
      onClick={() => setPeriod(value)}
      style={{
        padding: "8px 14px",
        borderRadius: "8px",
        border: "none",
        cursor: "pointer",
        fontWeight: "bold",
        background:
          period === value
            ? "#2563eb"
            : "#e5e7eb",
        color:
          period === value
            ? "#fff"
            : "#111827",
      }}
    >
      {label}
    </button>
  ))}
</div>
      <button
  onClick={exportCsv}
  style={{
    padding: "8px 14px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontWeight: "bold",
    background: "#16a34a",
    color: "#fff",
  }}
>
  📄 Export CSV
</button>
    <button
  onClick={exportExcel}
  style={{
    padding: "8px 14px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontWeight: "bold",
    background: "#2563eb",
    color: "#fff",
  }}
>
  📊 Export Excel
</button>  
   {(
  Number(data?.revenueGrowth) < 0 ||
  Number(data?.bookingGrowth) < 0
) && (
  <div
    style={{
      background: "#fef2f2",
      border: "1px solid #fecaca",
      color: "#b91c1c",
      padding: "15px",
      borderRadius: "8px",
      marginTop: "20px",
      marginBottom: "20px",
    }}
  >
    <strong>
  🔔 KPI Alerts & Notifications
</strong>

    {Number(data?.revenueGrowth) < 0 && (
      <div style={{ marginTop: "8px" }}>
        ⚠️ Revenue Growth:
        {" "}
        {Math.abs(
          Number(data?.revenueGrowth)
        )}
        % in meno rispetto al periodo precedente.
      </div>
    )}

    {Number(data?.bookingGrowth) < 0 && (
      <div style={{ marginTop: "8px" }}>
        ⚠️ Booking Growth:
        {" "}
        {Math.abs(
          Number(data?.bookingGrowth)
        )}
        % in meno rispetto al periodo precedente.
      </div>
    )}
  </div>
)}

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
  {data?.revenueGrowth === "new" ? (
  "🆕 Nuovo"
) : (
  <>
    {Number(data?.revenueGrowth) > 0
      ? "↑ "
      : Number(data?.revenueGrowth) < 0
      ? "↓ "
      : "→ "}

    {Number(data?.revenueGrowth) > 0
      ? "+"
      : ""}

    {data?.revenueGrowth ?? 0}%
  </>
)}
</p>

    <small>
  {data?.revenueGrowth === "new"
    ? "Primo periodo disponibile per il confronto"
    : Number(data?.revenueGrowth) > 0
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
 {data?.bookingGrowth === "new" ? (
  "🆕 Nuovo"
) : (
  <>
    {Number(data?.bookingGrowth) > 0
      ? "↑ "
      : Number(data?.bookingGrowth) < 0
      ? "↓ "
      : "→ "}

    {Number(data?.bookingGrowth) > 0
      ? "+"
      : ""}

    {data?.bookingGrowth ?? 0}%
  </>
)}
</p>

<small>
  {data?.bookingGrowth === "new"
    ? "Primo periodo disponibile per il confronto"
    : Number(data?.bookingGrowth) > 0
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
  <BarChart data={customersWithSpending}>
    <CartesianGrid strokeDasharray="3 3" />

   <XAxis
  dataKey="email"
  tick={{ fontSize: 12 }}
/>

    <YAxis />

    <Tooltip />

    <Bar
      dataKey="spent"
      fill="#3b82f6"
    />
  </BarChart>
</ResponsiveContainer>
</div>
</div>

<div
  style={{
    marginTop: "20px",
  }}
>
  <div style={cardStyle}>
    <h3>
      📈 Revenue Trend
    </h3>

    <ResponsiveContainer
      width="100%"
      height={300}
    >
      <LineChart
        data={data?.revenueTrend ?? []}
      >
        <CartesianGrid
          strokeDasharray="3 3"
        />

        <XAxis dataKey="day" />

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
</div>

</AdminLayout>
);
}