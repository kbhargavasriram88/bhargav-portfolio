import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";
import type { LocalizedText } from "@/lib/onboarding/types";

export interface SeedCategoryDef {
  key: string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string;
  sortOrder: number;
  isOther?: boolean;
  types: Array<{
    key: string;
    name: LocalizedText;
    description: LocalizedText;
    isOther?: boolean;
    requiresCustomDetails?: boolean;
    defaultTemplateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
  }>;
}

/**
 * Draft-only initial taxonomy seed (SRS §6.2).
 * Always created in DRAFT status; never seeds fabricated pricing.
 */
export const INITIAL_DRAFT_TAXONOMY: SeedCategoryDef[] = [
  {
    key: "creative-media",
    name: { en: "Creative & Media", te: "క్రియేటివ్ & మీడియా" },
    description: {
      en: "Studios, photography, videography, printing, and creative agencies.",
      te: "స్టూడియోలు, ఫోటోగ్రఫీ, వీడియోగ్రఫీ, ప్రింటింగ్ మరియు క్రియేటివ్ ఏజెన్సీలు.",
    },
    icon: "Camera",
    sortOrder: 1,
    types: [
      {
        key: "photography-studio",
        name: { en: "Photography Studio", te: "ఫోటోగ్రఫీ స్టూడియో" },
        description: {
          en: "Wedding, event, portrait, and commercial photography studios.",
          te: "వివాహ, ఈవెంట్, పోర్ట్రెయిట్ మరియు కమర్షియల్ ఫోటోగ్రఫీ స్టూడియోలు.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
      {
        key: "videography-studio",
        name: { en: "Videography Studio", te: "వీడియోగ్రఫీ స్టూడియో" },
        description: {
          en: "Video production and cinema studios.",
          te: "వీడియో ప్రొడక్షన్ మరియు సినిమా స్టూడియోలు.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
      {
        key: "digital-printing",
        name: { en: "Digital Printing", te: "డిజిటల్ ప్రింటింగ్" },
        description: {
          en: "Album printing, flex, and custom print services.",
          te: "ఆల్బమ్ ప్రింటింగ్ మరియు కస్టమ్ ప్రింట్ సేవలు.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
  {
    key: "food-hospitality",
    name: { en: "Food & Hospitality", te: "ఆహారం & ఆతిథ్యం" },
    description: {
      en: "Restaurants, cafes, bakeries, hotels, and catering services.",
      te: "రెస్టారెంట్లు, కేఫ్‌లు, బేకరీలు, హోటళ్లు మరియు క్యాటరింగ్ సేవలు.",
    },
    icon: "Utensils",
    sortOrder: 2,
    types: [
      {
        key: "restaurant",
        name: { en: "Restaurant", te: "రెస్టారెంట్" },
        description: {
          en: "Dine-in, takeaway, and online menu showcase.",
          te: "డైన్-ఇన్, టేక్‌అవే మరియు ఆన్‌లైన్ మెనూ.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
      {
        key: "cafe-bakery",
        name: { en: "Cafe / Bakery", te: "కేఫ్ / బేకరీ" },
        description: {
          en: "Cafes, coffee shops, and custom cake bakeries.",
          te: "కేఫ్‌లు, కాఫీ షాపులు మరియు బేకరీలు.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
  {
    key: "beauty-wellness",
    name: { en: "Beauty & Wellness", te: "బ్యూటీ & వెల్నెస్" },
    description: {
      en: "Salons, spas, and wellness centres.",
      te: "సెలూన్లు, స్పా మరియు వెల్నెస్ కేంద్రాలు.",
    },
    icon: "Sparkles",
    sortOrder: 3,
    types: [
      {
        key: "salon",
        name: { en: "Salon", te: "సెలూన్" },
        description: {
          en: "Hair, grooming, and beauty salon appointments.",
          te: "హెయిర్, గ్రూమింగ్ మరియు బ్యూటీ సెలూన్ అపాయింట్‌మెంట్లు.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
  {
    key: "education",
    name: { en: "Education", te: "విద్య" },
    description: {
      en: "Schools, colleges, tuition institutes, coaching centres, and LMS.",
      te: "పాఠశాలలు, కళాశాలలు, ట్యూషన్ మరియు కోచింగ్ సంస్థలు.",
    },
    icon: "GraduationCap",
    sortOrder: 4,
    types: [
      {
        key: "school-tuition",
        name: { en: "School / Tuition Institute", te: "పాఠశాల / ట్యూషన్ సంస్థ" },
        description: {
          en: "Admissions, notices, faculty, and optional LMS portals.",
          te: "అడ్మిషన్లు, నోటీసులు, అధ్యాపకులు మరియు LMS పోర్టల్స్.",
        },
        defaultTemplateKey: "DETAILED_PHASED_PROPOSAL",
      },
    ],
  },
  {
    key: "retail",
    name: { en: "Retail", te: "రిటైల్" },
    description: {
      en: "Clothing stores, gift shops, stationery, and electronics retail.",
      te: "బట్టల దుకాణాలు, గిఫ్ట్ షాపులు, స్టేషనరీ మరియు ఎలక్ట్రానిక్స్.",
    },
    icon: "ShoppingBag",
    sortOrder: 5,
    types: [
      {
        key: "general-retail",
        name: { en: "Retail Store", te: "రిటైల్ స్టోర్" },
        description: {
          en: "Product catalog, store showcase, or e-commerce store.",
          te: "ఉత్పత్తుల జాబితా లేదా ఆన్‌లైన్ స్టోర్.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
  {
    key: "professional-services",
    name: { en: "Professional Services", te: "వృత్తిపరమైన సేవలు" },
    description: {
      en: "Consulting, accounting, architecture, and freelance services.",
      te: "కన్సల్టింగ్, అకౌంటింగ్, ఆర్కిటెక్చర్ మరియు ఫ్రీలాన్స్ సేవలు.",
    },
    icon: "Briefcase",
    sortOrder: 6,
    types: [
      {
        key: "consulting-firm",
        name: { en: "Consulting / Services Firm", te: "కన్సల్టింగ్ / సేవల సంస్థ" },
        description: {
          en: "Service showcase, consultation booking, and case studies.",
          te: "సేవల ప్రదర్శన మరియు కన్సల్టేషన్ బుకింగ్.",
        },
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
  {
    key: "other",
    name: { en: "Other", te: "ఇతర" },
    description: {
      en: "Custom business category reviewed by our team.",
      te: "మా బృందం సమీక్షించే ప్రత్యేక వ్యాపార విభాగం.",
    },
    icon: "Layers",
    sortOrder: 99,
    isOther: true,
    types: [
      {
        key: "custom-business",
        name: { en: "Other (Custom Business Type)", te: "ఇతర (ప్రత్యేక వ్యాపార రకం)" },
        description: {
          en: "Describe your business type for tailored scoping.",
          te: "మీ వ్యాపార రకాన్ని వివరించండి.",
        },
        isOther: true,
        requiresCustomDetails: true,
        defaultTemplateKey: "COMPACT_PROPOSAL",
      },
    ],
  },
];

export const SAMPLE_DRAFT_QUESTIONNAIRES: Record<
  string,
  { sections: QuestionnaireSection[]; questions: QuestionnaireQuestion[] }
> = {
  "photography-studio": {
    sections: [
      {
        key: "studio_services",
        title: { en: "Studio Services & Galleries", te: "స్టూడియో సేవలు & గ్యాలరీలు" },
        order: 1,
      },
      {
        key: "studio_booking",
        title: { en: "Booking & Client Delivery", te: "బుకింగ్ & డెలివరీ" },
        order: 2,
      },
    ],
    questions: [
      {
        key: "studio_offerings",
        sectionKey: "studio_services",
        order: 1,
        title: {
          en: "Which photography services do you offer?",
          te: "మీరు ఏ ఫోటోగ్రఫీ సేవలను అందిస్తారు?",
        },
        inputType: "checkbox",
        options: [
          { value: "wedding", label: { en: "Wedding & Events", te: "వివాహాలు & ఈవెంట్లు" } },
          { value: "portrait", label: { en: "Portraits & Studio Shoots", te: "పోర్ట్రెయిట్స్" } },
          { value: "albums", label: { en: "Album & Print Products", te: "ఆల్బమ్స్ & ప్రింట్స్" } },
        ],
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "studio_offerings", op: "contains", value: "wedding" },
            featureKey: "portfolio_gallery",
            mode: "RECOMMENDED",
          },
        ],
      },
      {
        key: "studio_online_booking",
        sectionKey: "studio_booking",
        order: 2,
        title: {
          en: "Do you need online shoot booking inquiries?",
          te: "ఆన్‌లైన్ షూట్ బుకింగ్ విచారణలు అవసరమా?",
        },
        inputType: "yes_no",
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "studio_online_booking", op: "eq", value: true },
            featureKey: "booking_inquiry",
            mode: "DEFAULT_SELECTED",
          },
        ],
      },
      {
        key: "studio_private_galleries",
        sectionKey: "studio_booking",
        order: 3,
        title: {
          en: "Should clients access password-protected photo galleries?",
          te: "క్లయింట్లకు పాస్‌వర్డ్ ప్రొటెక్టెడ్ ఫోటో గ్యాలరీలు కావాలా?",
        },
        inputType: "yes_no",
        visibilityRule: { field: "studio_online_booking", op: "eq", value: true },
      },
    ],
  },
  restaurant: {
    sections: [
      {
        key: "menu_dining",
        title: { en: "Menu & Dining Options", te: "మెనూ & డైనింగ్ వివరాలు" },
        order: 1,
      },
    ],
    questions: [
      {
        key: "restaurant_menu_type",
        sectionKey: "menu_dining",
        order: 1,
        title: {
          en: "How would you like to showcase your menu?",
          te: "మీ మెనూను ఎలా ప్రదర్శించాలనుకుంటున్నారు?",
        },
        inputType: "single_select",
        options: [
          { value: "digital_menu", label: { en: "Interactive Digital Menu", te: "డిజిటల్ మెనూ" } },
          { value: "pdf_menu", label: { en: "Downloadable Menu PDF", te: "PDF మెనూ" } },
        ],
        validation: { required: true },
      },
      {
        key: "restaurant_table_booking",
        sectionKey: "menu_dining",
        order: 2,
        title: {
          en: "Do you want online table reservation requests?",
          te: "ఆన్‌లైన్ టేబుల్ రిజర్వేషన్ అవసరమా?",
        },
        inputType: "yes_no",
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "restaurant_table_booking", op: "eq", value: true },
            featureKey: "booking_inquiry",
            mode: "DEFAULT_SELECTED",
          },
        ],
      },
      {
        key: "restaurant_dining_modes",
        sectionKey: "menu_dining",
        order: 3,
        title: {
          en: "Which dining / order modes should be highlighted?",
          te: "ఏ డైనింగ్ / ఆర్డర్ విధానాలు చూపించాలి?",
        },
        inputType: "checkbox",
        options: [
          { value: "dine_in", label: { en: "Dine-in & Opening Hours", te: "డైన్-ఇన్ & సమయాలు" } },
          { value: "takeaway", label: { en: "Takeaway Inquiry", te: "టేక్‌అవే" } },
          { value: "catering", label: { en: "Event Catering", te: "క్యాటరింగ్" } },
        ],
      },
    ],
  },
  salon: {
    sections: [
      {
        key: "salon_services",
        title: { en: "Salon Services & Appointments", te: "సెలూన్ సేవలు & అపాయింట్‌మెంట్లు" },
        order: 1,
      },
    ],
    questions: [
      {
        key: "salon_offerings",
        sectionKey: "salon_services",
        order: 1,
        title: {
          en: "Which salon services do you offer?",
          te: "మీరు ఏ సెలూన్ సేవలను అందిస్తారు?",
        },
        inputType: "checkbox",
        options: [
          { value: "hair", label: { en: "Haircut & Styling", te: "హెయిర్ కట్ & స్టైలింగ్" } },
          { value: "bridal", label: { en: "Bridal & Event Makeup", te: "బ్రైడల్ మేకప్" } },
          { value: "spa", label: { en: "Skin & Spa Care", te: "స్కిన్ & స్పా" } },
        ],
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "salon_offerings", op: "contains", value: "bridal" },
            featureKey: "portfolio_gallery",
            mode: "RECOMMENDED",
          },
        ],
      },
      {
        key: "salon_slot_booking",
        sectionKey: "salon_services",
        order: 2,
        title: {
          en: "Do you want online appointment slot requests?",
          te: "ఆన్‌లైన్ అపాయింట్‌మెంట్ స్లాట్ బుకింగ్ అవసరమా?",
        },
        inputType: "yes_no",
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "salon_slot_booking", op: "eq", value: true },
            featureKey: "booking_inquiry",
            mode: "DEFAULT_SELECTED",
          },
        ],
      },
      {
        key: "salon_staff_selection",
        sectionKey: "salon_services",
        order: 3,
        title: {
          en: "Should clients be able to choose a preferred stylist?",
          te: "క్లయింట్లు తమకు నచ్చిన స్టైలిస్ట్‌ను ఎంచుకునే అవకాశం ఉండాలా?",
        },
        inputType: "yes_no",
        visibilityRule: { field: "salon_slot_booking", op: "eq", value: true },
      },
    ],
  },
  "school-tuition": {
    sections: [
      {
        key: "academic_scope",
        title: { en: "Academic & Portal Scope", te: "విద్యా & పోర్టల్ వివరాలు" },
        order: 1,
      },
    ],
    questions: [
      {
        key: "edu_public_sections",
        sectionKey: "academic_scope",
        order: 1,
        title: {
          en: "Which public pages are required? (No student personal data needed here)",
          te: "ఏ పబ్లిక్ పేజీలు అవసరం?",
        },
        inputType: "checkbox",
        options: [
          { value: "admissions", label: { en: "Admissions Inquiry", te: "అడ్మిషన్లు" } },
          { value: "faculty", label: { en: "Faculty Directory", te: "అధ్యాపకులు" } },
          { value: "notices", label: { en: "Notices & Announcements", te: "నోటీసులు" } },
        ],
        validation: { required: true },
      },
      {
        key: "edu_needs_lms",
        sectionKey: "academic_scope",
        order: 2,
        title: {
          en: "Do you also need a Learning Management System (LMS) portal?",
          te: "మీకు LMS పోర్టల్ కూడా అవసరమా?",
        },
        inputType: "yes_no",
        validation: { required: true },
        featureMappings: [
          {
            when: { field: "edu_needs_lms", op: "eq", value: true },
            featureKey: "lms_portal",
            mode: "RECOMMENDED",
          },
        ],
      },
    ],
  },
};
