import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import {
  getCoupons,
  createCoupon,
  deleteCoupon,
  toggleCoupon,
sendCouponEmail
} from "../../api/admin";
export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState("");
const [expiresAt, setExpiresAt] =
  useState("");
  useEffect(() => {
    loadCoupons();
  }, []);

  async function loadCoupons() {
    try {
      const data = await getCoupons();

      if (data.success) {
        setCoupons(data.coupons);
      }
    } catch (error) {
      console.error(error);
    }
  }
async function handleCreateCoupon() {
  try {
    const data = await createCoupon(
  code,
  Number(discount),
  expiresAt
);

    if (data.success) {
      setCode("");
      setDiscount("");
setExpiresAt("");
      loadCoupons();
    }
  } catch (error) {
    console.error(error);
    alert("Errore creazione coupon");
  }
}
 async function handleDeleteCoupon(id) {

  if (
    !window.confirm(
      "Sei sicuro di voler eliminare questo coupon?"
    )
  ) {
    return;
  }

  try {
    await deleteCoupon(id);

    loadCoupons();
  } catch (error) {
    console.error(error);
  }
}
async function handleToggleCoupon(
  id
) {
  try {
    await toggleCoupon(id);

    loadCoupons();
  } catch (error) {
    console.error(error);
  }
}
async function handleSendCoupon(
  coupon
) {
 const confirmed =
  window.confirm(
    `Inviare il coupon ${coupon.code} a tutti i clienti?`
  );

if (!confirmed) {
  return;
}
  try {
    const result =
      await sendCouponEmail(
        coupon.code,
        coupon.discount_percent
      );

    alert(
      `✅ Email inviate a ${result.sent} utenti`
    );
  } catch (error) {
    console.error(error);

    alert(
      "Errore durante l'invio del coupon"
    );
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
        🎟 Coupon Management
      </h1>

      <div
        style={{
          background: "#fff",
          padding: "20px",
          borderRadius: "12px",
          marginBottom: "20px",
        }}
      >
        <h3>Crea nuovo coupon</h3>

        <input
          type="text"
          placeholder="WELCOME10"
          value={code}
          onChange={(e) =>
            setCode(e.target.value.toUpperCase())
          }
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "10px",
            marginBottom: "10px",
          }}
        />

        <input
          type="number"
          placeholder="Percentuale sconto"
          value={discount}
          onChange={(e) =>
            setDiscount(e.target.value)
          }
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "10px",
          }}
        />
<input
  type="date"
  value={expiresAt}
  onChange={(e) =>
    setExpiresAt(e.target.value)
  }
  style={{
    width: "100%",
    padding: "10px",
    marginBottom: "10px",
  }}
/>
        <button
  onClick={handleCreateCoupon}
  style={{
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "10px 20px",
    borderRadius: "8px",
    cursor: "pointer",
  }}
>
  ➕ Crea Coupon
</button>
      </div>

      <div
        style={{
          background: "#fff",
          padding: "20px",
          borderRadius: "12px",
        }}
      >
        <h3>Coupon esistenti</h3>

        <table
          style={{
            width: "100%",
            marginTop: "15px",
          }}
        >
          <thead>
            <tr>
              <th>Codice</th>
<th>Sconto</th>
<th>Scadenza</th>
<th>Stato</th>
<th>Azioni</th>
            </tr>
          </thead>

          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon.id}>
                <td>{coupon.code}</td>

                <td>
                  {coupon.discount_percent}%
                </td>
<td>
  {coupon.expires_at
    ? new Date(
        coupon.expires_at
      ).toLocaleDateString("it-IT")
    : "Nessuna"}
</td>
                
<td>
  {coupon.active
    ? "✅ Attivo"
    : "❌ Disattivato"}
</td>

<td
  style={{
    display: "flex",
    gap: "10px",
  }}
>
  <button
    onClick={() =>
      handleToggleCoupon(
        coupon.id
      )
    }
    style={{
      background:
        coupon.active
          ? "#f59e0b"
          : "#16a34a",
      color: "#fff",
      border: "none",
      padding: "6px 12px",
      borderRadius: "6px",
      cursor: "pointer",
    }}
  >
    {coupon.active
      ? "⏸ Disattiva"
      : "▶ Attiva"}
  </button>
<button
  onClick={() =>
    handleSendCoupon(coupon)
  }
  style={{
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "6px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  }}
>
  📧 Invia
</button>
  <button
    onClick={() =>
      handleDeleteCoupon(
        coupon.id
      )
    }
    style={{
      background: "#dc2626",
      color: "#fff",
      border: "none",
      padding: "6px 12px",
      borderRadius: "6px",
      cursor: "pointer",
    }}
  >
    🗑 Elimina
  </button>
</td>
   </tr>
     ))}
    </tbody>
     </table>
    </div>
    </AdminLayout>
  );
}           