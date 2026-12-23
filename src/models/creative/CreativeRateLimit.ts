import mongoose, { Schema, Document } from "mongoose";

export interface ICreativeRateLimit extends Document {
  key: string;
  count: number;
  windowStart: Date;
  expiresAt: Date;
}

const CreativeRateLimitSchema = new Schema<ICreativeRateLimit>(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 1 },
    windowStart: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false }
);

CreativeRateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.CreativeRateLimit ||
  mongoose.model<ICreativeRateLimit>("CreativeRateLimit", CreativeRateLimitSchema);
