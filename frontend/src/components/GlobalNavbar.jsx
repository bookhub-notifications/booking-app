import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getNotifications,
  markNotificationAsRead,
} from "../api/provider";
import { useTheme } from "../context/ThemeContext";
import { io } from "socket.io-client";
import { API_BASE_URL } from "../config/api";
import toast from "react-hot-toast";
export default function GlobalNavbar() {
  const role = localStorage.getItem("role");
  const navigate = useNavigate();

  const { theme, toggleTheme } =
    useTheme();
  const [notifications, setNotifications] =
    useState([]);

  const [showNotifications, setShowNotifications] =
    useState(false);
const socketRef = useRef(null);
 useEffect(() => {
  loadNotifications();
}, []);

useEffect(() => {
  const userId =
    localStorage.getItem("userId");

  if (!userId) return;
  const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, "");

socketRef.current = io(SOCKET_URL);

socketRef.current.on("connect", () => {
  socketRef.current.emit("join", Number(userId));
});

 socketRef.current.on(
  "new-message",
  (message) => {
    toast.success(
      `💬 ${message.message}`
    );
  }
);


  return () => {
    socketRef.current?.disconnect();
  };
}, []);
  const loadNotifications = async () => {
    try {
      const res =
        await getNotifications();

      setNotifications(
        res.data || []
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleNotificationClick =
  async (notification) => {
    try {
      await markNotificationAsRead(
        notification.id
      );

      setNotifications((prev) =>
        prev.filter(
          (n) => n.id !== notification.id
        )
      );

      if (
        notification.message?.includes(
          "Lascia una recensione"
        )
      ) {
        navigate("/customer/bookings");
      }
    } catch (error) {
      console.error(error);
    }
  };
const handleReadAll =
  async () => {
    try {
      await fetch(
        `${API_BASE_URL}/provider/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          is_read: true,
        }))
      );

    } catch (error) {
      console.error(error);
    }
  };

const unreadCount =
  notifications.filter(
    (notification) =>
      !notification.is_read
  ).length;

  return (
    <div
      className="
        w-full
        bg-white
        dark:bg-slate-800
        dark:text-white
        shadow
        p-4
        flex
        justify-between
        items-center
      "
    >
      <h1 className="text-2xl font-bold capitalize">
        {role} Dashboard
      </h1>

      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="
            border
            px-3
            py-2
            rounded
            dark:border-slate-600
          "
        >
          {theme === "dark"
            ? "☀️"
            : "🌙"}
        </button>

        <div className="relative">
          <button
            className="text-2xl"
            onClick={() =>
              setShowNotifications(
                !showNotifications
              )
            }
          >
            🔔
          </button>

          {unreadCount > 0 && (
            <span
              className="
                absolute
                -top-2
                -right-2
                bg-red-600
                text-white
                text-xs
                px-2
                py-1
                rounded-full
              "
            >
              {unreadCount}
            </span>
          )}

          {showNotifications && (
            <div
              className="
                absolute
                right-0
                mt-3
                w-96
                bg-white
                dark:bg-slate-800
                dark:text-white
                border
                dark:border-slate-700
                shadow-lg
                rounded-lg
                z-50
                max-h-96
                overflow-y-auto
              "
            >
              <div className="p-3 border-b dark:border-slate-700 flex justify-between items-center">
  <span className="font-bold">
    🔔 Notifiche
  </span>

  <button
    onClick={handleReadAll}
    className="text-blue-600 text-sm hover:underline"
  >
    ✓ Segna tutte come lette
  </button>
</div>

              {notifications.length === 0 ? (
                <div className="p-4 text-gray-500">
                  Nessuna notifica
                </div>
              ) : (
                notifications.map(
                  (notification) => (
                    <div
                      key={notification.id}
                      onClick={() =>
  handleNotificationClick(
    notification
  )
}
                      className="
                        p-4
                        border-b
                        dark:border-slate-700
                        hover:bg-gray-50
                        dark:hover:bg-slate-700
                        cursor-pointer
                      "
                    >
                      <p className="font-semibold">
                        {notification.title}
                      </p>

                      <p
                        className="
                          text-sm
                          text-gray-600
                          dark:text-gray-300
                          mt-1
                        "
                      >
                        {
                          notification.message
                        }
                      </p>
                    </div>
                  )
                )
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => {
            localStorage.clear();
            window.location.href =
              "/login";
          }}
          className="
            bg-red-600
            text-white
            px-4
            py-2
            rounded
          "
        >
          Logout
        </button>
      </div>
    </div>
  );
}