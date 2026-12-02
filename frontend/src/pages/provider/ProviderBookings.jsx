import { useEffect, useState } from "react";
import {
  getProviderBookings,
  completeBooking,
} from "../../api/provider";
import Layout from "../../components/Layout";

export default function ProviderBookings() {
  const [bookings, setBookings] = useState([]);
async function handleComplete(id) {
  try {
    await completeBooking(id);

    setBookings((prev) =>
      prev.map((booking) =>
        booking.id === id
          ? {
              ...booking,
              status: "completed",
            }
          : booking
      )
    );
  } catch (error) {
    console.error(error);
  }
}
  useEffect(() => {
    getProviderBookings()
      .then((res) => {
        setBookings(res.data);
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);

  return (
    <Layout>
      <h2 className="text-xl font-bold mb-4">
        Prenotazioni Ricevute
      </h2>

      {bookings.length === 0 && (
        <div className="p-4 bg-white rounded shadow">
          Nessuna prenotazione ricevuta
        </div>
      )}

      {bookings.map((booking) => (
        <div
          key={booking.id}
          className="p-5 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 mb-4"
        >
          <h3 className="text-2xl font-bold text-slate-800 mb-2">
            🏠 {booking.service_title}
          </h3>

          <hr className="mb-4 border-gray-200" />

          <p className="mb-2">
            👤 Cliente: {booking.customer_email}
          </p>

          <p className="mb-2">
            📅 Data:{" "}
            {new Date(
              booking.slot_date
            ).toLocaleDateString("it-IT")}
          </p>

          <p className="mb-3">
            🕒 Orario: {booking.start_time} - {booking.end_time}
          </p>

   {booking.status === "confirmed" ? (
  <div className="flex flex-col gap-3">
    <span className="inline-flex w-fit items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-green-100 text-green-800 border border-green-200">
      ✅ Confermata
    </span>

    <button
      onClick={() =>
        handleComplete(booking.id)
      }
      className="w-fit bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition"
    >
      ✅ Completa Servizio
    </button>
  </div>
) : booking.status === "completed" ? (
  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-blue-100 text-blue-800 border border-blue-200">
    🎉 Completata
  </span>
) : (
  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-red-100 text-red-800 border border-red-200">
    ❌ Annullata
  </span>
)}       
</div>
  ))}
  </Layout>
  );
}