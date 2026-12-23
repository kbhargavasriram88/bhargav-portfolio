import mongoose from "mongoose";
import CreativeSettings from "../models/creative/CreativeSettings";
import CreativeService from "../models/creative/CreativeService";
import CreativePackage from "../models/creative/CreativePackage";
import { CreativeFaq } from "../models/creative/CreativeCatalog";
import { DEFAULT_CREATIVE_PACKAGES, DEFAULT_CREATIVE_SERVICES } from "../lib/creative/defaults";
import { CREATIVE_DICTIONARY } from "../lib/i18n/creative";

async function seedCreative() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const allowProd = args.includes("--allow-prod");

  if (process.env.NODE_ENV === "production" && !allowProd) {
    console.error("Refusing to run creative seed in production without --allow-prod.");
    process.exit(1);
  }

  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not defined. Aborting creative seed.");
    process.exit(1);
  }

  const faqsEn = CREATIVE_DICTIONARY.en.faq.items;
  const faqsTe = CREATIVE_DICTIONARY.te.faq.items;

  if (dryRun) {
    console.log("[DRY RUN] Would upsert default CreativeSettings (key=default)");
    console.log(`[DRY RUN] Would upsert ${DEFAULT_CREATIVE_SERVICES.length} CreativeService docs`);
    console.log(`[DRY RUN] Would upsert ${DEFAULT_CREATIVE_PACKAGES.length} CreativePackage docs (CUSTOM_QUOTE)`);
    console.log(`[DRY RUN] Would upsert ${faqsEn.length} CreativeFaq docs`);
    return;
  }

  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB for creative initialization.");

  await CreativeSettings.updateOne(
    { key: "default" },
    {
      $setOnInsert: {
        key: "default",
      },
    },
    { upsert: true }
  );

  for (let i = 0; i < DEFAULT_CREATIVE_SERVICES.length; i++) {
    const svc = DEFAULT_CREATIVE_SERVICES[i];
    await CreativeService.updateOne(
      { slug: svc.slug },
      {
        $setOnInsert: {
          slug: svc.slug,
          iconKey: svc.iconKey,
          title: svc.title,
          description: svc.description,
          deliverables: svc.deliverables,
          relatedCategory: svc.relatedCategory,
          available: true,
          featured: false,
          publicationStatus: "PUBLISHED",
          sortOrder: i + 1,
        },
      },
      { upsert: true }
    );
  }

  for (let i = 0; i < DEFAULT_CREATIVE_PACKAGES.length; i++) {
    const pkg = DEFAULT_CREATIVE_PACKAGES[i];
    await CreativePackage.updateOne(
      { slug: pkg.slug },
      {
        $setOnInsert: {
          slug: pkg.slug,
          category: pkg.category,
          name: pkg.name,
          description: pkg.description,
          pricingType: "CUSTOM_QUOTE",
          priceMinorUnits: null,
          currency: "INR",
          featured: Boolean(pkg.featured),
          publicationStatus: "PUBLISHED",
          sortOrder: i + 1,
        },
      },
      { upsert: true }
    );
  }

  for (let i = 0; i < faqsEn.length; i++) {
    const enItem = faqsEn[i];
    const teItem = faqsTe[i];
    const slug = `faq-${i + 1}`;
    await CreativeFaq.updateOne(
      { slug },
      {
        $setOnInsert: {
          slug,
          question: { en: enItem.question, te: teItem?.question || "" },
          answer: { en: enItem.answer, te: teItem?.answer || "" },
          category: "general",
          visible: true,
          sortOrder: i + 1,
        },
      },
      { upsert: true }
    );
  }

  console.log("Creative initialization completed safely (existing admin edits preserved).");
  await mongoose.disconnect();
}

seedCreative().catch((err) => {
  console.error("Creative seed failed:", err);
  process.exit(1);
});
