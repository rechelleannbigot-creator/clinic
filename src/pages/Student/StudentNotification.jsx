
import { useState, useEffect } from "react";
import {
  Bell,
  CalendarCheck,
  FileText,
  CheckCheck,
  Info,
  Check,
  Clock,
  Trash2,
  AlertCircle,
  Heart,
  Building,
  Search,
  Loader,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  subscribeToNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getNotificationCategory,
} from "../../services/notificationService";

import "../../styles/StudentNotification.css";

const ICON_MAP = {
  announcement: Info,
  medical_update: FileText,
  consultation_reminder: CalendarCheck,
  clinic_update: Building,
  health_reminder: Heart,
};

function StudentNotification() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [deletingId, setDeletingId] = useState(null);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const unsubscribe = subscribeToNotifications(user.uid, (data) => {
        setNotifications(data);
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      console.error("Error subscribing to notifications:", err);
      setError("Failed to load notifications. Please try again.");
      setLoading(false);
    }
  }, [user?.uid]);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  // Filter notifications based on read status, search, and category
  const filteredNotifications = notifications.filter((notification) => {
    // Filter by read status
    if (activeFilter === "Unread" && notification.isRead) return false;
    if (activeFilter === "Read" && !notification.isRead) return false;

    // Filter by category
    if (categoryFilter !== "All") {
      const category = getNotificationCategory(notification.type);
      if (category !== categoryFilter) return false;
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        notification.title.toLowerCase().includes(query) ||
        notification.message.toLowerCase().includes(query)
      );
    }

    return true;
  });

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
    } catch (err) {
      console.error("Error marking notification as read:", err);
      setError("Failed to mark notification as read.");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(user.uid);
    } catch (err) {
      console.error("Error marking all as read:", err);
      setError("Failed to mark all notifications as read.");
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      setDeletingId(id);
      await deleteNotification(id);
    } catch (err) {
      console.error("Error deleting notification:", err);
      setError("Failed to delete notification.");
    } finally {
      setDeletingId(null);
    }
  };

  const getCategories = () => {
    const categories = new Set(
      notifications.map((n) => getNotificationCategory(n.type))
    );
    return ["All", ...Array.from(categories)];
  };

  if (!user?.uid) {
    return (
      <div className="student-notification-container">
        <div className="student-notification-empty">
          <AlertCircle size={35} />
          <h3>Authentication Required</h3>
          <p>Please log in to view your notifications.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-notification-container">
      {/* Error Alert */}
      {error && (
        <div className="student-notification-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="student-notification-alert-close"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="student-notification-header">
        <div>
          <h2>Notifications</h2>
          <p>Stay updated with important clinic announcements and medical updates.</p>
        </div>

        <div className="student-notification-header-icon">
          <Bell size={25} />
          {unreadCount > 0 && (
            <span className="student-notification-count">
              {unreadCount}
            </span>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="student-notification-summary">
        <div className="student-notification-summary-card">
          <div className="student-notification-summary-icon total">
            <Bell size={21} />
          </div>
          <div>
            <p>Total Notifications</p>
            <h3>{notifications.length}</h3>
          </div>
        </div>

        <div className="student-notification-summary-card">
          <div className="student-notification-summary-icon unread">
            <Clock size={21} />
          </div>
          <div>
            <p>Unread Notifications</p>
            <h3>{unreadCount}</h3>
          </div>
        </div>
      </div>

      {/* Notification List */}
      <section className="student-notification-panel">
        <div className="student-notification-panel-header">
          <div>
            <h3>Recent Notifications</h3>
            <p>View and manage your clinic notifications.</p>
          </div>

          <button
            type="button"
            className="student-mark-all-button"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        </div>

        {/* Search Bar */}
        <div className="student-notification-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="student-notification-search-input"
          />
        </div>

        {/* Category Tabs */}
        <div className="student-notification-categories">
          {getCategories().map((category) => (
            <button
              type="button"
              key={category}
              className={`student-notification-category ${
                categoryFilter === category ? "active" : ""
              }`}
              onClick={() => setCategoryFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="student-notification-filters">
          {["All", "Unread", "Read"].map((filter) => (
            <button
              type="button"
              key={filter}
              className={`student-notification-filter ${
                activeFilter === filter ? "active" : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
              {filter === "Unread" && unreadCount > 0 && (
                <span className="student-filter-count">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Notification Items */}
        {loading ? (
          <div className="student-notification-loading">
            <Loader size={35} className="spinner" />
            <p>Loading notifications...</p>
          </div>
        ) : filteredNotifications.length > 0 ? (
          <div className="student-notification-list">
            {filteredNotifications.map((notification) => {
              const Icon =
                ICON_MAP[notification.type] || ICON_MAP.announcement;
              const category = getNotificationCategory(notification.type);
              const createdDate = notification.createdAt?.toDate
                ? new Date(notification.createdAt.toDate())
                : new Date(notification.createdAt);

              const formattedDate = createdDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              const formattedTime = createdDate.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <article
                  key={notification.id}
                  className={`student-notification-card ${
                    !notification.isRead ? "unread" : ""
                  }`}
                >
                  <div className={`student-notification-item-icon ${notification.type}`}>
                    <Icon size={22} />
                  </div>

                  <div className="student-notification-item-content">
                    <div className="student-notification-item-heading">
                      <h4>{notification.title}</h4>

                      {!notification.isRead && (
                        <span className="student-unread-badge">
                          New
                        </span>
                      )}
                    </div>

                    <p>{notification.message}</p>

                    <div className="student-notification-meta">
                      <span>
                        <Clock size={14} />
                        {formattedDate} · {formattedTime}
                      </span>

                      <span className="student-notification-type">
                        {category}
                      </span>
                    </div>
                  </div>

                  <div className="student-notification-actions">
                    {!notification.isRead && (
                      <button
                        type="button"
                        className="student-mark-read-button"
                        onClick={() => handleMarkAsRead(notification.id)}
                        title="Mark as read"
                        aria-label={`Mark ${notification.title} as read`}
                      >
                        <Check size={18} />
                      </button>
                    )}

                    <button
                      type="button"
                      className="student-delete-button"
                      onClick={() => handleDeleteNotification(notification.id)}
                      disabled={deletingId === notification.id}
                      title="Delete notification"
                      aria-label={`Delete ${notification.title}`}
                    >
                      {deletingId === notification.id ? (
                        <Loader size={16} className="spinner-small" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="student-notification-empty">
            <Bell size={35} />
            <h3>No notifications found</h3>
            <p>
              {searchQuery
                ? "No notifications match your search."
                : activeFilter === "Unread"
                ? "You are all caught up!"
                : "There are no notifications in this category."}
            </p>
          </div>
        )}

        {!loading && filteredNotifications.length > 0 && (
          <div className="student-notification-footer">
            Showing {filteredNotifications.length} of{" "}
            {notifications.length} notifications
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentNotification;
