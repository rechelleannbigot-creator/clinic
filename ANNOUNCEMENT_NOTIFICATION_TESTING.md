# Announcement Notification System - Testing Guide

## Overview
The Announcement Management Module now includes automatic popup notifications that appear on Student and Clinic Staff dashboards when announcements are published to them.

## System Architecture

### Components

1. **Admin Dashboard** (`/admin/announcements`)
   - Create announcements with recipient options
   - Publish announcements immediately or schedule them
   - View, edit, delete, and archive announcements

2. **Student Dashboard** (`/student/announcements`)
   - View announcements intended for students
   - See notification popup when new announcement is published
   - Mark announcements as read/unread
   - View detailed announcement information

3. **Clinic Staff Dashboard** (`/clinicstaff/announcements`)
   - View announcements intended for clinic staff
   - See notification popup when new announcement is published
   - Mark announcements as read/unread
   - View detailed announcement information

### Notification Flow

```
Admin publishes announcement
         ↓
Backend API (/api/announcements/:id/publish)
         ↓
createAnnouncementNotifications() function:
  - Retrieves all users matching recipient criteria
  - Creates notification records in Firestore
         ↓
Real-time Firestore listeners in Student/Staff dashboards:
  - Listen for new announcements with matching recipients
  - Detect new announcements published in last 60 seconds
         ↓
NotificationPopup component displays:
  - Announcement title
  - Announcement message (first 100 chars)
  - Category and priority badges
  - Auto-dismisses after 5 seconds
         ↓
Announcement appears in dashboard list
```

## Recipient Types

The system supports four recipient types:

1. **All Students** - Sends to all users with role "student"
2. **All Clinic Staff** - Sends to all users with role "staff", "clinicstaff", or "clinic staff"
3. **Students Only** - Sends only to users with role "student"
4. **Clinic Staff Only** - Sends only to users with role "staff", "clinicstaff", or "clinic staff"

> Note: "All Students" and "Students Only" query the same collection, as do "All Clinic Staff" and "Clinic Staff Only". The distinction is semantic for the admin when creating announcements.

## Testing Instructions

### Prerequisites
- Backend server running: `npm run server:dev` (port 5000)
- Frontend server running: `npm run dev` (port 5173)
- Firebase properly configured
- Test users with different roles in Firestore:
  - At least one "student" user
  - At least one "staff" or "clinicstaff" user
  - One "admin" user

### Test Case 1: Create and Publish Announcement to Students

1. **Login as Admin**
   - Navigate to Admin Dashboard
   - Go to Announcements section

2. **Create Announcement**
   - Click "+ Create Announcement"
   - Fill in form:
     - Title: "Test Announcement for Students"
     - Category: "Health Advisory"
     - Message: "This is a test announcement for students"
     - Recipients: Check "All Students"
     - Priority: "Important"
     - Status: "Publish Immediately"

3. **Submit**
   - Click "Create & Publish"
   - Should see success message: "✅ Announcement created & published! 🔔 Notifications sent to all students."

4. **Verify Student Receives Notification**
   - Login as Student in separate browser/incognito tab
   - Go to Student Announcements
   - Should see notification popup appear automatically
   - Popup should show:
     - 📢 New Announcement (or relevant emoji)
     - Title: "Test Announcement for Students"
     - Message: "This is a test announcement for students"
     - Category badge: "HEALTH ADVISORY"
     - Priority badge: "IMPORTANT"
     - Timestamp: "Just now • For All Students"
   - Popup auto-dismisses after 5 seconds

5. **Verify Announcement in List**
   - After popup closes, verify announcement appears in the list
   - Unread badge should show count

### Test Case 2: Publish Draft to Clinic Staff

1. **Create Draft Announcement**
   - Login as Admin
   - Go to Announcements
   - Click "+ Create Announcement"
   - Fill in form:
     - Title: "Staff Meeting Scheduled"
     - Category: "Clinic Schedule"
     - Message: "Staff meeting tomorrow at 2 PM"
     - Recipients: "Clinic Staff Only"
     - Status: "Save as Draft"

2. **Verify Draft Status**
   - Announcement should appear with "Draft" badge
   - No notifications sent yet

3. **Publish Draft**
   - Click on the draft announcement
   - Click "Publish"
   - Confirm action

4. **Verify Clinic Staff Receives Notification**
   - Login as Clinic Staff
   - Go to Announcements
   - Should see notification popup with:
     - Title: "Staff Meeting Scheduled"
     - Category: "CLINIC SCHEDULE"
     - Recipient: "Clinic Staff Only"

### Test Case 3: Schedule Announcement

1. **Create Scheduled Announcement**
   - Login as Admin
   - Create new announcement
   - Fill form:
     - Title: "Scheduled Health Advisory"
     - Category: "Medical Reminder"
     - Message: "Annual health checkups reminder"
     - Recipients: "All Students"
     - Status: "Schedule Announcement"
     - Date/Time: Set to 1 minute from now

2. **Verify Status**
   - Announcement shows "Scheduled" badge
   - No notifications sent yet

3. **Wait for Scheduled Time**
   - After scheduled time passes, announcements should automatically publish
   - Students should receive notification popup

### Test Case 4: Edit Announcement

1. **Edit Draft Announcement**
   - Create a draft announcement
   - Click on it to view details
   - Click "Edit"
   - Change title or message
   - Save

2. **Publish Edited Announcement**
   - Click "Publish"
   - Recipients should receive notification popup

### Test Case 5: Multiple Recipients

1. **Create Announcement for All Users**
   - Create announcement with:
     - Title: "Important System Update"
     - Recipients: Both "All Students" AND "All Clinic Staff" (check both)
     - Status: "Publish Immediately"

2. **Verify Both Groups Receive Notifications**
   - Login as Student → Should see notification popup
   - In another tab, login as Clinic Staff → Should see notification popup
   - Both should see the same announcement

### Test Case 6: Notification Auto-Dismiss and Actions

1. **Publish Announcement**
   - Create and publish announcement to students

2. **Observe Popup Behavior**
   - Notification appears on screen
   - Wait 5 seconds → Popup auto-dismisses with slide-out animation
   - Announcement still appears in the list below

3. **Test Close Button**
   - Publish another announcement
   - Click X button to close manually
   - Popup closes immediately with animation

4. **Test "Check announcements" Link**
   - Publish announcement
   - Click on "Check announcements for full details"
   - Should navigate to announcements section or highlight the announcement

### Test Case 7: Unread Count Badge

1. **Clear Existing Announcements**
   - Mark all visible announcements as read

2. **Publish New Announcement**
   - Admin publishes announcement to students
   - Student should see unread badge with count (e.g., 🔔 1)

3. **Mark as Read**
   - Click on announcement to view details
   - Should automatically be marked as read
   - Unread badge should update

## Verification Checklist

- [ ] Notification popup appears automatically when announcement is published
- [ ] Popup displays correct title, message, category, and priority
- [ ] Popup shows recipient type (e.g., "For All Students")
- [ ] Popup auto-dismisses after 5 seconds
- [ ] Close button (X) works correctly
- [ ] Announcement appears in list after popup closes
- [ ] Unread badge counts correctly
- [ ] Students only see announcements for students
- [ ] Clinic staff only see announcements for staff
- [ ] Success messages display correctly on admin dashboard
- [ ] Draft announcements don't trigger notifications
- [ ] Multiple recipients work correctly
- [ ] Only authenticated users see announcements
- [ ] Announcements marked as read are remembered

## Troubleshooting

### Notification Popup Doesn't Appear

1. **Check Browser Console**
   - Look for errors in F12 Developer Tools
   - Check Network tab for failed requests

2. **Verify Backend Connection**
   - Ensure backend server is running on port 5000
   - Check if announcements API is responding

3. **Check Firestore**
   - Verify announcement was created in "announcements" collection
   - Verify notification records were created in "notifications" collection
   - Confirm user role matches recipient criteria

4. **Check Real-time Listener**
   - In browser console, check if listener is active
   - Try refreshing the page to restart listener

### Notification Appears But Doesn't Auto-Dismiss

- Check that CSS animations are enabled
- Verify NotificationPopup component timeout is set correctly (5000ms)

### Announcement Doesn't Appear in List

1. Check if announcement status is "Published"
2. Verify recipient type matches user role
3. Check Firestore read permissions
4. Verify user is authenticated

### Duplicate Notifications

- Normally shouldn't happen due to 60-second newness check
- If duplicates appear, check if announcements were created twice
- Clear browser cache and try again

## Performance Considerations

1. **Real-time Listeners**
   - Each dashboard has 2 real-time listeners (one for each recipient type)
   - Listeners are cleaned up when component unmounts
   - Each listener only fetches published announcements

2. **Notification Creation**
   - Uses Firebase batch writes for efficiency
   - Scales well with up to 500 users per batch

3. **User Queries**
   - Role filtering is indexed for performance
   - Avoid creating thousands of test users

## Security

- Only admins can create/publish announcements
- Backend validates user role before API operations
- Students only see announcements for students
- Clinic staff only see announcements for staff
- Announcements are read-only for non-admin users
- Read status is tracked per user to prevent duplicate notifications

## API Endpoints

### Create Announcement
```
POST /api/announcements
Body: {
  title: string,
  category: string,
  message: string,
  recipients: string[],
  priority: string,
  attachment: null | object,
  status: "Draft" | "Published" | "Scheduled",
  scheduledAt: ISO8601 timestamp (optional)
}
```

### Get User Announcements
```
GET /api/announcements/user/announcements
Response: {
  announcements: [
    {
      announcementId: string,
      title: string,
      message: string,
      category: string,
      priority: string,
      recipients: string[],
      publishedAt: timestamp,
      unread: boolean
    }
  ]
}
```

### Publish Announcement
```
POST /api/announcements/:announcementId/publish
Response: { announcement: {...} }
```

### Mark as Read
```
POST /api/announcements/:announcementId/read
Response: { success: true }
```

## Notes

- Notifications are stored in the "notifications" collection for future reference
- Each user gets one notification per announcement
- Notifications are independent from read status (which tracks announcements read)
- Scheduled announcements require a cron job or external scheduler to trigger publication
- Real-time updates are powered by Firestore listeners (native Firebase feature)
