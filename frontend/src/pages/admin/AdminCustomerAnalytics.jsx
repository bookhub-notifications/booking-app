import { useEffect, useState } from "react";

import AdminLayout from "../../components/admin/AdminLayout";

import {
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
export default function AdminCustomerAnalytics() {
  const [customers, setCustomers] =
    useState([]);
const totalCustomers =
  customers.length;

const totalBookings =
  customers.reduce(
    (sum, customer) =>
      sum + Number(customer.bookings),
    0
  );

const totalSpent =
  customers.reduce(
    (sum, customer) =>
      sum + Number(customer.spent),
    0
  );

const topCustomer =
  customers.length > 0
    ? customers[0]
    : null;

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
const customersWithBookings =
  customers.filter(
    (customer) =>
      Number(customer.bookings) > 0
  );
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
      await getCustomerAnalytics();

    console.log(
      "CUSTOMER ANALYTICS:",
      data
    );

    if (data.success) {
      setCustomers(
        data.customers
      );
    }
  } catch (error) {
    console.error(error);
  }
}

  return (
    <AdminLayout>
      <h1>
        👥 Customer Analytics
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
    <h3>👥 Clienti Totali</h3>
    <p>{totalCustomers}</p>
  </div>

  <div style={cardStyle}>
    <h3>📅 Prenotazioni Totali</h3>
    <p>{totalBookings}</p>
  </div>

  <div style={cardStyle}>
    <h3>💰 Spesa Totale</h3>
    <p>€{totalSpent.toFixed(2)}</p>
  </div>

  <div style={cardStyle}>
    <h3>🏆 Top Customer</h3>
    <p>
      {topCustomer?.email ??
        "Nessuno"}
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
    💰 Spesa per Cliente
  </h3>

  <ResponsiveContainer
    width="100%"
    height={350}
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

<table
  style={{
    width: "100%",
    marginTop: "20px",
    background: "#fff",
  }}
>
        <thead>
          <tr>
  <th>Cliente</th>
  <th>Prenotazioni</th>
  <th>Spesa Totale</th>
  <th>Quota Spesa</th>
</tr>
        </thead>

        <tbody>
  {customersWithBookings.map((customer) => {
    const spendingShare =
      totalSpent > 0
        ? (
            (Number(customer.spent) /
              totalSpent) *
            100
          ).toFixed(2)
        : 0;

    return (
      <tr key={customer.id}>
        <td>
          {customer.email}
        </td>

        <td>
          {customer.bookings}
        </td>

        <td>
          €
          {Number(
            customer.spent
          ).toFixed(2)}
        </td>

        <td>
          {spendingShare}%
        </td>
      </tr>
    );
  })}
</tbody>
</table>
</AdminLayout>
);
}