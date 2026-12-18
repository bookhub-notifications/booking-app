import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import { getGrowthAnalytics } from "../../api/admin";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
const periods = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "90 Days", value: "90d" },
  { label: "12 Months", value: "12m" },
];

const cardStyle = {
  background: "#fff",
  border: "1px solid #ddd",
  borderRadius: "8px",
  padding: "20px",
};

function GrowthCard({
  title,
  icon,
  metric,
  currency = false,
}) {
  if (!metric) {
    return (
      <div style={cardStyle}>
        <h3>{icon} {title}</h3>
        <p>Nessun dato disponibile</p>
      </div>
    );
  }

  const growth = metric.growth;
  const isNew = growth === "new";
  const growthNumber = Number(growth);

  const color = isNew
    ? "#2563eb"
    : growthNumber > 0
    ? "#16a34a"
    : growthNumber < 0
    ? "#dc2626"
    : "#6b7280";

  const formatValue = (value) => {
    const number = Number(value ?? 0);

    return currency
      ? `€${number.toFixed(2)}`
      : number.toLocaleString("it-IT");
  };

  const growthLabel = isNew
    ? "🆕 Nuovo"
    : `${growthNumber > 0 ? "↑ +" : growthNumber < 0 ? "↓ " : "→ "}${Number.isFinite(growthNumber) ? growthNumber : 0}%`;

  return (
    <div style={cardStyle}>
      <h3>{icon} {title}</h3>

      <p
        style={{
          fontSize: "28px",
          fontWeight: "bold",
          color,
          margin: "12px 0",
        }}
      >
        {growthLabel}
      </p>

      <div
        style={{
          fontSize: "14px",
          lineHeight: "1.8",
          color: "#374151",
        }}
      >
        <div>
          Periodo corrente:{" "}
          <strong>{formatValue(metric.current)}</strong>
        </div>

        <div>
          Periodo precedente:{" "}
          <strong>{formatValue(metric.previous)}</strong>
        </div>
      </div>

      {isNew && (
        <small
          style={{
            display: "block",
            marginTop: "10px",
            color: "#6b7280",
          }}
        >
          Nessuna attività nel periodo precedente.
        </small>
      )}
    </div>
  );
}

export default function AdminGrowthAnalytics() {
  const [period, setPeriod] = useState("30d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await getGrowthAnalytics(period);

        if (!ignore) {
          if (response?.success) {
            setData(response);
          } else {
            setError("Impossibile caricare Growth Analytics.");
          }
        }
      } catch (err) {
        console.error("Growth Analytics:", err);

        if (!ignore) {
          setError("Errore durante il caricamento dei dati.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, [period]);

  return (
    <AdminLayout>
      <h1 style={{ marginBottom: "20px" }}>
        📈 Growth Analytics
      </h1>

      {/* FILTRI TEMPORALI */}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "20px",
        }}
      >
        {periods.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setPeriod(item.value)}
            aria-pressed={period === item.value}
            style={{
              padding: "10px 16px",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              background:
                period === item.value
                  ? "#2563eb"
                  : "#e5e7eb",
              color:
                period === item.value
                  ? "#fff"
                  : "#111827",
              fontWeight: "bold",
            }}
          >
            📅 {item.label}
          </button>
        ))}
      </div>

      {loading && (
        <p role="status">Caricamento dati...</p>
      )}

      {error && (
        <p
          role="alert"
          style={{
            color: "#dc2626",
            fontWeight: "bold",
          }}
        >
          {error}
        </p>
      )}

      {/* GROWTH KPI */}

      {!loading && !error && data && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "20px",
            marginBottom: "20px",
          }}
        >
          <GrowthCard
            title="Revenue Growth"
            icon="💰"
            metric={data.revenue}
            currency
          />

          <GrowthCard
            title="Booking Growth"
            icon="📅"
            metric={data.bookings}
          />

          <GrowthCard
            title="Customer Growth"
            icon="👥"
            metric={data.customers}
          />

          <GrowthCard
            title="Provider Growth"
            icon="🏢"
            metric={data.providers}
          />
        </div>
      )}

  {/* GROWTH CHARTS GRID */}
<div
  style={{
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(min(100%, 480px), 1fr))",
    gap: "20px",
    alignItems: "start",
  }}
>
  {/* REVENUE & BOOKING TREND */}

  {!loading && !error && data && (

  <div
    style={{
      background: "#fff",
      border: "1px solid #ddd",
      borderRadius: "8px",
      padding: "20px",
      marginBottom: "20px",
    }}
  >
    <h3 style={{ marginBottom: "20px" }}>
      📈 Revenue & Booking Trend
    </h3>

    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data.revenueBookingTrend || []}
      >
        <CartesianGrid strokeDasharray="3 3" />

        <XAxis
          dataKey="day"
          minTickGap={20}
        />

        <YAxis
          yAxisId="revenue"
          orientation="left"
        />

        <YAxis
          yAxisId="bookings"
          orientation="right"
          allowDecimals={false}
        />

        <Tooltip
          formatter={(value, name) =>
            name === "Revenue"
              ? [`€${Number(value).toFixed(2)}`, name]
              : [value, name]
          }
        />

        <Legend />

        <Line
          yAxisId="revenue"
          type="monotone"
          dataKey="revenue"
          name="Revenue"
          stroke="#16a34a"
          strokeWidth={3}
          dot={false}
        />

        <Line
          yAxisId="bookings"
          type="monotone"
          dataKey="bookings"
          name="Bookings"
          stroke="#2563eb"
          strokeWidth={3}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
    )}
    {/* CUSTOMER & PROVIDER TREND */}

{!loading && !error && data && (
  <div
    style={{
      background: "#fff",
      border: "1px solid #ddd",
      borderRadius: "8px",
      padding: "20px",
      marginBottom: "20px",
    }}
  >
    <h3 style={{ marginBottom: "20px" }}>
      👥 Customer & Provider Trend
    </h3>

    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data.customerProviderTrend || []}
        margin={{
          top: 5,
          right: 20,
          left: 0,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />

        <XAxis
          dataKey="day"
          minTickGap={20}
        />

        <YAxis
          allowDecimals={false}
        />

        <Tooltip />

        <Legend />

        <Line
          type="monotone"
          dataKey="customers"
          name="Customers"
          stroke="#7c3aed"
          strokeWidth={3}
          dot={false}
        />

        <Line
          type="monotone"
          dataKey="providers"
          name="Providers"
          stroke="#f59e0b"
          strokeWidth={3}
          dot={false}
         />
         </LineChart>
       </ResponsiveContainer>
     </div>
      )}
   </div>
      {/* GROWTH SUMMARY */}

{!loading && !error && data && (
  <div
    style={{
      background: "#f8fafc",
      border: "1px solid #ddd",
      borderLeft: "5px solid #2563eb",
      borderRadius: "8px",
      padding: "24px",
      marginTop: "20px",
      marginBottom: "20px",
      lineHeight: "1.8",
    }}
  >
    <h3>📋 Growth Summary</h3>

    <p>
      💰 <strong>Revenue:</strong>{" "}
      €{Number(data.revenue?.current ?? 0).toFixed(2)}
      {" "}nel periodo selezionato.
    </p>

    <p>
      📅 <strong>Bookings:</strong>{" "}
      {data.bookings?.current ?? 0}
      {" "}prenotazioni confermate.
    </p>

    <p>
      👥 <strong>Customers:</strong>{" "}
      {data.customers?.current ?? 0}
      {" "}nuovi clienti registrati.
    </p>

    <p>
      🏢 <strong>Providers:</strong>{" "}
      {data.providers?.current ?? 0}
      {" "}nuovi provider registrati.
    </p>

    <hr
      style={{
        border: "none",
        borderTop: "1px solid #e5e7eb",
        margin: "16px 0",
      }}
    />

    <p>
      📈 <strong>Revenue Growth:</strong>{" "}
      {data.revenue?.growth === "new"
        ? "Nuova attività rispetto al periodo precedente"
        : `${data.revenue?.growth ?? 0}%`}
    </p>

    <p>
      📊 <strong>Booking Growth:</strong>{" "}
      {data.bookings?.growth === "new"
        ? "Nuova attività rispetto al periodo precedente"
        : `${data.bookings?.growth ?? 0}%`}
    </p>

    <p>
      👥 <strong>Customer Growth:</strong>{" "}
      {data.customers?.growth === "new"
        ? "Nuove registrazioni rispetto al periodo precedente"
        : `${data.customers?.growth ?? 0}%`}
    </p>

    <p>
      🏢 <strong>Provider Growth:</strong>{" "}
      {data.providers?.growth === "new"
        ? "Nuove registrazioni rispetto al periodo precedente"
        : `${data.providers?.growth ?? 0}%`}
    </p>
  </div>
  )}
   </AdminLayout>
   );
  }