import mongoose, { Schema, Document, Types } from "mongoose";

// ── 1. DevelopmentClient ────────────────────────────────────────────────────

export const DEV_CLIENT_ACCOUNT_STATUSES = [
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "DISABLED",
] as const;
export type DevClientAccountStatus = (typeof DEV_CLIENT_ACCOUNT_STATUSES)[number];

export interface IDevelopmentClient extends Document {
  clientCode: string;
  userId: Types.ObjectId;
  fullName: string;
  authorizedRepresentative?: string;
  organizationName?: string;
  email: string;
  emailVerifiedAt?: Date | null;
  phone?: string;
  whatsapp?: string;
  location?: string;
  accountStatus: DevClientAccountStatus;
  preferredLanguage: "en" | "te";
  themePreference: "system" | "light" | "dark";
  notificationPrefs: {
    emailUpdates: boolean;
    whatsappOptIn: boolean;
  };
  sessionVersion: number;
  source: "SELF_REGISTERED" | "ADMIN_CREATED" | "MIGRATED";
  createdBy?: Types.ObjectId | null;
  legacyReferences: string[];
  createdAt: Date;
  updatedAt: Date;
}

const DevelopmentClientSchema = new Schema<IDevelopmentClient>(
  {
    clientCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^DEV-[A-Z0-9]{8}$/,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 150 },
    authorizedRepresentative: { type: String, trim: true, maxlength: 150, default: "" },
    organizationName: { type: String, trim: true, maxlength: 200, default: "" },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 200,
    },
    emailVerifiedAt: { type: Date, default: null },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    whatsapp: { type: String, trim: true, maxlength: 30, default: "" },
    location: { type: String, trim: true, maxlength: 250, default: "" },
    accountStatus: {
      type: String,
      enum: DEV_CLIENT_ACCOUNT_STATUSES,
      default: "PENDING_VERIFICATION",
    },
    preferredLanguage: { type: String, enum: ["en", "te"], default: "en" },
    themePreference: {
      type: String,
      enum: ["system", "light", "dark"],
      default: "system",
    },
    notificationPrefs: {
      emailUpdates: { type: Boolean, default: true },
      whatsappOptIn: { type: Boolean, default: false },
    },
    sessionVersion: { type: Number, default: 1 },
    source: {
      type: String,
      enum: ["SELF_REGISTERED", "ADMIN_CREATED", "MIGRATED"],
      default: "SELF_REGISTERED",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    legacyReferences: { type: [String], default: [] },
  },
  { timestamps: true }
);

DevelopmentClientSchema.index({ email: 1 }, { unique: true });
DevelopmentClientSchema.index({ accountStatus: 1, createdAt: -1 });

// ── 2. OnboardingEmailVerification ──────────────────────────────────────────

export interface IOnboardingEmailVerification extends Document {
  email: string;
  userId: Types.ObjectId;
  clientId: Types.ObjectId;
  tokenHash: string;
  codeHash: string;
  purpose: "VERIFY_EMAIL" | "CLAIM_ACCOUNT";
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  consumedAt?: Date | null;
  createdAt: Date;
}

const OnboardingEmailVerificationSchema = new Schema<IOnboardingEmailVerification>(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    codeHash: { type: String, required: true },
    purpose: {
      type: String,
      enum: ["VERIFY_EMAIL", "CLAIM_ACCOUNT"],
      default: "VERIFY_EMAIL",
    },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

OnboardingEmailVerificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);
OnboardingEmailVerificationSchema.index({ email: 1, createdAt: -1 });

// ── 3. OnboardingDraft ──────────────────────────────────────────────────────

export const DRAFT_STATUSES = [
  "ACTIVE",
  "SUBMITTED",
  "EXPIRED",
  "ABANDONED",
] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export interface IOnboardingDraft extends Document {
  draftCode: string;
  ownerType: "GUEST" | "CLIENT";
  guestSessionHash?: string | null;
  clientId?: Types.ObjectId | null;
  userId?: Types.ObjectId | null;
  language: "en" | "te";
  currentStep: number;
  categoryId?: Types.ObjectId | null;
  businessTypeId?: Types.ObjectId | null;
  questionnaireVersionId?: Types.ObjectId | null;
  catalogVersionId?: Types.ObjectId | null;
  stepData: Record<string, unknown>;
  answers: Record<string, unknown>;
  selectedFeatures: Array<{
    featureKey: string;
    quantity?: number;
    tierKey?: string;
  }>;
  revision: number;
  status: DraftStatus;
  submittedRequestId?: Types.ObjectId | null;
  claimedAt?: Date | null;
  lastSavedAt: Date;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const OnboardingDraftSchema = new Schema<IOnboardingDraft>(
  {
    draftCode: { type: String, required: true, unique: true, trim: true },
    ownerType: { type: String, enum: ["GUEST", "CLIENT"], required: true },
    guestSessionHash: { type: String, default: null, index: true },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      default: null,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    language: { type: String, enum: ["en", "te"], default: "en" },
    currentStep: { type: Number, min: 1, max: 7, default: 1 },
    categoryId: { type: Schema.Types.ObjectId, default: null },
    businessTypeId: { type: Schema.Types.ObjectId, default: null },
    questionnaireVersionId: { type: Schema.Types.ObjectId, default: null },
    catalogVersionId: { type: Schema.Types.ObjectId, default: null },
    stepData: { type: Schema.Types.Mixed, default: {} },
    answers: { type: Schema.Types.Mixed, default: {} },
    selectedFeatures: {
      type: [
        {
          featureKey: { type: String, required: true },
          quantity: { type: Number, default: 1 },
          tierKey: { type: String, default: "" },
        },
      ],
      default: [],
    },
    revision: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: DRAFT_STATUSES, default: "ACTIVE" },
    submittedRequestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      default: null,
    },
    claimedAt: { type: Date, default: null },
    lastSavedAt: { type: Date, default: Date.now },
    // TTL index cleans up expired unclaimed guest drafts automatically when expiresAt is set
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

OnboardingDraftSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
OnboardingDraftSchema.index({ clientId: 1, status: 1, updatedAt: -1 });

// ── 4. RequestVersion (Immutable Submitted Requirements Snapshot) ───────────

export interface IRequestVersion extends Document {
  requestId: Types.ObjectId;
  requestCode: string;
  versionNumber: number;
  clientId: Types.ObjectId;
  categoryId?: Types.ObjectId | null;
  businessTypeId?: Types.ObjectId | null;
  questionnaireVersionId?: Types.ObjectId | null;
  catalogVersionId?: Types.ObjectId | null;
  snapshot: Record<string, unknown>;
  checksum: string;
  source: "CLIENT_SUBMIT" | "ADMIN_CREATED" | "REVISION";
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const RequestVersionSchema = new Schema<IRequestVersion>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
    },
    requestCode: { type: String, required: true, trim: true },
    versionNumber: { type: Number, required: true, min: 1 },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
    },
    categoryId: { type: Schema.Types.ObjectId, default: null },
    businessTypeId: { type: Schema.Types.ObjectId, default: null },
    questionnaireVersionId: { type: Schema.Types.ObjectId, default: null },
    catalogVersionId: { type: Schema.Types.ObjectId, default: null },
    snapshot: { type: Schema.Types.Mixed, required: true },
    checksum: { type: String, required: true },
    source: {
      type: String,
      enum: ["CLIENT_SUBMIT", "ADMIN_CREATED", "REVISION"],
      default: "CLIENT_SUBMIT",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RequestVersionSchema.index(
  { requestId: 1, versionNumber: 1 },
  { unique: true }
);
RequestVersionSchema.index({ clientId: 1, createdAt: -1 });

// ── 5. OnboardingActivityEvent ──────────────────────────────────────────────

export interface IOnboardingActivityEvent extends Document {
  actorId?: Types.ObjectId | null;
  actorRole: "guest" | "development_client" | "admin" | "system";
  entityType: string;
  entityId: string;
  action: string;
  fromState?: string;
  toState?: string;
  reason?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const OnboardingActivityEventSchema = new Schema<IOnboardingActivityEvent>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorRole: {
      type: String,
      enum: ["guest", "development_client", "admin", "system"],
      required: true,
    },
    entityType: { type: String, required: true, trim: true, maxlength: 80 },
    entityId: { type: String, required: true, trim: true, maxlength: 120 },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    fromState: { type: String, trim: true, maxlength: 60, default: "" },
    toState: { type: String, trim: true, maxlength: 60, default: "" },
    reason: { type: String, trim: true, maxlength: 500, default: "" },
    correlationId: { type: String, trim: true, maxlength: 100, default: "" },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

OnboardingActivityEventSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
OnboardingActivityEventSchema.index({ createdAt: -1 });

// ── 6. OnboardingIdempotencyKey ─────────────────────────────────────────────

export interface IOnboardingIdempotencyKey extends Document {
  key: string;
  scope: string;
  actorKey: string;
  requestHash: string;
  responseStatus: number;
  responseBody: Record<string, unknown>;
  expiresAt: Date;
  createdAt: Date;
}

const OnboardingIdempotencyKeySchema = new Schema<IOnboardingIdempotencyKey>(
  {
    key: { type: String, required: true, trim: true, maxlength: 128 },
    scope: { type: String, required: true, trim: true, maxlength: 80 },
    actorKey: { type: String, required: true, trim: true, maxlength: 128 },
    requestHash: { type: String, required: true },
    responseStatus: { type: Number, required: true },
    responseBody: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

OnboardingIdempotencyKeySchema.index(
  { key: 1, scope: 1, actorKey: 1 },
  { unique: true }
);
OnboardingIdempotencyKeySchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// ── Exports ─────────────────────────────────────────────────────────────────

export const DevelopmentClient =
  mongoose.models.DevelopmentClient ||
  mongoose.model<IDevelopmentClient>("DevelopmentClient", DevelopmentClientSchema);

export const OnboardingEmailVerification =
  mongoose.models.OnboardingEmailVerification ||
  mongoose.model<IOnboardingEmailVerification>(
    "OnboardingEmailVerification",
    OnboardingEmailVerificationSchema
  );

export const OnboardingDraft =
  mongoose.models.OnboardingDraft ||
  mongoose.model<IOnboardingDraft>("OnboardingDraft", OnboardingDraftSchema);

export const RequestVersion =
  mongoose.models.RequestVersion ||
  mongoose.model<IRequestVersion>("RequestVersion", RequestVersionSchema);

export const OnboardingActivityEvent =
  mongoose.models.OnboardingActivityEvent ||
  mongoose.model<IOnboardingActivityEvent>(
    "OnboardingActivityEvent",
    OnboardingActivityEventSchema
  );

export const OnboardingIdempotencyKey =
  mongoose.models.OnboardingIdempotencyKey ||
  mongoose.model<IOnboardingIdempotencyKey>(
    "OnboardingIdempotencyKey",
    OnboardingIdempotencyKeySchema
  );
