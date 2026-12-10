import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from "react";

import { useAuth } from "./AuthContext";
import { supabase } from "../lib/supabase";
import {
  getAppointmentStatsApi,
  getPaymentsApi
} from "../api/appointments";

const NotificationContext = createContext(null);

const EMPTY_COUNTS = {
  calendar: 0,
  payments: 0,
  users: 0,
  inbox: 0
};

export function NotificationProvider({ children }) {
  const { permissions = {} } = useAuth();

  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const canCalendar =
    permissions.calendar?.includes("view") || false;

  const canPayments =
    permissions.payments?.includes("view") || false;

  const canUsers =
    permissions.users?.includes("view") || false;

  const canInbox =
    permissions.inbox?.includes("view") || false;

  const refreshNotifications = useCallback(async () => {
    try {
      const currentUser = JSON.parse(
        localStorage.getItem("user") || "null"
      );

      if (!currentUser?.id) {
        setCounts(EMPTY_COUNTS);
        return;
      }

      const nextCounts = { ...EMPTY_COUNTS };

      const tasks = [];

      // CALENDAR NOTIFICATIONS
if (canCalendar) {
  tasks.push(
    (async () => {
      const response =
        await getAppointmentStatsApi("All", "All");

      if (!response.success) {
        throw new Error(
          "Unable to load appointment counts"
        );
      }

      nextCounts.calendar =
        Number(response.stats?.pendingVerification || 0);
    })()
  );
}

// PAYMENT NOTIFICATIONS
if (canPayments) {
  tasks.push(
    (async () => {
      const response = await getPaymentsApi();

      if (
        !response.success ||
        !Array.isArray(response.payments)
      ) {
        throw new Error(
          "Unable to load payment counts"
        );
      }

      nextCounts.payments =
        response.payments.filter(payment => {
          const paymentStatus =
            String(payment.payment_status || "")
              .trim()
              .toLowerCase();

          const appointmentStatus =
            String(payment.status || "")
              .trim()
              .toLowerCase();

          return (
            paymentStatus === "pending" &&
            ![
              "cancelled",
              "rejected",
              "no_show",
              "noshow"
            ].includes(appointmentStatus)
          );
        }).length;
    })()
  );
}

      if (canUsers) {
        tasks.push(
          (async () => {
            const { count, error } = await supabase
              .from("dentist_leave_requests")
              .select("id", {
                count: "exact",
                head: true
              })
              .eq("status", "pending");

            if (error) throw error;

            nextCounts.users = count || 0;
          })()
        );
      }

      if (canInbox) {
        tasks.push(
          (async () => {
            const { count, error } = await supabase
              .from("messages")
              .select("id", {
                count: "exact",
                head: true
              })
              .eq("receiver_id", currentUser.id)
              .eq("read", false)
              .or("deleted_by_receiver.is.null,deleted_by_receiver.eq.false")
              .or("deleted_for_everyone.is.null,deleted_for_everyone.eq.false");

            if (error) throw error;

            nextCounts.inbox = count || 0;
          })()
        );
      }

      await Promise.all(tasks);

      setCounts(nextCounts);
      setError(false);
    } catch (err) {
      console.error("Notification refresh failed:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [
    canCalendar,
    canPayments,
    canUsers,
    canInbox
  ]);

  // Automatic notification refresh every 15 seconds
useEffect(() => {
  refreshNotifications();

  const interval = setInterval(
    refreshNotifications,
    15000
  );

  window.addEventListener(
    "focus",
    refreshNotifications
  );

  return () => {
    clearInterval(interval);

    window.removeEventListener(
      "focus",
      refreshNotifications
    );
  };
}, [refreshNotifications]);

// Real-time incoming message notifications
useEffect(() => {
  if (!canInbox) return;

  const currentUser = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  if (!currentUser?.id) return;

  const channel = supabase
    .channel(`inbox-notifications-${currentUser.id}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "messages",
        filter: `receiver_id=eq.${currentUser.id}`
      },
      () => {
        refreshNotifications();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [canInbox, refreshNotifications]);

  const visibleCounts = {
    calendar: canCalendar ? counts.calendar : 0,
    payments: canPayments ? counts.payments : 0,
    users: canUsers ? counts.users : 0,
    inbox: canInbox ? counts.inbox : 0
  };

  const total =
  visibleCounts.calendar +
  visibleCounts.payments +
  visibleCounts.users +
  visibleCounts.inbox;

  return (
    <NotificationContext.Provider
      value={{
        counts: visibleCounts,
        total,
        loading,
        error,
        refreshNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider"
    );
  }

  return context;
}