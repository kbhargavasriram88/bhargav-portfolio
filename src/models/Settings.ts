import mongoose, { Schema } from "mongoose";
import type { PortfolioSettings } from "@/lib/portfolio-content";

const SettingsSchema = new Schema<PortfolioSettings>(
  {
    hero: {
      heading: String,
      subheading: String,
      description: String,
      resumeUrl: String,
      profileImageUrl: String,
      availableForHire: Boolean,
    },
    about: {
      journey: String,
      careerGoals: String,
      education: [{ title: String, status: String, _id: false }],
    },
    socialLinks: { github: String, linkedin: String, email: String, whatsapp: String },
    certificates: { enabled: Boolean, title: String, description: String },
  },
  { timestamps: true }
);

export default mongoose.models.Settings as mongoose.Model<PortfolioSettings> | undefined
  ?? mongoose.model<PortfolioSettings>("Settings", SettingsSchema);
