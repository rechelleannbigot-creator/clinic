import { useState, useEffect } from "react";
import { X, Bell } from "lucide-react";
import "../styles/NotificationPopup.css";

export function NotificationPopup({ notification, onClose }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300);
    }, 5000);

    return () => clearTimeout(timer);
  }, [onClose]);

  if (!isVisible) return null;

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case "urgent":
        return "#EF4444";
      case "important":
        return "#F59E0B";
      default:
        return "#1677C8";
    }
  };

  const getCategoryEmoji = (category) => {
    const emojiMap = {
      "General Announcement": "📢",
      "Health Advisory": "🏥",
      "Clinic Schedule": "📅",
      "Medical Reminder": "⚕️",
      "Emergency Announcement": "🚨",
      "Important Notice": "⚠️",
    };
    return emojiMap[category] || "📢";
  };

  return (
    <div className="notification-popup-overlay">
      <div
        className="notification-popup"
        style={{ borderLeftColor: getPriorityColor(notification.priority) }}
      >
        <div className="notification-header">
          <div className="notification-icon-title">
            <Bell size={20} color={getPriorityColor(notification.priority)} />
            <span className="notification-title">
              {getCategoryEmoji(notification.category)} New Announcement
            </span>
          </div>
          <button
            className="notification-close"
            onClick={() => {
              setIsVisible(false);
              setTimeout(onClose, 300);
            }}
            aria-label="Close notification"
          >
            <X size={18} />
          </button>
        </div>

        <div className="notification-content">
          <h4 className="notification-announcement-title">{notification.title}</h4>
          <p className="notification-announcement-message">
            {notification.message.substring(0, 100)}
            {notification.message.length > 100 ? "..." : ""}
          </p>

          <div className="notification-metadata">
            <span className="notification-category">{notification.category}</span>
            {notification.priority !== "Normal" && (
              <span
                className="notification-priority"
                style={{ backgroundColor: getPriorityColor(notification.priority) }}
              >
                {notification.priority}
              </span>
            )}
          </div>

          <p className="notification-timestamp">
            Just now • For {notification.recipientText}
          </p>
        </div>

        <div className="notification-action">
          <span>Check announcements for full details</span>
        </div>
      </div>
    </div>
  );
}

export default NotificationPopup;
