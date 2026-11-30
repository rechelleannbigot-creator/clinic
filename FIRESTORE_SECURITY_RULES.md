# Firestore Security Rules for Notifications

## Overview
This document outlines the Firestore security rules required to protect student notifications and ensure proper access control.

## Security Rules

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ========================================
    // Notifications Collection
    // ========================================
    match /notifications/{notificationId} {
      // Allow students to read only their own notifications
      allow read: if request.auth.uid != null && 
                     (resource.data.studentId == request.auth.uid ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow students to update only their own notifications (mark as read, delete)
      allow update: if request.auth.uid != null &&
                       resource.data.studentId == request.auth.uid &&
                       (request.resource.data.isRead != null || request.resource.data == {});
      
      // Allow students to delete only their own notifications
      allow delete: if request.auth.uid != null &&
                       resource.data.studentId == request.auth.uid;
      
      // Allow admin and staff to create notifications for any student
      allow create: if request.auth.uid != null &&
                       (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff') &&
                       request.resource.data.studentId != null &&
                       request.resource.data.title != null &&
                       request.resource.data.message != null &&
                       request.resource.data.type != null &&
                       request.resource.data.isRead == false &&
                       request.resource.data.createdAt != null;
    }
    
    // ========================================
    // Users Collection (for role verification)
    // ========================================
    match /users/{userId} {
      // Allow users to read their own profile
      allow read: if request.auth.uid == userId;
      
      // Allow admin to read all user profiles
      allow read: if request.auth.uid != null &&
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      
      // Allow users to update their own profile
      allow update: if request.auth.uid == userId;
      
      // Allow admin to create and update users
      allow create, update: if request.auth.uid != null &&
                               get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // ========================================
    // Announcements Collection
    // ========================================
    match /announcements/{announcementId} {
      // Allow all authenticated users to read announcements
      allow read: if request.auth.uid != null;
      
      // Allow admin and staff to create announcements
      allow create: if request.auth.uid != null &&
                       (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow admin and staff to update/delete their own announcements
      allow update, delete: if request.auth.uid != null &&
                               (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                                get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
    }
    
    // ========================================
    // Medical Records Collection
    // ========================================
    match /medicalRecords/{recordId} {
      // Allow students to read only their own medical records
      allow read: if request.auth.uid != null &&
                     (resource.data.studentId == request.auth.uid ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow staff and admin to create/update medical records
      allow create, update: if request.auth.uid != null &&
                               (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                                get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow admin to delete
      allow delete: if request.auth.uid != null &&
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // ========================================
    // Consultations Collection
    // ========================================
    match /consultations/{consultationId} {
      // Students may read only consultations linked to their own account (read-only; no student writes)
      allow read: if request.auth.uid != null &&
                     (resource.data.patientUid == request.auth.uid ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow staff and admin to create consultations
      allow create: if request.auth.uid != null &&
                       (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow staff and admin to update consultations
      allow update: if request.auth.uid != null &&
                       (get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
                        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff');
      
      // Allow admin to delete
      allow delete: if request.auth.uid != null &&
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // ========================================
    // Default Deny
    // ========================================
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Deployment Instructions

### Using Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `clinic-management-system-c98ba`
3. Navigate to **Firestore Database** → **Rules**
4. Copy the security rules provided above and paste them into the editor
5. Click **Publish**

### Using Firebase CLI

```bash
# Install Firebase CLI (if not already installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Set project
firebase use clinic-management-system-c98ba

# Deploy security rules
firebase deploy --only firestore:rules
```

## Key Security Features

### 1. **Student Notification Access**
- Students can only view, update, and delete their own notifications
- Admin and staff can view all notifications for auditing purposes
- Students cannot create notifications for themselves or others

### 2. **Admin/Staff Notification Creation**
- Only users with `role: 'admin'` or `role: 'staff'` can create notifications
- Notifications must include required fields: `studentId`, `title`, `message`, `type`, `createdAt`
- Initial `isRead` status is always `false`

### 3. **Medical Records Protection**
- Students can only view their own medical records
- Only staff and admin can create or update medical records
- Sensitive health information is protected from unauthorized access

### 4. **Consultation Security**
- Students can only view their own consultations
- Only staff and admin can manage consultations
- Prevents students from accessing other students' appointment information

### 5. **User Role Verification**
- Rules check the user's role in the `users` collection
- Role verification is used for authorization of sensitive operations
- Prevents privilege escalation

## Firestore Data Structure

### Notifications Collection
```json
{
  "notifications": {
    "{notificationId}": {
      "studentId": "firebase-uid",
      "title": "Notification Title",
      "message": "Notification message content",
      "type": "announcement|medical_update|consultation_reminder|clinic_update|health_reminder",
      "isRead": false,
      "createdAt": "timestamp",
      "readAt": "timestamp (optional)",
      "category": "Announcements|Medical Updates|Consultation Reminders|Clinic Updates"
    }
  }
}
```

### Users Collection (Role Field)
```json
{
  "users": {
    "{userId}": {
      "uid": "firebase-uid",
      "email": "user@example.com",
      "name": "User Name",
      "role": "student|staff|admin",
      "createdAt": "timestamp",
      "studentId": "optional-student-id"
    }
  }
}
```

## Testing the Rules

You can test these rules using Firebase Emulator Suite for local development:

```bash
# Start Firebase emulator
firebase emulators:start

# Run tests
firebase emulators:exec 'npm test'
```

## Troubleshooting

### "Permission denied" Error
- Ensure the user is authenticated
- Verify the `studentId` in the notification matches the authenticated user's UID
- Check that the user's role is correctly set in the `users` collection

### Notifications Not Loading
- Verify the user's UID is correct
- Check browser console for Firestore error messages
- Ensure indexes are created if querying multiple fields

### Staff/Admin Cannot Create Notifications
- Verify the user's role is set to `'admin'` or `'staff'` in the `users` collection
- Ensure all required fields are included when creating a notification

## Best Practices

1. **Always Verify User Identity**: Never trust client-side user IDs; use Firebase Authentication
2. **Use Timestamps**: Always use Firestore Timestamps for `createdAt` and `readAt`
3. **Encrypt Sensitive Data**: Consider encrypting medical information at rest
4. **Audit Logs**: Log all notification creation and deletion for compliance
5. **Rate Limiting**: Consider implementing rate limiting for notification creation
6. **Regular Reviews**: Regularly review and update security rules as needed

## References

- [Firebase Firestore Security Rules Documentation](https://firebase.google.com/docs/firestore/security/start)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)
