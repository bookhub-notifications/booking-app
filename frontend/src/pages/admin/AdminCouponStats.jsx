import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import { getCouponStats } from "../../api/admin";

export default function AdminCouponStats() {
  const [stats, setStats] = useState([]);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getCouponStats();

      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <AdminLayout>
      <h1
        style={{
          fontSize: "28px",
          fontWeight: "bold",
          marginBottom: "20px",
        }}
      >
        📊 Coupon Statistics
      </h1>

      <table
        style={{
          width: "100%",
          background: "#fff",
          padding: "20px",
        }}
      >
        <thead>
          <tr>
            <th>Coupon</th>
            <th>Utilizzi</th>
          </tr>
        </thead>

        <tbody>
          {stats.map((item) => (
            <tr key={item.coupon_code}>
              <td>{item.coupon_code}</td>
              <td>{item.utilizzi}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminLayout>
  );
}
