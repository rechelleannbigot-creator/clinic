# Student Notification System - Testing Guide

## Overview

This guide provides comprehensive testing procedures for the Student Notification System, including manual testing, automated testing, and troubleshooting.

## Table of Contents

1. [Manual Testing](#manual-testing)
2. [Test Scenarios](#test-scenarios)
3. [Performance Testing](#performance-testing)
4. [Security Testing](#security-testing)
5. [Mobile Testing](#mobile-testing)
6. [Error Scenarios](#error-scenarios)
7. [Troubleshooting](#troubleshooting)

## Manual Testing

### Prerequisites

1. Two browser instances or tabs:
   - **Tab 1**: Admin/Staff account
   - **Tab 2**: Student account
2. Same browser for real-time testing
3. Firebase Console access
4. Development server running: `npm run dev`

### Setup Test Data

Create test accounts:

```javascript
// Admin User
Email: admin@test.com
Password: Test@123456
Role: admin
UID: admin-uid-123

// Staff User
Email: staff@test.com
Password: Test@123456
Role: staff
UID: staff-uid-456

// Student User
Email: student@test.com
Password: Test@123456
Role: student
UID: student-uid-789
```

Ensure users have `role` field in `/users/{uid}` collection:

```json
{
  "uid": "student-uid-789",
  "email": "student@test.com",
  "name": "Test Student",
  "role": "student"
}
```

## Test Scenarios

### Test 1: View Notifications Page

**Steps:**
1. Login as student
2. Click "Notifications" in sidebar
3. Navigate to `/student/notifications`

**Expected:**
- [ ] Page loads successfully
- [ ] "Notifications" header displays
- [ ] Summary cards show (Total: 0, Unread: 0)
- [ ] Empty state message displays
- [ ] No errors in console

**Result:** ✅ Pass / ❌ Fail

---

### Test 2: Create and View Notification

**Steps:**
1. Admin/Tab 1: Create notification
   ```javascript
   import { createStudentNotification } from './services/adminNotificationService';
   
   await createStudentNotification({
     studentId: 'student-uid-789',
     title: 'Test Announcement',
     message: 'This is a test notification',
     type: 'announcement'
   });
   ```

2. Student/Tab 2: Check notification page (don't refresh!)

**Expected:**
- [ ] Notification appears in real-time (no refresh needed)
- [ ] Title displays correctly
- [ ] Message displays correctly
- [ ] Unread count changes (1)
- [ ] Summary card updates
- [ ] Notification card shows with correct icon
- [ ] "New" badge displays

**Result:** ✅ Pass / ❌ Fail

---

### Test 3: Mark as Read

**Steps:**
1. With notification visible
2. Click checkmark button on notification

**Expected:**
- [ ] Checkmark button disappears
- [ ] Background color changes (no longer unread)
- [ ] "New" badge removed
- [ ] Unread count decreases to 0
- [ ] Summary card updates

**Result:** ✅ Pass / ❌ Fail

---

### Test 4: Mark All as Read

**Steps:**
1. Create 2-3 unread notifications
2. Click "Mark all as read" button

**Expected:**
- [ ] All notifications updated simultaneously
- [ ] Unread count becomes 0
- [ ] No "New" badges visible
- [ ] Button becomes disabled
- [ ] Summary card shows 0 unread

**Result:** ✅ Pass / ❌ Fail

---

### Test 5: Search Functionality

**Steps:**
1. Create notifications with different titles
2. Enter search term in search box
3. Try different search queries

**Example:**
- Search: "Medical" → Shows only medical-related
- Search: "Test" → Shows all with "test" in title/message
- Search: "xyz" → Shows empty state

**Expected:**
- [ ] Results filter in real-time
- [ ] Partial matches work
- [ ] Case-insensitive search
- [ ] Empty state when no matches
- [ ] Clear search shows all

**Result:** ✅ Pass / ❌ Fail

---

### Test 6: Category Filtering

**Steps:**
1. Create notifications of different types:
   - `announcement`
   - `medical_update`
   - `consultation_reminder`
   - `clinic_update`
   - `health_reminder`
2. Click each category button

**Expected:**
- [ ] Category buttons appear for each type created
- [ ] Clicking category shows only that type
- [ ] "All" button shows all notifications
- [ ] Active category button highlighted
- [ ] Count updates appropriately

**Result:** ✅ Pass / ❌ Fail

---

### Test 7: Read/Unread Filter

**Steps:**
1. Create mix of read and unread notifications
2. Click "All" filter
3. Click "Unread" filter
4. Click "Read" filter

**Expected:**
- [ ] "All" shows everything
- [ ] "Unread" shows only unread (count badge displays)
- [ ] "Read" shows only read notifications
- [ ] Filter buttons highlight correctly
- [ ] Count updates

**Result:** ✅ Pass / ❌ Fail

---

### Test 8: Delete Notification

**Steps:**
1. With notification visible
2. Click trash/delete icon
3. Confirm deletion

**Expected:**
- [ ] Delete button shows loading state
- [ ] Notification removed from list
- [ ] Total count decreases
- [ ] Cannot be undone
- [ ] Success feedback

**Result:** ✅ Pass / ❌ Fail

---

### Test 9: Bulk Notifications

**Steps:**
1. Admin creates notification for multiple students
   ```javascript
   import { createBulkNotifications } from './services/adminNotificationService';
   
   await createBulkNotifications(
     ['student-uid-1', 'student-uid-2', 'student-uid-3'],
     {
       title: 'Bulk Test',
       message: 'Sent to multiple students',
       type: 'announcement'
     }
   );
   ```

2. Each student checks notifications

**Expected:**
- [ ] All students receive notification in real-time
- [ ] Notification content identical
- [ ] Each has own read/unread status
- [ ] Can delete independently

**Result:** ✅ Pass / ❌ Fail

---

### Test 10: Announcement Broadcast

**Steps:**
1. Admin creates announcement for all students
   ```javascript
   import { createAnnouncementNotification } from './services/adminNotificationService';
   
   await createAnnouncementNotification({
     title: 'System Maintenance',
     message: 'Clinic will be closed tomorrow',
   });
   ```

2. All students verify

**Expected:**
- [ ] All students receive notification
- [ ] Real-time delivery
- [ ] Identical content
- [ ] Independent management

**Result:** ✅ Pass / ❌ Fail

---

## Performance Testing

### Test 1: Large Notification Count

**Setup:**
```javascript
// Create 100 test notifications
for(let i = 0; i < 100; i++) {
  await createStudentNotification({
    studentId: 'student-uid-789',
    title: `Notification ${i}`,
    message: `This is test ${i}`,
    type: 'announcement'
  });
}
```

**Tests:**
- [ ] Page loads within 3 seconds
- [ ] Scroll is smooth
- [ ] Search responsive (< 1s)
- [ ] Filtering fast (< 1s)
- [ ] No lag or jank
- [ ] Memory usage reasonable

**Result:** ✅ Pass / ❌ Fail

---

### Test 2: Real-Time Performance

**Setup:**
1. Have 2 browsers open
2. Run performance monitor

**Steps:**
1. Admin creates notification
2. Watch student page update

**Expected:**
- [ ] Update within 500ms
- [ ] No lag
- [ ] No animations stutter
- [ ] CPU usage normal
- [ ] Memory stable

**Result:** ✅ Pass / ❌ Fail

---

## Security Testing

### Test 1: Cross-Student Access Prevention

**Setup:**
- Two student accounts: Student A and Student B

**Steps:**
1. Login as Student A
2. Try to access Student B's notifications via:
   - Database direct query
   - Firestore console
   - API calls

**Expected:**
- [ ] Cannot view other student's notifications
- [ ] Permission denied errors
- [ ] Security rules block access
- [ ] No data leakage

**Result:** ✅ Pass / ❌ Fail

---

### Test 2: Unauthorized Notification Creation

**Setup:**
- Student account

**Steps:**
1. Login as student
2. Try to create notification via console
   ```javascript
   import { createStudentNotification } from './services/adminNotificationService';
   await createStudentNotification(...);
   ```

**Expected:**
- [ ] Permission denied error
- [ ] Notification not created
- [ ] No silent failure
- [ ] Error message helpful

**Result:** ✅ Pass / ❌ Fail

---

### Test 3: Token/Auth Validation

**Steps:**
1. Logout while on notification page
2. Try to perform actions

**Expected:**
- [ ] Automatic redirect to login
- [ ] Error messages display
- [ ] No data exposed
- [ ] Clean error handling

**Result:** ✅ Pass / ❌ Fail

---

## Mobile Testing

### Test 1: Responsive Layout

**Device Sizes:**
- [ ] Desktop: 1920x1080
- [ ] Tablet: 768x1024
- [ ] Mobile: 375x667

**Expected per size:**
- Proper padding/margins
- Text readable
- Buttons easily clickable
- No overflow
- Proper image scaling

**Result:** ✅ Pass / ❌ Fail

---

### Test 2: Touch Interactions

**Steps on Mobile:**
1. Tap notification card
2. Tap mark as read button
3. Tap delete button
4. Use search box
5. Use filters

**Expected:**
- [ ] All buttons easily clickable
- [ ] Touch targets > 44px
- [ ] No accidental triggers
- [ ] Proper tap feedback
- [ ] Fast response (< 200ms)

**Result:** ✅ Pass / ❌ Fail

---

### Test 3: Mobile Keyboard

**Steps:**
1. Click search box
2. Type on mobile keyboard
3. Test with predictive text

**Expected:**
- [ ] Keyboard doesn't cover content
- [ ] Input field visible
- [ ] Can submit search
- [ ] Predictive text works
- [ ] Can clear text

**Result:** ✅ Pass / ❌ Fail

---

## Error Scenarios

### Test 1: Network Offline

**Steps:**
1. Open notification page
2. Disconnect internet
3. Try actions

**Expected:**
- [ ] Shows offline indicator
- [ ] Graceful error message
- [ ] Can't perform operations
- [ ] Reconnect works

**Result:** ✅ Pass / ❌ Fail

---

### Test 2: Firebase Unavailable

**Steps:**
1. Turn off Firebase in Firebase Console
2. Try to load notifications

**Expected:**
- [ ] Shows error message
- [ ] No endless loading
- [ ] Helpful error text
- [ ] Suggests retry

**Result:** ✅ Pass / ❌ Fail

---

### Test 3: Invalid Data

**Steps:**
1. Manually add malformed notification to Firestore
   ```json
   {
     "studentId": "valid-uid",
     "title": null,
     "message": "No title",
     "type": "unknown-type"
   }
   ```

2. Check student's notification page

**Expected:**
- [ ] Doesn't crash
- [ ] Shows error handling
- [ ] Displays safely
- [ ] User not confused

**Result:** ✅ Pass / ❌ Fail

---

## Automated Testing (Optional)

### Unit Tests

```bash
npm test -- notificationService.test.js
```

**Test Cases:**
- [ ] `subscribeToNotifications` works
- [ ] `markNotificationAsRead` updates status
- [ ] `deleteNotification` removes item
- [ ] `getNotificationCategory` maps correctly

### Integration Tests

```bash
npm test -- StudentNotification.test.js
```

**Test Cases:**
- [ ] Component renders
- [ ] Real-time updates work
- [ ] Search filters correctly
- [ ] Delete removes notification
- [ ] Error handling works

---

## Test Report Template

```
Test Date: __________
Tester: __________
Build Version: __________

FUNCTIONALITY TESTS
✅ View Notifications
✅ Create Notification
✅ Mark as Read
✅ Mark All as Read
✅ Search
✅ Category Filter
✅ Read/Unread Filter
✅ Delete Notification
✅ Bulk Notifications
✅ Announcements

PERFORMANCE TESTS
✅ Page Load Time: ___ms
✅ Search Response: ___ms
✅ Real-time Update: ___ms
✅ Large Dataset: ___notifications OK

SECURITY TESTS
✅ Cross-Student Access Blocked
✅ Unauthorized Creation Blocked
✅ Auth Validation Works

MOBILE TESTS
✅ Desktop Responsive
✅ Tablet Responsive
✅ Mobile Responsive
✅ Touch Interactions
✅ Mobile Keyboard

ERROR TESTS
✅ Offline Handling
✅ Firebase Error
✅ Invalid Data

ISSUES FOUND:
1. [Issue description]
   - Severity: High/Medium/Low
   - Fix: [Proposed fix]

CONCLUSION:
✅ READY FOR PRODUCTION / ❌ NOT READY

Signed: __________
Date: __________
```

---

## Troubleshooting During Testing

### Notifications Not Appearing

```
Checklist:
1. User is logged in? [ ]
2. User has 'student' role? [ ]
3. Notification has matching studentId? [ ]
4. Firestore security rules deployed? [ ]
5. No network issues? [ ]

Fix:
- Clear browser cache
- Refresh page
- Check browser console
- Verify Firestore data
```

### Search Not Working

```
Checklist:
1. Search box visible? [ ]
2. Text being entered? [ ]
3. Notifications exist? [ ]
4. No JavaScript errors? [ ]

Fix:
- Clear filters first
- Check console for errors
- Verify test data
```

### Delete Button Not Working

```
Checklist:
1. Button visible? [ ]
2. Loading state appears? [ ]
3. User authenticated? [ ]
4. Proper permissions? [ ]

Fix:
- Check network tab
- Verify Firestore rules
- Clear cache and retry
```

---

## Success Criteria

✅ **All Tests Pass** when:
- 100% of functionality tests pass
- Performance within acceptable limits
- Security properly configured
- Mobile responsiveness verified
- Error handling works correctly
- No console errors
- No data corruption

---

**Version**: 1.0.0  
**Last Updated**: November 23, 2024  
**Status**: Ready for Testing
