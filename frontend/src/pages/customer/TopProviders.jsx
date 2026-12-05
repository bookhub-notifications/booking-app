import { useEffect, useState } from "react";
import { getTopProviders } from "../../api/customer";
import Layout from "../../components/Layout";

export default function TopProviders() {
  const [providers, setProviders] = useState([]);

  useEffect(() => {
    getTopProviders()
      .then((res) => {
        setProviders(res.data);
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);

  return (
    <Layout>
      <h2 className="text-3xl font-bold mb-6">
        🏆 Top Providers
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {providers.map((provider, index) => (
          <div
            key={provider.id}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="text-3xl mb-3">
              {index === 0
                ? "🥇"
                : index === 1
                ? "🥈"
                : index === 2
                ? "🥉"
                : "🏅"}
            </div>

            <h3 className="text-xl font-bold">
              {provider.name}
            </h3>

            <p className="text-gray-500 mt-1">
              📍 {provider.city || "Località non disponibile"}
            </p>

            <p className="text-yellow-600 font-semibold mt-3">
              ⭐ {provider.average_rating}
            </p>

            <p className="text-gray-600">
              📝 {provider.total_reviews} recensioni
            </p>

            <div className="flex flex-wrap gap-2 mt-3">
              <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">
                🏅 Top Provider
              </span>

              {Number(provider.total_reviews) >= 5 && (
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                  ✅ Esperto
                </span>
              )}

              {Number(provider.total_reviews) >= 10 && (
                <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-bold">
                  👑 Elite
                </span>
              )}

              {Number(provider.average_rating) >= 4.8 &&
                Number(provider.total_reviews) >= 5 && (
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
                    🔥 Affidabile
                  </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}