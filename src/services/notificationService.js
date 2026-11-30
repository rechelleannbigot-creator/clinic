import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Subscribe to real-time notifications for a student
 * @param {string} studentId - The Firebase UID of the student
 * @param {function} callback - Called with the notifications array when data changes
 * @param {function} [onError] - Called if the listener fails (for example, permission denied)
 * @returns {function} Unsubscribe function
 */
export const subscribeToNotifications = (studentId, callback, onError) => {
  const q = query(
    collection(db, "notifications"),
    where("studentId", "==", studentId),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(q, (snapshot) => {
    const notifications = [];
    snapshot.forEach((doc) => {
      notifications.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    callback(notifications);
  }, onError);
};

/**
 * Fetch notifications for a student (non-real-time)
 * @param {string} studentId - The Firebase UID of the student
 * @returns {Promise<Array>} Array of notifications
 */
export const fetchNotifications = async (studentId) => {
  const q = query(
    collection(db, "notifications"),
    where("studentId", "==", studentId),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  const notifications = [];
  snapshot.forEach((doc) => {
    notifications.push({
      id: doc.id,
      ...doc.data(),
    });
  });
  return notifications;
};

/**
 * Mark a notification as read
 * @param {string} notificationId - The notification ID
 * @returns {Promise<void>}
 */
export const markNotificationAsRead = async (notificationId) => {
  const notifRef = doc(db, "notifications", notificationId);
  await updateDoc(notifRef, {
    isRead: true,
    readAt: Timestamp.now(),
  });
};

/**
 * Mark all notifications as read for a student
 * @param {string} studentId - The Firebase UID of the student
 * @returns {Promise<void>}
 */
export const markAllNotificationsAsRead = async (studentId) => {
  const q = query(
    collection(db, "notifications"),
    where("studentId", "==", studentId),
    where("isRead", "==", false)
  );

  const snapshot = await getDocs(q);
  const batch = writeBatch(db);

  snapshot.forEach((doc) => {
    batch.update(doc.ref, {
      isRead: true,
      readAt: Timestamp.now(),
    });
  });

  await batch.commit();
};

/**
 * Delete a notification
 * @param {string} notificationId - The notification ID
 * @returns {Promise<void>}
 */
export const deleteNotification = async (notificationId) => {
  await deleteDoc(doc(db, "notifications", notificationId));
};

/**
 * Delete multiple notifications
 * @param {string[]} notificationIds - Array of notification IDs
 * @returns {Promise<void>}
 */
export const deleteNotifications = async (notificationIds) => {
  const batch = writeBatch(db);

  notificationIds.forEach((id) => {
    batch.delete(doc(db, "notifications", id));
  });

  await batch.commit();
};

/**
 * Get the count of unread notifications for a student
 * @param {string} studentId - The Firebase UID of the student
 * @returns {Promise<number>} Count of unread notifications
 */
export const getUnreadNotificationCount = async (studentId) => {
  const q = query(
    collection(db, "notifications"),
    where("studentId", "==", studentId),
    where("isRead", "==", false)
  );

  const snapshot = await getDocs(q);
  return snapshot.size;
};

/**
 * Map notification type to category for UI display
 * @param {string} type - The notification type
 * @returns {string} The category
 */
export const getNotificationCategory = (type) => {
  const categoryMap = {
    announcement: "Announcements",
    medical_update: "Medical Updates",
    consultation_reminder: "Consultation Reminders",
    clinic_update: "Clinic Updates",
    health_reminder: "Health Reminders",
  };

  return categoryMap[type] || "Announcements";
};

/**
 * Get notification icon based on type
 * @param {string} type - The notification type
 * @returns {string} The icon name
 */
export const getNotificationIcon = (type) => {
  const iconMap = {
    announcement: "Info",
    medical_update: "FileText",
    consultation_reminder: "CalendarCheck",
    clinic_update: "Building",
    health_reminder: "Heart",
  };

  return iconMap[type] || "Bell";
};
