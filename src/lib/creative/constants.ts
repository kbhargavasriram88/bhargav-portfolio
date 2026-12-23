export const CLIENT_PROJECT_STATUSES = [
  "APPROVED",
  "AWAITING_ASSETS",
  "ASSETS_RECEIVED",
  "PLANNING",
  "TRANSCRIPTION",
  "ROUGH_CUT",
  "CREATIVE_EDITING",
  "CAPTIONS_AND_MOTION_GRAPHICS",
  "AUDIO_AND_VISUAL_ENHANCEMENT",
  "DRAFT_READY",
  "CLIENT_REVIEW",
  "REVISION_REQUESTED",
  "REVISION_IN_PROGRESS",
  "FINAL_APPROVAL",
  "COMPLETED",
  "DELIVERED",
  "ON_HOLD",
  "CANCELLED",
] as const;

export type ClientProjectStatus = (typeof CLIENT_PROJECT_STATUSES)[number];

export const MILESTONE_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "AWAITING_CLIENT",
  "COMPLETED",
  "ON_HOLD",
] as const;

export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const DRAFT_VERSION_STATES = [
  "UPLOADING",
  "PROCESSING",
  "DRAFT",
  "READY_FOR_REVIEW",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
  "SUPERSEDED",
  "ARCHIVED",
] as const;

export type DraftVersionState = (typeof DRAFT_VERSION_STATES)[number];

export const COMMENT_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "REOPENED",
] as const;

export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const REVISION_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
  "IN_PROGRESS",
  "READY_FOR_REVIEW",
  "COMPLETED",
  "CANCELLED",
] as const;

export type RevisionStatus = (typeof REVISION_STATUSES)[number];
