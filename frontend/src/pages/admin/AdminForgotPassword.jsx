import { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../config/api";

export default function AdminForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      await axios.post(
        `${API_BASE_URL}/admin/auth/forgot-password`,
        { email }
      );

      setMessage(
        "Se l'account esiste, riceverai un link di recupero."
      );
    } catch (err) {
      if (err.response?.status === 429) {
        setError(
          "Troppe richieste. Riprova più tardi."
        );
      } else {
        setError(
          "Impossibile elaborare la richiesta. Riprova."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-8 rounded shadow w-full max-w-md"
      >
        <h1 className="text-2xl font-bold mb-6">
          Recupero password Admin
        </h1>

        <input
          type="email"
          placeholder="Email amministratore"
          aria-label="Email amministratore"
          required
          autoComplete="email"
          className="w-full border p-3 mb-4 rounded"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-red-600 text-white p-3 rounded disabled:opacity-50"
        >
          {loading ? "Invio in corso..." : "Invia link di recupero"}
        </button>

        {message && (
          <p className="text-green-700 mt-4" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="text-red-600 mt-4" role="alert">
            {error}
          </p>
        )}

        <Link
          to="/admin/login"
          className="block mt-5 text-center text-blue-600 hover:underline"
        >
          Torna al login Admin
        </Link>
      </form>
    </div>
  );
}