import mongoose, { Schema, Document, Types } from "mongoose";
import type {
  ConfigLifecycleState,
  CouponRedemptionState,
  DisclosureState,
  LocalizedText,
} from "@/lib/onboarding/types";

const LocalizedSchema = new Schema(
  {
    en: { type: String, required: true, trim: true, maxlength: 500 },
    te: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false }
);

// ── 1. CatalogFeature ───────────────────────────────────────────────────────

const OptionalLocalizedSchema = new Schema(
  {
    en: { type: String, default: "", trim: true, maxlength: 500 },
    te: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false }
);

export const FEATURE_CATEGORIES = [
  "base",
  "page",
  "function",
  "design",
  "integration",
  "infrastructure",
  "maintenance",
] as const;
export type FeatureCategory = (typeof FEATURE_CATEGORIES)[number];

export const BILLING_GROUPS = [
  "ONE_TIME_DEVELOPMENT",
  "RECURRING_INFRASTRUCTURE",
  "RECURRING_MAINTENANCE",
  "PASS_THROUGH",
] as const;
export type BillingGroup = (typeof BILLING_GROUPS)[number];

export interface FeatureTierDef {
  key: string;
  label: LocalizedText;
  description?: LocalizedText;
}

export interface ICatalogFeature extends Document {
  key: string;
  category: FeatureCategory;
  billingGroup: BillingGroup;
  name: LocalizedText;
  description: LocalizedText;
  scopeDescription: LocalizedText;
  applicableBusinessTypeKeys: string[]; // empty = all types
  isBase: boolean;
  isRequired: boolean;
  isRecommended: boolean;
  isDefaultSelected: boolean;
  quantityConfig: {
    enabled: boolean;
    min: number;
    max: number;
    defaultQty: number;
  };
  tiers: FeatureTierDef[];
  dependencyKeys: string[];
  conflictKeys: string[];
  sortOrder: number;
  status: ConfigLifecycleState;
  publishedVersion: number;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const CatalogFeatureSchema = new Schema<ICatalogFeature>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/,
    },
    category: { type: String, enum: FEATURE_CATEGORIES, required: true },
    billingGroup: {
      type: String,
      enum: BILLING_GROUPS,
      default: "ONE_TIME_DEVELOPMENT",
    },
    name: { type: LocalizedSchema, required: true },
    description: { type: OptionalLocalizedSchema, default: () => ({}) },
    scopeDescription: {
      type: OptionalLocalizedSchema,
      default: () => ({}),
    },
    applicableBusinessTypeKeys: { type: [String], default: [] },
    isBase: { type: Boolean, default: false },
    isRequired: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false },
    isDefaultSelected: { type: Boolean, default: false },
    quantityConfig: {
      enabled: { type: Boolean, default: false },
      min: { type: Number, default: 1 },
      max: { type: Number, default: 100 },
      defaultQty: { type: Number, default: 1 },
    },
    tiers: { type: Schema.Types.Mixed, default: [] },
    dependencyKeys: { type: [String], default: [] },
    conflictKeys: { type: [String], default: [] },
    sortOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    publishedVersion: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

CatalogFeatureSchema.index({ status: 1, category: 1, sortOrder: 1 });

// ── 2. CatalogVersion (Immutable Published Snapshot) ────────────────────────

export interface ICatalogVersion extends Document {
  versionNumber: number;
  features: Record<string, unknown>[];
  checksum: string;
  publishedAt: Date;
  publishedBy: Types.ObjectId;
}

const CatalogVersionSchema = new Schema<ICatalogVersion>(
  {
    versionNumber: { type: Number, required: true, unique: true, min: 1 },
    features: { type: Schema.Types.Mixed, required: true },
    checksum: { type: String, required: true },
    publishedAt: { type: Date, default: Date.now },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// ── 3. PricingRuleVersion ───────────────────────────────────────────────────

export const PRICING_MODES = [
  "FIXED",
  "FREE",
  "QUANTITY",
  "TIER",
  "CUSTOM",
  "RECURRING",
] as const;
export type PricingMode = (typeof PRICING_MODES)[number];

export const RECURRING_PERIODS = [
  "NONE",
  "MONTHLY",
  "QUARTERLY",
  "ANNUAL",
] as const;
export type RecurringPeriod = (typeof RECURRING_PERIODS)[number];

export interface IPricingRuleVersion extends Document {
  featureKey: string;
  currency: "INR";
  mode: PricingMode;
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeKey?: string | null;
  tierKey?: string | null;
  amountPaise: number | null; // Integer paise; null ONLY when mode === "CUSTOM"
  recurringPeriod: RecurringPeriod;
  discountEligible: boolean;
  includedInBase: boolean;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  versionNumber: number;
  status: ConfigLifecycleState;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const PricingRuleVersionSchema = new Schema<IPricingRuleVersion>(
  {
    featureKey: { type: String, required: true, lowercase: true, trim: true },
    currency: { type: String, enum: ["INR"], default: "INR" },
    mode: { type: String, enum: PRICING_MODES, required: true },
    scope: {
      type: String,
      enum: ["GLOBAL", "BUSINESS_TYPE"],
      default: "GLOBAL",
    },
    businessTypeKey: { type: String, lowercase: true, trim: true, default: null },
    tierKey: { type: String, lowercase: true, trim: true, default: null },
    amountPaise: { type: Number, default: null }, // validated as integer >= 0 in service
    recurringPeriod: {
      type: String,
      enum: RECURRING_PERIODS,
      default: "NONE",
    },
    discountEligible: { type: Boolean, default: true },
    includedInBase: { type: Boolean, default: false },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date, default: null },
    versionNumber: { type: Number, default: 1, min: 1 },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

PricingRuleVersionSchema.index({
  featureKey: 1,
  status: 1,
  scope: 1,
  businessTypeKey: 1,
  tierKey: 1,
});

// ── 4. InfrastructurePackage ────────────────────────────────────────────────

export interface IInfrastructurePackage extends Document {
  key: string;
  kind: "DOMAIN" | "HOSTING" | "MAINTENANCE" | "BUNDLE";
  name: LocalizedText;
  description: LocalizedText;
  period: "ONE_TIME" | "MONTHLY" | "ANNUAL";
  amountPaise: number;
  includedScope: string[];
  status: ConfigLifecycleState;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const InfrastructurePackageSchema = new Schema<IInfrastructurePackage>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    kind: {
      type: String,
      enum: ["DOMAIN", "HOSTING", "MAINTENANCE", "BUNDLE"],
      required: true,
    },
    name: { type: LocalizedSchema, required: true },
    description: { type: OptionalLocalizedSchema, default: () => ({}) },
    period: {
      type: String,
      enum: ["ONE_TIME", "MONTHLY", "ANNUAL"],
      default: "ANNUAL",
    },
    amountPaise: { type: Number, required: true, min: 0 },
    includedScope: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ── 5. CouponVersion & CouponRedemption ─────────────────────────────────────

export interface ICouponVersion extends Document {
  code: string;
  versionNumber: number;
  discountType: "FIXED_PAISE" | "PERCENTAGE";
  value: number; // integer paise for FIXED_PAISE; integer 1..100 for PERCENTAGE
  validFrom: Date;
  validTo?: Date | null;
  minEligibleSubtotalPaise: number;
  maxDiscountPaise?: number | null;
  globalUsageLimit?: number | null;
  perClientUsageLimit: number;
  currentUsageCount: number;
  eligibleCategoryKeys: string[];
  eligibleBusinessTypeKeys: string[];
  eligibleClientIds: Types.ObjectId[];
  stackable: boolean;
  stackGroup: string;
  stackPriority: number;
  status: ConfigLifecycleState;
  createdBy?: Types.ObjectId | null;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CouponVersionSchema = new Schema<ICouponVersion>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^[A-Z0-9_-]{3,40}$/,
    },
    versionNumber: { type: Number, default: 1, min: 1 },
    discountType: {
      type: String,
      enum: ["FIXED_PAISE", "PERCENTAGE"],
      required: true,
    },
    value: { type: Number, required: true, min: 1 },
    validFrom: { type: Date, default: Date.now },
    validTo: { type: Date, default: null },
    minEligibleSubtotalPaise: { type: Number, default: 0, min: 0 },
    maxDiscountPaise: { type: Number, default: null },
    globalUsageLimit: { type: Number, default: null },
    perClientUsageLimit: { type: Number, default: 1, min: 1 },
    currentUsageCount: { type: Number, default: 0, min: 0 },
    eligibleCategoryKeys: { type: [String], default: [] },
    eligibleBusinessTypeKeys: { type: [String], default: [] },
    eligibleClientIds: {
      type: [Schema.Types.ObjectId],
      ref: "DevelopmentClient",
      default: [],
    },
    stackable: { type: Boolean, default: false },
    stackGroup: { type: String, default: "DEFAULT", trim: true },
    stackPriority: { type: Number, default: 100 },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export interface ICouponRedemption extends Document {
  couponId: Types.ObjectId;
  couponCode: string;
  clientId: Types.ObjectId;
  requestId: Types.ObjectId;
  quoteVersionId?: Types.ObjectId | null;
  state: CouponRedemptionState;
  discountPaise: number;
  reservedAt: Date;
  consumedAt?: Date | null;
  releasedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CouponRedemptionSchema = new Schema<ICouponRedemption>(
  {
    couponId: {
      type: Schema.Types.ObjectId,
      ref: "CouponVersion",
      required: true,
    },
    couponCode: { type: String, required: true, uppercase: true, trim: true },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
    },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
    },
    quoteVersionId: { type: Schema.Types.ObjectId, default: null },
    state: {
      type: String,
      enum: ["RESERVED", "CONSUMED", "RELEASED", "VOID"],
      default: "RESERVED",
    },
    discountPaise: { type: Number, required: true, min: 0 },
    reservedAt: { type: Date, default: Date.now },
    consumedAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CouponRedemptionSchema.index({ couponId: 1, clientId: 1, state: 1 });
CouponRedemptionSchema.index({ requestId: 1, state: 1 });

// ── 6. PricingDisclosure ────────────────────────────────────────────────────

export interface IPricingDisclosure extends Document {
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  state: DisclosureState;
  clientReason?: string;
  adminNote?: string;
  requestedAt: Date;
  reviewedAt?: Date | null;
  reviewedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const PricingDisclosureSchema = new Schema<IPricingDisclosure>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      unique: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    state: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "REVOKED"],
      default: "PENDING",
    },
    clientReason: { type: String, trim: true, maxlength: 500, default: "" },
    adminNote: { type: String, trim: true, maxlength: 500, default: "" },
    requestedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

PricingDisclosureSchema.index({ state: 1, requestedAt: -1 });

// ── Exports ─────────────────────────────────────────────────────────────────

if (process.env.NODE_ENV === "development") {
  // A dev server may still hold models compiled with the old required description field.
  for (const name of ["CatalogFeature", "InfrastructurePackage"]) {
    const description = mongoose.models[name]?.schema.path("description") as
      | { schema?: Schema }
      | undefined;
    if (description?.schema?.path("en")?.options.required) {
      mongoose.deleteModel(name);
    }
  }
}

export const CatalogFeature =
  mongoose.models.CatalogFeature ||
  mongoose.model<ICatalogFeature>("CatalogFeature", CatalogFeatureSchema);

export const CatalogVersion =
  mongoose.models.CatalogVersion ||
  mongoose.model<ICatalogVersion>("CatalogVersion", CatalogVersionSchema);

export const PricingRuleVersion =
  mongoose.models.PricingRuleVersion ||
  mongoose.model<IPricingRuleVersion>(
    "PricingRuleVersion",
    PricingRuleVersionSchema
  );

export const InfrastructurePackage =
  mongoose.models.InfrastructurePackage ||
  mongoose.model<IInfrastructurePackage>(
    "InfrastructurePackage",
    InfrastructurePackageSchema
  );

export const CouponVersion =
  mongoose.models.CouponVersion ||
  mongoose.model<ICouponVersion>("CouponVersion", CouponVersionSchema);

export const CouponRedemption =
  mongoose.models.CouponRedemption ||
  mongoose.model<ICouponRedemption>("CouponRedemption", CouponRedemptionSchema);

export const PricingDisclosure =
  mongoose.models.PricingDisclosure ||
  mongoose.model<IPricingDisclosure>(
    "PricingDisclosure",
    PricingDisclosureSchema
  );
