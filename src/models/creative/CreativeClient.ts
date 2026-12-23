import mongoose, { Schema, Document, Types } from "mongoose";

export const ACCOUNT_STATUSES = ["INVITED", "ACTIVE", "SUSPENDED", "DISABLED"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export interface ICreativeClientProfile extends Document {
  userId: Types.ObjectId;
  clientId: string;
  fullName: string;
  email: string;
  phone?: string;
  businessName?: string;
  channelName?: string;
  accountStatus: AccountStatus;
  preferredLanguage: "en" | "te";
  themePreference: "system" | "light" | "dark";
  notificationPrefs: {
    emailUpdates: boolean;
    projectUpdates: boolean;
  };
  sessionVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeClientProfileSchema = new Schema<ICreativeClientProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    clientId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^VE-[A-Z0-9]{8}$/,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 150 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    businessName: { type: String, trim: true, maxlength: 150, default: "" },
    channelName: { type: String, trim: true, maxlength: 150, default: "" },
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, default: "ACTIVE" },
    preferredLanguage: { type: String, enum: ["en", "te"], default: "en" },
    themePreference: { type: String, enum: ["system", "light", "dark"], default: "system" },
    notificationPrefs: {
      emailUpdates: { type: Boolean, default: true },
      projectUpdates: { type: Boolean, default: true },
    },
    sessionVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

CreativeClientProfileSchema.index({ email: 1 });

export interface IServiceMembership extends Document {
  userId: Types.ObjectId;
  serviceCategory: "DEVELOPMENT" | "CREATIVE";
  status: "ACTIVE" | "SUSPENDED" | "REVOKED";
  approvedBy?: Types.ObjectId;
  approvedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceMembershipSchema = new Schema<IServiceMembership>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    serviceCategory: { type: String, enum: ["DEVELOPMENT", "CREATIVE"], required: true },
    status: { type: String, enum: ["ACTIVE", "SUSPENDED", "REVOKED"], default: "ACTIVE" },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ServiceMembershipSchema.index({ userId: 1, serviceCategory: 1 }, { unique: true });

export interface ICreativeInvitation extends Document {
  tokenHash: string;
  email: string;
  requestId?: Types.ObjectId;
  serviceCategory: "CREATIVE";
  issuedBy: Types.ObjectId;
  expiresAt: Date;
  consumedAt?: Date | null;
  revokedAt?: Date | null;
  createdAt: Date;
}

const CreativeInvitationSchema = new Schema<ICreativeInvitation>(
  {
    tokenHash: { type: String, required: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    requestId: { type: Schema.Types.ObjectId, ref: "CreativeRequest" },
    serviceCategory: { type: String, enum: ["CREATIVE"], default: "CREATIVE" },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CreativeInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
CreativeInvitationSchema.index({ email: 1, createdAt: -1 });

export interface IPasswordResetToken extends Document {
  tokenHash: string;
  userId: Types.ObjectId;
  portalScope: "CREATIVE";
  expiresAt: Date;
  consumedAt?: Date | null;
  createdAt: Date;
}

const PasswordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    portalScope: { type: String, enum: ["CREATIVE"], default: "CREATIVE" },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CreativeClientProfile =
  mongoose.models.CreativeClientProfile ||
  mongoose.model<ICreativeClientProfile>("CreativeClientProfile", CreativeClientProfileSchema);

export const ServiceMembership =
  mongoose.models.ServiceMembership ||
  mongoose.model<IServiceMembership>("ServiceMembership", ServiceMembershipSchema);

export const CreativeInvitation =
  mongoose.models.CreativeInvitation ||
  mongoose.model<ICreativeInvitation>("CreativeInvitation", CreativeInvitationSchema);

export const PasswordResetToken =
  mongoose.models.PasswordResetToken ||
  mongoose.model<IPasswordResetToken>("PasswordResetToken", PasswordResetTokenSchema);
