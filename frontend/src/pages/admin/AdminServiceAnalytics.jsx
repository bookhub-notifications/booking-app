import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import { getServiceAnalytics } from "../../api/admin";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function AdminServiceAnalytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const response =
        await getServiceAnalytics();

      setData(response);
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

  const topServices =
    (data?.topServices ?? []).filter(
      (service) =>
        Number(service.bookings) > 0
    );

  const mostBookedService =
    topServices.length > 0
      ? topServices[0]
      : null;

  return (
    <AdminLayout>
      <h1
        style={{
          marginBottom: "20px",
        }}
      >
        🛠️ Services Analytics
      </h1>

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
          <h3>🛠️ Total Services</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            {data?.totalServices ?? 0}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>📅 Total Bookings</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            {data?.totalBookings ?? 0}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>💰 Service Revenue</h3>

          <p
            style={{
              fontSize: "32px",
              fontWeight: "bold",
            }}
          >
            €
            {Number(
              data?.totalRevenue ?? 0
            ).toFixed(2)}
          </p>
        </div>

        <div style={cardStyle}>
          <h3>🏆 Most Booked Service</h3>

          <p
            style={{
              fontSize: "22px",
              fontWeight: "bold",
            }}
          >
            {mostBookedService?.title ??
              "-"}
          </p>

          <small>
            {mostBookedService?.bookings ??
              0}{" "}
            booking
          </small>
        </div>
      </div>

      <div style={cardStyle}>
        <h3>
          🛠️ Services Ranking
        </h3>

        <small
          style={{
            color: "#6b7280",
            display: "block",
            marginBottom: "10px",
          }}
        >
          Top 5 servizi per
          prenotazioni
        </small>

        {topServices.length === 0 ? (
          <p>
            Nessun dato disponibile
          </p>
        ) : (
          topServices
            .slice(0, 5)
            .map(
              (service, index) => (
                <div
                  key={service.title}
                  style={{
                    display: "flex",
                    justifyContent:
                      "space-between",
                    padding: "10px 0",
                    borderBottom:
                      "1px solid #eee",
                  }}
                >
               <span
  style={{
    color:
      index === 0
        ? "#16a34a"
        : "inherit",
    fontWeight:
      index === 0
        ? "bold"
        : "normal",
  }}
>
  {index === 0
    ? "🥇"
    : index === 1
    ? "🥈"
    : index === 2
    ? "🥉"
    : `#${index + 1}`}

  {" "}
  {service.title}
</span>
                  <strong>
                    {
                      service.bookings
                    }{" "}
                    booking
                  </strong>
                </div>
              )
            )
        )}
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
    <h3>📊 Bookings by Service</h3>

    <ResponsiveContainer
      width="100%"
      height={300}
    >
      <BarChart
        data={topServices}
      >
        <CartesianGrid
          strokeDasharray="3 3"
        />

        <XAxis
          dataKey="title"
        />

        <YAxis />

        <Tooltip />

        <Bar
          dataKey="bookings"
          fill="#2563eb"
        />
      </BarChart>
    </ResponsiveContainer>
  </div>

  <div style={cardStyle}>
    <h3>💰 Revenue by Service</h3>

    <ResponsiveContainer
      width="100%"
      height={300}
    >
      <BarChart
        data={topServices}
      >
        <CartesianGrid
          strokeDasharray="3 3"
        />

        <XAxis
          dataKey="title"
        />

        <YAxis />

        <Tooltip
  formatter={(value) => [
    `€${value}`,
    "Revenue",
  ]}
/>

        <Bar
          dataKey="revenue"
          fill="#16a34a"
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
</div>
</AdminLayout>
  );
}