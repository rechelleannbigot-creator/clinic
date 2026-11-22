import {
  collection,
  addDoc,
  updateDoc,
  doc,
  Timestamp,
  query,
  where,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Create a notification for a single student
 * @param {Object} notificationData - Notification details
 * @returns {Promise<string>} ID of created notification
 */
export const createStudentNotification = async (notificationData) => {
  const {
    studentId,
    title,
    message,
    type,
    category,
  } = notificationData;

  // Validate required fields
  if (!studentId || !title || !message || !type) {
    throw new Error("Missing required notification fields");
  }

  const docRef = await addDoc(collection(db, "notifications"), {
    studentId,
    title,
    message,
    type,
    category: category || getCategoryFromType(type),
    isRead: false,
    createdAt: Timestamp.now(),
  });

  return docRef.id;
};

/**
 * Create notifications for multiple students
 * @param {string[]} studentIds - Array of student UIDs
 * @param {Object} notificationTemplate - Notification template
 * @returns {Promise<string[]>} Array of created notification IDs
 */
export const createBulkNotifications = async (studentIds, notificationTemplate) => {
  const {
    title,
    message,
    type,
    category,
  } = notificationTemplate;

  if (!title || !message || !type || studentIds.length === 0) {
    throw new Error("Invalid notification template or student list");
  }

  const batch = writeBatch(db);
  const notificationIds = [];

  studentIds.forEach((studentId) => {
    const docRef = doc(collection(db, "notifications"));
    batch.set(docRef, {
      studentId,
      title,
      message,
      type,
      category: category || getCategoryFromType(type),
      isRead: false,
      createdAt: Timestamp.now(),
    });
    notificationIds.push(docRef.id);
  });

  await batch.commit();
  return notificationIds;
};

/**
 * Create announcement notification for all students
 * @param {Object} announcementData - Announcement details
 * @returns {Promise<string[]>} Array of created notification IDs
 */
export const createAnnouncementNotification = async (announcementData) => {
  const {
    title,
    message,
  } = announcementData;

  if (!title || !message) {
    throw new Error("Missing announcement title or message");
  }

  // Get all student UIDs
  const studentsQuery = query(
    collection(db, "users"),
    where("role", "==", "student")
  );

  const studentsSnapshot = await getDocs(studentsQuery);
  const studentIds = studentsSnapshot.docs.map((doc) => doc.data().uid);

  if (studentIds.length === 0) {
    console.warn("No students found in database");
    return [];
  }

  return createBulkNotifications(studentIds, {
    title,
    message,
    type: "announcement",
    category: "Announcements",
  });
};

/**
 * Create medical update notification
 * @param {string} studentId - Student UID
 * @param {Object} updateData - Medical update details
 * @returns {Promise<string>} ID of created notification
 */
export const createMedicalUpdateNotification = async (studentId, updateData) => {
  const {
    title = "Medical Profile Updated",
    message,
  } = updateData;

  if (!message) {
    throw new Error("Medical update message is required");
  }

  return createStudentNotification({
    studentId,
    title,
    message,
    type: "medical_update",
    category: "Medical Updates",
  });
};

/**
 * Create consultation reminder notification
 * @param {string} studentId - Student UID
 * @param {Object} reminderData - Reminder details
 * @returns {Promise<string>} ID of created notification
 */
export const createConsultationReminderNotification = async (studentId, reminderData) => {
  const {
    title,
    message,
  } = reminderData;

  if (!title || !message) {
    throw new Error("Consultation reminder requires title and message");
  }

  return createStudentNotification({
    studentId,
    title,
    message,
    type: "consultation_reminder",
    category: "Consultation Reminders",
  });
};

/**
 * Create clinic update notification
 * @param {string|string[]} studentIds - Array of student UIDs or single ID
 * @param {Object} updateData - Clinic update details
 * @returns {Promise<string[]>} Array of created notification IDs
 */
export const createClinicUpdateNotification = async (studentIds, updateData) => {
  const {
    title,
    message,
  } = updateData;

  if (!title || !message) {
    throw new Error("Clinic update requires title and message");
  }

  if (Array.isArray(studentIds)) {
    return createBulkNotifications(studentIds, {
      title,
      message,
      type: "clinic_update",
      category: "Clinic Updates",
    });
  } else {
    return [await createStudentNotification({
      studentId: studentIds,
      title,
      message,
      type: "clinic_update",
      category: "Clinic Updates",
    })];
  }
};

/**
 * Create health reminder notification
 * @param {string|string[]} studentIds - Array of student UIDs or single ID
 * @param {Object} reminderData - Reminder details
 * @returns {Promise<string[]>} Array of created notification IDs
 */
export const createHealthReminderNotification = async (studentIds, reminderData) => {
  const {
    title,
    message,
  } = reminderData;

  if (!title || !message) {
    throw new Error("Health reminder requires title and message");
  }

  if (Array.isArray(studentIds)) {
    return createBulkNotifications(studentIds, {
      title,
      message,
      type: "health_reminder",
      category: "Health Reminders",
    });
  } else {
    return [await createStudentNotification({
      studentId: studentIds,
      title,
      message,
      type: "health_reminder",
      category: "Health Reminders",
    })];
  }
};

/**
 * Map notification type to category
 * @param {string} type - Notification type
 * @returns {string} Category name
 */
function getCategoryFromType(type) {
  const categoryMap = {
    announcement: "Announcements",
    medical_update: "Medical Updates",
    consultation_reminder: "Consultation Reminders",
    clinic_update: "Clinic Updates",
    health_reminder: "Health Reminders",
  };
  return categoryMap[type] || "General";
}

/**
 * Get all students for bulk notifications
 * @returns {Promise<Array>} Array of student objects
 */
export const getAllStudents = async () => {
  const studentsQuery = query(
    collection(db, "users"),
    where("role", "==", "student")
  );

  const snapshot = await getDocs(studentsQuery);
  return snapshot.docs.map((doc) => ({
    uid: doc.data().uid,
    email: doc.data().email,
    name: doc.data().name,
    id: doc.id,
  }));
};

/**
 * Get student by ID
 * @param {string} studentId - Student UID
 * @returns {Promise<Object>} Student data
 */
export const getStudentById = async (studentId) => {
  const studentsQuery = query(
    collection(db, "users"),
    where("uid", "==", studentId)
  );

  const snapshot = await getDocs(studentsQuery);
  if (snapshot.empty) {
    throw new Error(`Student with UID ${studentId} not found`);
  }

  return snapshot.docs[0].data();
};

/**
 * Update notification content (admin only)
 * @param {string} notificationId - Notification ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<void>}
 */
export const updateNotification = async (notificationId, updates) => {
  const allowedFields = ["title", "message"];
  const filteredUpdates = {};

  Object.keys(updates).forEach((key) => {
    if (allowedFields.includes(key)) {
      filteredUpdates[key] = updates[key];
    }
  });

  if (Object.keys(filteredUpdates).length === 0) {
    throw new Error("No valid fields to update");
  }

  await updateDoc(doc(db, "notifications", notificationId), filteredUpdates);
};

export default {
  createStudentNotification,
  createBulkNotifications,
  createAnnouncementNotification,
  createMedicalUpdateNotification,
  createConsultationReminderNotification,
  createClinicUpdateNotification,
  createHealthReminderNotification,
  getAllStudents,
  getStudentById,
  updateNotification,
};
