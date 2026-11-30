import { useEffect, useState } from "react";
import { subscribeToNotifications } from "../services/notificationService";

// Live notifications for one student; state is keyed by uid so a stale account never shows.
export function useNotifications(uid) {
  const [state, setState] = useState({ uid: null, notifications: [], error: "" });

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToNotifications(
      uid,
      (notifications) => setState({ uid, notifications, error: "" }),
      () => setState({ uid, notifications: [], error: "Unable to load your notifications. Please try again later." })
    );
  }, [uid]);

  const ready = Boolean(uid) && state.uid === uid;
  return {
    notifications: ready ? state.notifications : [],
    loading: Boolean(uid) && !ready,
    error: ready ? state.error : "",
  };
}

export const notificationDate = (notification) => {
  const value = notification.createdAt;
  const date = value?.toDate ? value.toDate() : new Date(value || NaN);
  return Number.isNaN(date.getTime()) ? null : date;
};
