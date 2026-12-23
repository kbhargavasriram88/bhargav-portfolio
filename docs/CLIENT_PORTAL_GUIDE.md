# Creative Client Portal Operating Guide

Welcome to the **Bhargav Sri Ram — Video Editor** Client Portal (`/video-editor/client-portal`).

> **Note on External Configuration:** Automated invitation/reset emails require **Resend** (`RESEND_API_KEY`), and private draft video playback, raw file uploads, and deliverable downloads require **Cloudinary** (`CLOUDINARY_*`). If these are not yet configured by the administrator, those specific workflows will be unavailable.

---

## 1. Accepting an Invitation & Setting Up Your Account
1. Open the invitation link provided by the administrator (`/video-editor/client-portal/setup-account?token=...`).
2. Invitation links expire after **72 hours** and are single-use.
3. Verify your details, choose a strong password, and complete setup.
4. Note your assigned **Creative Client ID** (format: `VE-XXXXXXXX`).

---

## 2. Logging In & Password Recovery
- **Login:** Go to `/video-editor/client-portal/login` and sign in with either your **Creative Client ID** (`VE-XXXXXXXX`) or your registered **email address**, plus your password.
- **Forgot Password:** Use `/video-editor/client-portal/forgot-password` to request a 1-hour password-reset link.
- **Profile & Password Change:** Update your profile or change your password inside **Profile / Settings** (`/video-editor/client-portal/profile`, `/video-editor/client-portal/settings`). Changing your password invalidates older sessions.

---

## 3. Projects, Milestones, Files & Messaging
- **Dashboard (`/video-editor/client-portal/dashboard`):** View active projects, unread messages, notifications, and review status.
- **Projects (`/video-editor/client-portal/projects`):** Open any assigned project to inspect its workflow status, milestones, and deliverables.
- **Files (`/video-editor/client-portal/files` & `uploads`):** Upload raw footage or brand assets directly via authenticated signed upload *(when Cloudinary is configured)*.
- **Messages (`/video-editor/client-portal/messages`):** Communicate directly with the editor per project.
- **Notifications (`/video-editor/client-portal/notifications`):** Track draft publications, replies, and deliverable releases.

---

## 4. Video Review, Timestamp Comments, Revisions & Approvals
1. **Open Review Studio (`/video-editor/client-portal/review`):** Select a project draft to open the interactive review studio.
2. **Watch & Seek:** Play the private draft video *(requires Cloudinary)* and click any timestamped comment to jump directly to that frame/time.
3. **Add Timestamp Comments:** Pause or scrub to a moment, capture the timestamp (`MM:SS`), and submit feedback or replies.
4. **Request Revisions:** Group feedback into a formal revision request (`/video-editor/client-portal/revisions`). When Version 2 is published, Version 1 comments remain preserved in history.
5. **Approve & Download:** Submit draft approval or final approval, then download released final deliverables from **Downloads** (`/video-editor/client-portal/downloads`) using authorized, time-limited download links.
