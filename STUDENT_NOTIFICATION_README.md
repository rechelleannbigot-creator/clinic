# Student Notification System - README

## Overview

The Student Notification System is a real-time notification platform built into the Clinic Management System. It enables students to receive, manage, and organize important clinic-related notifications including announcements, medical updates, consultation reminders, and clinic operations updates.

## Features

### For Students

✅ **Real-Time Notifications** - Instant updates using Firebase Firestore real-time listeners
✅ **Search Functionality** - Search notifications by title or message content
✅ **Category Filtering** - Filter notifications by type (Announcements, Medical Updates, etc.)
✅ **Read/Unread Status** - Mark individual or all notifications as read
✅ **Delete Notifications** - Remove notifications from inbox
✅ **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
✅ **Unread Counter** - Quick overview of unread notification count
✅ **Empty State UI** - Friendly messages when no notifications exist
✅ **Error Handling** - Graceful error messages and recovery
✅ **Loading States** - Clear indication of data being loaded

### For Admin & Staff

✅ **Create Individual Notifications** - Send notifications to specific students
✅ **Bulk Notifications** - Send same notification to multiple students
✅ **Announcement Creation** - Broadcast announcements to all students
✅ **Medical Update Notifications** - Alert students about profile changes
✅ **Consultation Reminders** - Notify about upcoming appointments
✅ **Clinic Updates** - Inform about schedule or operations changes
✅ **Health Reminders** - Send health-related reminders
✅ **Student Directory** - Easy access to all students for notifications

## Notification Categories

### 1. Announcements
- Clinic-wide announcements
- Important updates
- System maintenance notices
- Icon: Info circle
- Color: Amber/Gold

### 2. Medical Updates
- Medical profile changes
- Record updates
- Lab results
- Icon: File text
- Color: Purple

### 3. Consultation Reminders
- Upcoming appointments
- Consultation follow-ups
- Scheduling reminders
- Icon: Calendar check
- Color: Cyan

### 4. Clinic Updates
- Operating hours changes
- Service announcements
- Facility updates
- Icon: Building
- Color: Violet

### 5. Health Reminders
- Medication reminders
- Vaccination alerts
- Wellness tips
- Icon: Heart
- Color: Rose

## Technical Details

### Technology Stack

```
Frontend
├── React 19.2.8
├── Vite 8.2.0
├── React Router 7.18.2
├── Lucide React 1.35.0
└── Custom CSS3

Backend
├── Firebase 12.17.0
│   ├── Authentication
│   ├── Cloud Firestore
│   └── Real-time Listeners
└── Firestore Security Rules

```

### File Structure

```
src/
├── pages/Student/
│   └── StudentNotification.jsx          # Main component
├── services/
│   ├── notificationService.js           # Student notification functions
│   ├── adminNotificationService.js      # Admin notification creation
│   ├── firebase.jsx                     # Firebase config
│   └── authService.jsx                  # Authentication
├── styles/
│   └── StudentNotification.css          # Styling
├── context/
│   └── AuthContext.jsx                  # Auth context
└── layouts/
    └── StudentLayout.jsx                # Layout wrapper

Documentation/
├── FIRESTORE_SECURITY_RULES.md          # Security rules
├── STUDENT_NOTIFICATIONS_GUIDE.md       # Implementation guide
└── README.md                             # This file
```

## Installation & Setup

### Prerequisites

- Node.js 16+
- npm or yarn
- Firebase project created
- Firebase credentials configured

### Quick Start

1. **Install Dependencies** (if not already installed)

```bash
cd clinic
npm install
```

2. **Configure Firebase**

Ensure `src/services/firebase.jsx` has correct credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "clinic-management-system-c98ba.firebaseapp.com",
  projectId: "clinic-management-system-c98ba",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

3. **Deploy Firestore Security Rules**

```bash
# Using Firebase CLI
firebase deploy --only firestore:rules
```

Or manually:
1. Go to Firebase Console → Firestore Database → Rules
2. Copy content from `FIRESTORE_SECURITY_RULES.md`
3. Publish

4. **Start Development Server**

```bash
npm run dev
```

5. **Access Notifications**

Navigate to `/student/notifications` in your app

## Usage Guide

### For Students

#### Viewing Notifications

1. Click "Notifications" in sidebar
2. See all notifications in real-time
3. Unread count displays in bell icon

#### Searching Notifications

```
1. Click search box
2. Type title or message content
3. Results filter automatically
```

#### Filtering by Category

```
1. Click category buttons above notification list
2. Available: All, Announcements, Medical Updates, Consultation Reminders, Clinic Updates
3. List updates to show matching notifications
```

#### Filtering by Read Status

```
1. Click filter buttons: All, Unread, Read
2. View only notifications matching selected status
```

#### Marking as Read

```
# Mark single notification
1. Find notification
2. Click checkmark button on right
3. Notification marked as read

# Mark all as read
1. Click "Mark all as read" button
2. All unread notifications marked
```

#### Deleting Notifications

```
1. Find notification
2. Click trash icon
3. Notification deleted (cannot be undone)
```

### For Admin/Staff

#### Creating Individual Notification

```javascript
import { createStudentNotification } from '../services/adminNotificationService';

await createStudentNotification({
  studentId: 'student-uid',
  title: 'Medical Profile Updated',
  message: 'Your medical profile has been updated.',
  type: 'medical_update',
  category: 'Medical Updates'
});
```

#### Sending Announcement

```javascript
import { createAnnouncementNotification } from '../services/adminNotificationService';

await createAnnouncementNotification({
  title: 'Clinic Closed Tomorrow',
  message: 'The clinic will be closed tomorrow for maintenance.'
});
```

#### Sending Bulk Notification

```javascript
import { createBulkNotifications } from '../services/adminNotificationService';

await createBulkNotifications(
  ['student-id-1', 'student-id-2'],
  {
    title: 'Health Reminder',
    message: 'Time for your annual health checkup!',
    type: 'health_reminder'
  }
);
```

## API Reference

### notificationService.js (Student API)

#### `subscribeToNotifications(studentId, callback)`
Real-time subscription to student's notifications
- **Input**: studentId (string), callback (function)
- **Output**: Unsubscribe function

#### `markNotificationAsRead(notificationId)`
Mark notification as read
- **Input**: notificationId (string)
- **Output**: Promise<void>

#### `markAllNotificationsAsRead(studentId)`
Mark all unread notifications as read
- **Input**: studentId (string)
- **Output**: Promise<void>

#### `deleteNotification(notificationId)`
Delete a notification
- **Input**: notificationId (string)
- **Output**: Promise<void>

#### `getNotificationCategory(type)`
Get category display name from type
- **Input**: type (string)
- **Output**: category (string)

### adminNotificationService.js (Admin API)

#### `createStudentNotification(notificationData)`
Create notification for single student
- **Input**: { studentId, title, message, type, category }
- **Output**: notificationId (string)

#### `createBulkNotifications(studentIds, template)`
Create same notification for multiple students
- **Input**: studentIds (array), template (object)
- **Output**: notificationIds (array)

#### `createAnnouncementNotification(announcementData)`
Send announcement to all students
- **Input**: { title, message, priority }
- **Output**: notificationIds (array)

#### `createMedicalUpdateNotification(studentId, updateData)`
Create medical update notification
- **Input**: studentId (string), { title, message, recordType }
- **Output**: notificationId (string)

#### `createConsultationReminderNotification(studentId, reminderData)`
Create consultation reminder
- **Input**: studentId (string), { title, message, appointmentDate }
- **Output**: notificationId (string)

#### `getAllStudents()`
Get list of all students
- **Output**: students (array)

## Firestore Database Schema

### notifications Collection

```json
{
  "notifications": {
    "notification-id-123": {
      "studentId": "user-uid-456",
      "title": "String",
      "message": "String",
      "type": "announcement|medical_update|consultation_reminder|clinic_update|health_reminder",
      "category": "String",
      "isRead": Boolean,
      "createdAt": Timestamp,
      "readAt": Timestamp
    }
  }
}
```

### Indexes Required

Firestore automatically creates necessary indexes. Manual index might be needed for:

- Collection: `notifications`
- Fields: `studentId` (Ascending), `createdAt` (Descending)

## Security

### Access Control

- **Students**: Can view/delete only their own notifications
- **Admin/Staff**: Can view all notifications, create new ones
- **Public**: No access to notifications

### Data Protection

- Student IDs used to filter notifications
- Firestore security rules prevent unauthorized access
- Medical information protected by role-based access
- No cross-student notification leakage

### Best Practices

```
✓ Always use Firebase Authentication
✓ Verify user role before operations
✓ Use Firestore timestamps, not client dates
✓ Validate input data
✓ Log sensitive operations
✓ Review security rules regularly
```

## Styling

### Color Scheme

```css
Primary Dark Blue: #173b63
Accent Blue: #1677c8
Background Light: #f4f7fb
White Cards: #ffffff
Text Primary: #1e293b
Text Secondary: #64748b
Border: #e7edf5
Error Red: #dc2626
Success Green: #16805d
Warning Amber: #b7791f
```

### Responsive Breakpoints

```css
Desktop: > 768px (Full width)
Tablet: 481px - 768px (Adjusted spacing)
Mobile: ≤ 480px (Stacked layout)
```

## Error Handling

### Common Errors & Solutions

#### "Permission denied" Error
```
Cause: Security rules not deployed or user lacks permission
Solution: 
1. Verify user role in database
2. Check security rules are published
3. Ensure studentId matches user UID
```

#### "Notifications not loading"
```
Cause: Authentication issue or network problem
Solution:
1. Check user is logged in
2. Verify Firebase configuration
3. Check network connection
4. Review browser console for errors
```

#### "Cannot create notification"
```
Cause: User is not admin/staff
Solution:
1. Verify user role is 'admin' or 'staff'
2. Update user role in database
3. Try again after role update
```

## Testing

### Manual Test Cases

```
Test Case 1: View Notifications
1. Login as student
2. Navigate to notifications
3. Verify list displays
4. Verify count shows unread

Test Case 2: Search
1. Enter search term
2. Verify results filter
3. Clear search
4. Verify all show again

Test Case 3: Mark as Read
1. Click mark as read button
2. Verify notification updates
3. Verify count decreases
4. Verify indicator removed

Test Case 4: Delete
1. Click delete button
2. Confirm deletion
3. Verify removed from list
4. Verify count updates

Test Case 5: Real-Time Update
1. Have 2 browsers open (admin + student)
2. Admin creates notification
3. Verify student sees in real-time
4. No refresh needed
```

### Automated Testing

```bash
# Run tests
npm test

# Run with coverage
npm test -- --coverage
```

## Performance Optimization

### Real-Time Listener Best Practices

```javascript
// ✓ Good: Unsubscribe on cleanup
useEffect(() => {
  const unsubscribe = subscribeToNotifications(uid, callback);
  return () => unsubscribe();
}, [uid]);

// ✗ Avoid: Memory leak from no unsubscribe
useEffect(() => {
  subscribeToNotifications(uid, callback);
}, [uid]);
```

### Query Optimization

```javascript
// ✓ Indexed queries (fast)
where("studentId", "==", uid)
where("isRead", "==", false)

// ✗ Large collection scans (slow)
where("message", "contains", "text")  // No index
```

### Pagination (Future Enhancement)

For large notification counts, implement pagination:

```javascript
const pageSize = 20;
const firstQuery = query(
  collection(db, "notifications"),
  where("studentId", "==", uid),
  orderBy("createdAt", "desc"),
  limit(pageSize)
);
```

## Troubleshooting Guide

### Debug Checklist

- [ ] User is authenticated
- [ ] Firebase config is correct
- [ ] Firestore database is accessible
- [ ] Security rules are deployed
- [ ] User role is set correctly
- [ ] Network connection active
- [ ] No browser console errors
- [ ] Timestamps are Firestore Timestamps

### Enable Debug Logging

```javascript
// In firebase.jsx
import { getLogLevel, setLogLevel } from "firebase/firestore";
setLogLevel("debug");
```

### Check Firestore Status

```bash
# Firebase status
firebase emulators:start

# View database
firebase shell
db.collection('notifications').get()
```

## Migration & Upgrade

### From Sample Data to Production

```javascript
// Replace sample notifications with real data
// Delete from StudentNotification.jsx:
const [notifications, setNotifications] = useState([...])

// Keep only real-time listener:
useEffect(() => {
  const unsubscribe = subscribeToNotifications(user.uid, setNotifications);
  return () => unsubscribe();
}, [user.uid]);
```

### Database Migration

If migrating from another system:

```javascript
// Migrate existing notifications
db.collection('notifications').add({
  studentId: studentUid,
  title: oldNotification.title,
  message: oldNotification.message,
  type: mapOldTypeToNew(oldNotification.type),
  isRead: oldNotification.read,
  createdAt: Timestamp.fromDate(oldNotification.createdDate)
})
```

## Future Roadmap

- [ ] Push notifications via FCM
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Notification preferences
- [ ] Do-not-disturb scheduling
- [ ] Notification groups/threads
- [ ] Attachments support
- [ ] Scheduled notifications
- [ ] Notification templates
- [ ] Analytics dashboard
- [ ] A/B testing for messages
- [ ] Delivery tracking

## Support & Contributions

For issues:
1. Check this README
2. Review troubleshooting section
3. Check browser console
4. File issue on GitHub

For contributions:
1. Fork repository
2. Create feature branch
3. Submit pull request
4. Follow code style guide

## License

This project is part of the Clinic Management System and follows the same license as the main repository.

## Credits

- **Developed for**: La Consolacion College of Isabela
- **Built with**: Firebase, React, Vite
- **Team**: Clinic Management System Development Team
- **Last Updated**: November 2024

## Related Documentation

- [Implementation Guide](./STUDENT_NOTIFICATIONS_GUIDE.md)
- [Security Rules](./FIRESTORE_SECURITY_RULES.md)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Project README](./README.md)

---

**Version**: 1.0.0  
**Status**: Production Ready  
**Last Reviewed**: November 23, 2024
