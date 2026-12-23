# Administrator Operating Guide — Bhargav Workspace

**Bhargav Workspace** is the unified administrative control panel for both **Bhargav Tech 4.0** (Developer Portfolio) and **Bhargav Sri Ram — Video Editor** (Creative Studio).

---

## 1. Accessing & Switching Workspaces
1. Navigate to `/login` and sign in with your Administrator credentials (`role: "admin"`).
2. You are routed to `/admin` (**Unified Overview**), which displays combined metrics across Developer and Creative workspaces.
3. Use the left sidebar to switch between:
   - **Overview** (`/admin`)
   - **Development Workspace** (`/admin/development`, plus `/admin/projects`, `/admin/services`, `/admin/skills`, `/admin/experience`, `/admin/certificates`, `/admin/testimonials`, `/admin/requests`, `/admin/freelance`, `/admin/messages`, `/admin/settings`)
   - **Creative Studio Workspace** (`/admin/creative`, `/admin/creative/requests`, `/admin/creative/clients`, `/admin/creative/projects`, `/admin/creative/content`)

---

## 2. Managing Developer Portfolio Content
All existing developer portfolio features remain preserved under the **Development Workspace** routes (`/admin/development` and existing `/admin/*` pages). Manage projects, developer services/pricing, skills, experience, certificates, testimonials, website requests, messages, and site settings as before.

---

## 3. Managing Creative Portfolio Content (`/admin/creative/content`)
- **Creative Settings:** Update showreel YouTube/media URL, creative bio, availability status, and visibility toggles.
- **Creative Video Projects:** Create, edit, publish, unpublish, or archive portfolio items. YouTube URLs are validated and parsed safely; only `PUBLISHED` items appear on `/video-editor` and `/video-editor/work`.
- **Thumbnails & Graphics:** Manage thumbnail and graphic design showcase items.
- **Tools & Skills:** Add or manage editing/design software badges (`addCreativeToolAdmin`).
- **Services & Future Pricing:** All creative packages currently default to `CUSTOM_QUOTE` (`pricingStatus: "CUSTOM_QUOTE"`). Do not publish finalized prices until approved.

---

## 4. Handling Editing Requests & Client Provisioning
1. **Review Requests (`/admin/creative/requests`):**
   - Inspect incoming bilingual requests (`CR-...` reference IDs), service-specific answers, reference links, and deadlines.
   - Update workflow status (`NEW`, `UNDER_REVIEW`, `QUOTED`, `APPROVED`, `DECLINED`, `CONVERTED`) and internal notes.
2. **Invite Clients (`/admin/creative/clients`):**
   - Issue a time-limited invitation (72-hour expiration). *Requires `RESEND_API_KEY` for automated email delivery.*
   - When accepted, the client receives a `VE-XXXXXXXX` Creative Client ID.
   - You can suspend/reactivate client accounts or revoke invitations at any time.
3. **Convert Requests to Projects (`/admin/creative/projects`):**
   - Convert an approved request into a `CreativeClientProject` with milestones, assign the client's `ProjectMembership`, and manage project status.

---

## 5. Video Drafts, Timestamp Feedback, Revisions & Deliverables
*(Private draft uploads and signed playback/downloads require `CLOUDINARY_*` environment variables.)*
1. **Upload Draft Version:** Initiate a signed authenticated upload for a project draft (`initiateDraftVersionUploadAdmin`), then publish it for client review (`publishDraftVersionForReviewAdmin`).
2. **Respond to Timestamp Comments:** View client timestamped comments on each draft version, update comment statuses (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `REOPENED`), and reply.
3. **Manage Revisions:** Track formal revision requests (`REQUESTED` -> `IN_PROGRESS` -> `READY_FOR_REVIEW` -> `COMPLETED`), publish Version 2+ while preserving earlier version feedback.
4. **Release Final Deliverables:** Once final approval is granted, release deliverables (`releaseDeliverableAdmin`) so the authorized client can download them via time-limited signed URLs.
