# Database Schema for Announcement System

## Collections Structure

### announcements Collection

Stores all announcements created by administrators.

```javascript
{
  announcementId: string (Document ID),
  title: string,                        // "Staff Meeting Scheduled"
  category: string,                     // "General Announcement" | "Health Advisory" | 
                                        // "Clinic Schedule" | "Medical Reminder" | 
                                        // "Emergency Announcement" | "Important Notice"
  message: string,                      // The announcement content
  recipients: string[],                 // ["All Students"] or ["All Clinic Staff"] or 
                                        // ["Students Only"] or ["Clinic Staff Only"]
  priority: string,                     // "Normal" | "Important" | "Urgent"
  attachment: object | null,            // { url: string, name: string } or null
  status: string,                       // "Draft" | "Published" | "Scheduled" | "Archived"
  createdBy: string,                    // Admin user UID
  createdAt: Timestamp,                 // Server timestamp
  publishedAt: Timestamp | null,        // When published, null if not published
  scheduledAt: Date | null,             // When scheduled to publish
  updatedAt: Timestamp                  // Last update time
}
```

### notifications Collection

Stores individual notifications for each user when announcements are published.

```javascript
{
  id: string (Document ID),
  studentId: string,                    // User UID who receives this notification
  title: string,                        // Copied from announcement
  message: string,                      // Copied from announcement
  type: string,                         // "announcement"
  category: string,                     // Copied from announcement
  priority: string,                     // Copied from announcement
  announcementId: string,               // Link to source announcement
  isRead: boolean,                      // Whether user has viewed this notification
  createdAt: Timestamp                  // When notification was created
}
```

### announcementReadStatus Collection

Tracks which announcements each user has read.

```javascript
{
  id: string (Document ID),
  userId: string,                       // User UID
  announcementId: string,               // Which announcement they read
  readAt: Timestamp                     // When they marked it as read
}
```

### users Collection

Extended fields relevant to announcements (note: may contain additional fields):

```javascript
{
  uid: string (Document ID),
  role: string,                         // "student" | "staff" | "clinicstaff" | "admin"
  email: string,
  name: string,
  // ... other fields
}
```

## Firestore Rules (Suggested)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Announcements - Admins can do everything, users can only read published
    match /announcements/{document=**} {
      allow create, update, delete: if request.auth.uid != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ["admin", "administrator"];
      allow read: if request.auth.uid != null;
    }
    
    // Notifications - Users can only read their own
    match /notifications/{document=**} {
      allow create: if request.auth.uid != null;
      allow read: if request.auth.uid != null && resource.data.studentId == request.auth.uid;
      allow update: if request.auth.uid != null && resource.data.studentId == request.auth.uid;
      allow delete: if request.auth.uid != null && resource.data.studentId == request.auth.uid;
    }
    
    // AnnouncementReadStatus - Users can only read/write their own
    match /announcementReadStatus/{document=**} {
      allow create, read, write: if request.auth.uid != null && resource.data.userId == request.auth.uid;
    }
    
    // Users - Authenticated users can read all (for recipient queries)
    match /users/{document=**} {
      allow read: if request.auth.uid != null;
      allow write: if request.auth.uid == resource.id;
    }
  }
}
```

## Indexing Requirements

The system uses these queries that may need Firestore indexes:

1. **Student Announcements Query**
```
Collection: announcements
Where: status == "Published"
Where: recipients array-contains "All Students"
OrderBy: publishedAt (desc)
```

2. **Staff Announcements Query**
```
Collection: announcements
Where: status == "Published"
Where: recipients array-contains "All Clinic Staff"
OrderBy: publishedAt (desc)
```

3. **User Notifications Query**
```
Collection: notifications
Where: studentId == userId
OrderBy: createdAt (desc)
```

4. **Unread Notifications Count**
```
Collection: notifications
Where: studentId == userId
Where: isRead == false
```

5. **Admin Announcements**
```
Collection: announcements
Where: status == filter (optional)
OrderBy: createdAt (desc)
```

## Data Flow

### When Admin Creates and Publishes Announcement

1. Admin fills form with:
   - title, message, category, recipients, priority, status

2. Frontend sends POST to `/api/announcements`

3. Backend:
   - Validates admin role
   - Creates document in `announcements` collection
   - Calls `createAnnouncementNotifications()` if status is "Published"
   
4. `createAnnouncementNotifications()`:
   - Queries all users matching recipient criteria
   - For each user, creates record in `notifications` collection
   - Sets isRead: false

5. Frontend (Student/Staff Dashboard):
   - Real-time listener detects new announcements
   - Checks if published in last 60 seconds
   - Shows NotificationPopup component
   - Automatically adds announcement to list

6. User views announcement:
   - Clicks announcement to open detail modal
   - Frontend calls POST `/api/announcements/:id/read`
   - Backend creates record in `announcementReadStatus`
   - Frontend updates UI to mark as read

### When Admin Publishes Draft

1. Admin edits draft announcement
2. Changes status to "Published"
3. Frontend sends PUT to `/api/announcements/:id` with new status
4. Backend:
   - Updates status to "Published"
   - Gets updated announcement data
   - Calls `createAnnouncementNotifications()`
5. Same flow as above

## Performance Characteristics

| Operation | Time | Notes |
|-----------|------|-------|
| Create Announcement | <100ms | Simple document write |
| Get Announcements (admin) | 100-500ms | Depends on result size |
| Get User Announcements | 100-300ms | Filtered by recipients |
| Publish Announcement | 500ms - 2s | Scales with number of recipients |
| Create Notifications | 500ms - 2s | Uses batch writes |
| Real-time Listener Update | <100ms | Firestore listener response |

## Scaling Considerations

- **Small Institution** (50-500 users):
  - No special optimization needed
  - Single batch write handles all users
  - Listener performance is fine

- **Medium Institution** (500-5000 users):
  - Consider pagination for admin view
  - Batch writes may take 2-5 seconds
  - Multiple listeners may need optimization

- **Large Institution** (5000+ users):
  - Use Cloud Functions for async notification creation
  - Implement notification queue system
  - Consider eventual consistency approach
  - Optimize listener queries with collection groups

## Error Handling

The system handles these error scenarios:

| Error | Handling |
|-------|----------|
| Unauthorized user creates announcement | 403 Forbidden returned |
| Invalid recipient list | 400 Bad Request returned |
| Announcement not found | 404 Not Found returned |
| Database connection fails | Error caught and returned to frontend |
| Notification creation fails | Announcement still published, notifications retried |
| Real-time listener fails | Error shown in console, page shows cached data |
