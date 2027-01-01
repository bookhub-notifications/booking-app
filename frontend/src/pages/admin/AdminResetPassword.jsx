import { useState } from "react";
import axios from "axios";
import { Link, useSearchParams } from "react-router-dom";
import { API_BASE_URL } from "../../config/api";

export default function AdminResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!/^[a-f0-9]{64}$/.test(token)) {
      setError("Link di recupero non valido.");
      return;
    }

    if (password.length < 8) {
      setError("La password deve contenere almeno 8 caratteri.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Le password non coincidono.");
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        `${API_BASE_URL}/admin/auth/reset-password`,
        {
          token,
          newPassword: password,
        }
      );

      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
      setMessage("Password Admin aggiornata con successo.");
    } catch (err) {
      if (err.response?.status === 429) {
        setError("Troppe richieste. Riprova più tardi.");
      } else if (err.response?.status === 400) {
        setError("Link non valido o scaduto, oppure richiesta non valida.");
      } else {
        setError("Impossibile aggiornare la password. Riprova.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="bg-white p-8 rounded shadow w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6">
          Reimposta password Admin
        </h1>

        {completed ? (
          <p className="text-green-700 mb-4" role="status">
            {message}
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <input
              type="password"
              placeholder="Nuova password"
              aria-label="Nuova password"
              autoComplete="new-password"
              required
              minLength={8}
              className="w-full border p-3 mb-3 rounded"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="Conferma password"
              aria-label="Conferma password"
              autoComplete="new-password"
              required
              minLength={8}
              className="w-full border p-3 mb-4 rounded"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 text-white p-3 rounded disabled:opacity-50"
            >
              {loading ? "Aggiornamento..." : "Aggiorna password"}
            </button>

            {error && (
              <p className="text-red-600 mt-4" role="alert">
                {error}
              </p>
            )}
          </form>
        )}

        <Link
          to="/admin/login"
          className="block mt-5 text-center text-blue-600 hover:underline"
        >
          Torna al login Admin
        </Link>
      </div>
    </div>
  );
}