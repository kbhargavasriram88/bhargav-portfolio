import type { LocalizedText } from "@/lib/onboarding/types";
import type { FeatureCategory, BillingGroup, PricingMode, RecurringPeriod } from "@/models/onboarding/commercial";

export interface SeedFeatureDef {
  key: string;
  category: FeatureCategory;
  billingGroup: BillingGroup;
  name: LocalizedText;
  description: LocalizedText;
  scopeDescription: LocalizedText;
  applicableBusinessTypeKeys: string[];
  isBase?: boolean;
  isRequired?: boolean;
  isRecommended?: boolean;
  isDefaultSelected?: boolean;
  quantityConfig?: { enabled: boolean; min: number; max: number; defaultQty: number };
  tiers?: Array<{ key: string; label: LocalizedText; description?: LocalizedText }>;
  dependencyKeys?: string[];
  conflictKeys?: string[];
  sortOrder: number;
}

/**
 * Reviewable starter catalog (SRS §7.1, Work Slice B3/C).
 * Always created in DRAFT status; never auto-published and contains zero live prices.
 */
export const INITIAL_DRAFT_CATALOG: SeedFeatureDef[] = [
  {
    key: "base_website",
    category: "base",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Core Responsive Website Foundation", te: "కోర్ రెస్పాన్సివ్ వెబ్‌సైట్ ఫౌండేషన్" },
    description: {
      en: "Responsive layout, navigation, footer, mobile optimization, and core architecture.",
      te: "మొబైల్ & డెస్క్‌టాప్ రెస్పాన్సివ్ లేఅవుట్ మరియు కోర్ ఆర్కిటెక్చర్.",
    },
    scopeDescription: { en: "Includes responsive header/footer, mobile nav, and performance baseline.", te: "" },
    applicableBusinessTypeKeys: [],
    isBase: true,
    isRequired: true,
    isDefaultSelected: true,
    sortOrder: 1,
  },
  {
    key: "home_page",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Home Page", te: "హోమ్ పేజీ" },
    description: { en: "Hero banner, highlights, trust badges, and primary call-to-action.", te: "హీరో బ్యానర్ మరియు ప్రధాన హైలైట్లు." },
    scopeDescription: { en: "Custom landing page tailored to business category.", te: "" },
    applicableBusinessTypeKeys: [],
    isRequired: true,
    isDefaultSelected: true,
    sortOrder: 2,
  },
  {
    key: "about_page",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "About Us Page", te: "మా గురించి పేజీ" },
    description: { en: "Story, mission, credentials, and team overview.", te: "వ్యాపార పరిచయం మరియు వివరాలు." },
    scopeDescription: { en: "Structured brand story section.", te: "" },
    applicableBusinessTypeKeys: [],
    isRecommended: true,
    isDefaultSelected: true,
    sortOrder: 3,
  },
  {
    key: "services_catalog",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Services / Product Showcase", te: "సేవలు / ఉత్పత్తుల ప్రదర్శన" },
    description: { en: "Categorized services, menu items, or product showcase cards.", te: "సేవలు లేదా ఉత్పత్తుల వివరాల ప్రదర్శన." },
    scopeDescription: { en: "Structured catalog pages with clear CTAs.", te: "" },
    applicableBusinessTypeKeys: [],
    isRecommended: true,
    isDefaultSelected: true,
    sortOrder: 4,
  },
  {
    key: "contact_page",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Contact & Map Page", te: "సంప్రదింపు & మ్యాప్ పేజీ" },
    description: { en: "Inquiry form, phone/email details, business hours, and map embed.", te: "విచారణ ఫారం, ఫోన్ మరియు లొకేషన్ మ్యాప్." },
    scopeDescription: { en: "Validated inquiry form with spam protection.", te: "" },
    applicableBusinessTypeKeys: [],
    isRequired: true,
    isDefaultSelected: true,
    sortOrder: 5,
  },
  {
    key: "additional_pages",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Additional Content Pages", te: "అదనపు కంటెంట్ పేజీలు" },
    description: { en: "Extra custom pages (e.g., Team, FAQ, Packages, Policies).", te: "అదనపు కస్టమ్ పేజీలు." },
    scopeDescription: { en: "Priced per additional page.", te: "" },
    applicableBusinessTypeKeys: [],
    quantityConfig: { enabled: true, min: 1, max: 25, defaultQty: 2 },
    sortOrder: 6,
  },
  {
    key: "portfolio_gallery",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Portfolio & Photo/Video Gallery", te: "పోర్ట్‌ఫోలియో & ఫోటో/వీడియో గ్యాలరీ" },
    description: { en: "Filterable visual showcase with lightbox preview and optimized images.", te: "ఫిల్టర్ చేయగల ఫోటో మరియు వీడియో గ్యాలరీ." },
    scopeDescription: { en: "Category filters, lightbox viewer, and lazy loading.", te: "" },
    applicableBusinessTypeKeys: ["photography-studio", "videography-studio", "salon", "restaurant"],
    isRecommended: true,
    sortOrder: 10,
  },
  {
    key: "reviews_testimonials",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Client Reviews & Testimonials", te: "క్లయింట్ రివ్యూలు & అభిప్రాయాలు" },
    description: { en: "Curated customer feedback section with ratings.", te: "కస్టమర్ రేటింగ్స్ మరియు రివ్యూలు." },
    scopeDescription: { en: "Testimonials carousel or grid.", te: "" },
    applicableBusinessTypeKeys: [],
    sortOrder: 11,
  },
  {
    key: "faq_pricing_section",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "FAQ & Pricing Packages Block", te: "FAQ & ప్యాకేజీల విభాగం" },
    description: { en: "Expandable frequently asked questions and service package cards.", te: "సాధారణ ప్రశ్నలు మరియు ప్యాకేజీ వివరాలు." },
    scopeDescription: { en: "Accordion FAQ and comparison cards.", te: "" },
    applicableBusinessTypeKeys: [],
    sortOrder: 12,
  },
  {
    key: "booking_inquiry",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Online Booking / Appointment Requests", te: "ఆన్‌లైన్ బుకింగ్ / అపాయింట్‌మెంట్" },
    description: { en: "Date/slot/service booking inquiry workflow with email confirmation.", te: "తేదీ మరియు సమయంతో బుకింగ్ అభ్యర్థన ఫారం." },
    scopeDescription: { en: "Structured booking request capture (no payment gateway required).", te: "" },
    applicableBusinessTypeKeys: ["photography-studio", "restaurant", "salon", "consulting-firm"],
    dependencyKeys: ["contact_page"],
    sortOrder: 13,
  },
  {
    key: "search_filter",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Search & Category Filtering", te: "శోధన & ఫిల్టర్ సౌకర్యం" },
    description: { en: "Instant search and category filters across services or products.", te: "సేవలు లేదా ఉత్పత్తుల కోసం తక్షణ శోధన." },
    scopeDescription: { en: "Client-side or indexed filtering.", te: "" },
    applicableBusinessTypeKeys: [],
    dependencyKeys: ["services_catalog"],
    sortOrder: 14,
  },
  {
    key: "whatsapp_widget",
    category: "integration",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "WhatsApp Direct Inquiry Button", te: "వాట్సాప్ డైరెక్ట్ సంప్రదింపు బటన్" },
    description: { en: "Floating or header WhatsApp quick-chat link with prefilled message.", te: "నేరుగా వాట్సాప్ చాట్ ప్రారంభించే బటన్." },
    scopeDescription: { en: "Configurable WhatsApp business number link.", te: "" },
    applicableBusinessTypeKeys: [],
    isRecommended: true,
    sortOrder: 20,
  },
  {
    key: "admin_cms",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Admin Content Management Panel", te: "అడ్మిన్ కంటెంట్ మేనేజ్‌మెంట్ ప్యానెల్" },
    description: { en: "Authenticated dashboard to update gallery, services, menu, or notices.", te: "గ్యాలరీ, సేవలు మరియు నోటీసులు మార్చుకునే అడ్మిన్ డ్యాష్‌బోర్డ్." },
    scopeDescription: { en: "Role-protected CMS dashboard.", te: "" },
    applicableBusinessTypeKeys: [],
    tiers: [
      { key: "basic", label: { en: "Basic Content Editor", te: "బేసిక్ ఎడిటర్" } },
      { key: "advanced", label: { en: "Full Operations CMS", te: "పూర్తి ఆపరేషన్స్ CMS" } },
    ],
    sortOrder: 30,
  },
  {
    key: "seo_accessibility",
    category: "design",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "SEO & Accessibility Optimization", te: "SEO & యాక్సెసిబిలిటీ ఆప్టిమైజేషన్" },
    description: { en: "Semantic metadata, OpenGraph tags, sitemap, and WCAG baseline.", te: "సెర్చ్ ఇంజిన్ ఆప్టిమైజేషన్ మరియు యాక్సెసిబిలిటీ." },
    scopeDescription: { en: "Technical SEO and Core Web Vitals tuning.", te: "" },
    applicableBusinessTypeKeys: [],
    isRecommended: true,
    sortOrder: 40,
  },
  {
    key: "lms_portal",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Custom LMS / Student Portal Scope", te: "కస్టమ్ LMS / స్టూడెంట్ పోర్టల్" },
    description: { en: "Custom-scoped learning management module (requires manual quote review).", te: "కస్టమ్ కోట్ అవసరమయ్యే LMS పోర్టల్." },
    scopeDescription: { en: "Scoped per institution requirements; custom quotation.", te: "" },
    applicableBusinessTypeKeys: ["school-tuition"],
    dependencyKeys: ["admin_cms"],
    sortOrder: 45,
  },
  {
    key: "hosting_maintenance_annual",
    category: "maintenance",
    billingGroup: "RECURRING_MAINTENANCE",
    name: { en: "Annual Hosting & Maintenance Support", te: "వార్షిక హోస్టింగ్ & నిర్వహణ" },
    description: { en: "Managed hosting renewal guidance, backups, and security updates.", te: "హోస్టింగ్ మరియు వార్షిక నిర్వహణ సహాయం." },
    scopeDescription: { en: "Separately scoped annual recurring maintenance.", te: "" },
    applicableBusinessTypeKeys: [],
    sortOrder: 50,
  },
];

export interface SeedTestPricingRuleDef {
  featureKey: string;
  mode: PricingMode;
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeKey?: string | null;
  tierKey?: string | null;
  amountPaise: number | null;
  recurringPeriod: RecurringPeriod;
  discountEligible: boolean;
  includedInBase: boolean;
}

/**
 * STRICTLY TEST-ONLY DRAFT SYNTHETIC RATES (Work Slice C).
 * Always created in DRAFT status; never auto-published; admin must explicitly review/publish in isolated UAT.
 */
export const SAMPLE_TEST_PRICING_DRAFTS: SeedTestPricingRuleDef[] = [
  { featureKey: "base_website", mode: "FIXED", scope: "GLOBAL", amountPaise: 1200000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "home_page", mode: "FREE", scope: "GLOBAL", amountPaise: 0, recurringPeriod: "NONE", discountEligible: true, includedInBase: true },
  { featureKey: "about_page", mode: "FREE", scope: "GLOBAL", amountPaise: 0, recurringPeriod: "NONE", discountEligible: true, includedInBase: true },
  { featureKey: "contact_page", mode: "FREE", scope: "GLOBAL", amountPaise: 0, recurringPeriod: "NONE", discountEligible: true, includedInBase: true },
  { featureKey: "services_catalog", mode: "FIXED", scope: "GLOBAL", amountPaise: 300000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "additional_pages", mode: "QUANTITY", scope: "GLOBAL", amountPaise: 100000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "portfolio_gallery", mode: "FIXED", scope: "GLOBAL", amountPaise: 350000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "reviews_testimonials", mode: "FIXED", scope: "GLOBAL", amountPaise: 150000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "faq_pricing_section", mode: "FIXED", scope: "GLOBAL", amountPaise: 150000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "booking_inquiry", mode: "FIXED", scope: "GLOBAL", amountPaise: 400000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "search_filter", mode: "FIXED", scope: "GLOBAL", amountPaise: 250000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "whatsapp_widget", mode: "FREE", scope: "GLOBAL", amountPaise: 0, recurringPeriod: "NONE", discountEligible: true, includedInBase: true },
  { featureKey: "admin_cms", mode: "TIER", scope: "GLOBAL", tierKey: "basic", amountPaise: 500000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "admin_cms", mode: "TIER", scope: "GLOBAL", tierKey: "advanced", amountPaise: 900000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "seo_accessibility", mode: "FIXED", scope: "GLOBAL", amountPaise: 200000, recurringPeriod: "NONE", discountEligible: true, includedInBase: false },
  { featureKey: "lms_portal", mode: "CUSTOM", scope: "GLOBAL", amountPaise: null, recurringPeriod: "NONE", discountEligible: false, includedInBase: false },
  { featureKey: "hosting_maintenance_annual", mode: "RECURRING", scope: "GLOBAL", amountPaise: 600000, recurringPeriod: "ANNUAL", discountEligible: false, includedInBase: false },
];
