import type { CreativePackageItem, CreativeServiceItem } from "./types";

export const DEFAULT_CREATIVE_SERVICES: Array<CreativeServiceItem & { slug: string }> = [
  {
    id: "short-form",
    slug: "short-form-video-editing",
    iconKey: "clapperboard",
    title: { en: "Short-Form Video Editing", te: "షార్ట్-ఫార్మ్ వీడియో ఎడిటింగ్" },
    description: {
      en: "High-retention vertical edits for YouTube Shorts, Instagram Reels, and educational micro-content.",
      te: "YouTube Shorts, Instagram Reels మరియు ఎడ్యుకేషనల్ షార్ట్ వీడియోల కోసం ఆకర్షణీయమైన ఎడిటింగ్.",
    },
    deliverables: [
      { en: "9:16 vertical framing & pacing", te: "9:16 వర్టికల్ ఫ్రేమింగ్ & పేసింగ్" },
      { en: "Synchronized captions & visual hooks", te: "సింక్ చేసిన క్యాప్షన్స్ & విజువల్ హుక్స్" },
      { en: "Audio cleanup & music balancing", te: "ఆడియో క్లీనప్ & మ్యూజిక్ బ్యాలెన్సింగ్" },
    ],
    relatedCategory: "short-form",
  },
  {
    id: "long-form",
    slug: "long-form-video-editing",
    iconKey: "film",
    title: { en: "Long-Form Video Editing", te: "లాంగ్-ఫార్మ్ వీడియో ఎడిటింగ్" },
    description: {
      en: "Structured storytelling for YouTube videos, tutorials, educational explainers, and promotional content.",
      te: "YouTube వీడియోలు, ట్యుటోరియల్స్ మరియు ఎడ్యుకేషనల్ కంటెంట్ కోసం స్పష్టమైన స్టోరీటెల్లింగ్.",
    },
    deliverables: [
      { en: "16:9 narrative cut & B-roll", te: "16:9 కథనం కట్ & B-roll" },
      { en: "Section markers & visual callouts", te: "సెక్షన్ మార్కర్లు & విజువల్ కాల్‌అవుట్లు" },
      { en: "Color & audio consistency", te: "కలర్ & ఆడియో సమన్వయం" },
    ],
    relatedCategory: "long-form",
  },
  {
    id: "motion-graphics",
    slug: "motion-graphics",
    iconKey: "wand",
    title: { en: "Motion Graphics", te: "మోషన్ గ్రాఫిక్స్" },
    description: {
      en: "Animated explanations, text callouts, icon animations, logo reveals, and clean transitions.",
      te: "యానిమేటెడ్ వివరణలు, టెక్స్ట్ కాల్‌అవుట్లు, ఐకాన్ యానిమేషన్లు మరియు ట్రాన్సిషన్లు.",
    },
    deliverables: [
      { en: "Animated technical diagrams", te: "యానిమేటెడ్ టెక్నికల్ డయాగ్రామ్స్" },
      { en: "Kinetic text & UI callouts", te: "కైనెటిక్ టెక్స్ట్ & UI కాల్‌అవుట్లు" },
    ],
    relatedCategory: "motion-graphics",
  },
  {
    id: "thumbnail-design",
    slug: "thumbnail-design",
    iconKey: "image",
    title: { en: "Thumbnail Design", te: "థంబ్‌నెయిల్ డిజైన్" },
    description: {
      en: "Clear, high-contrast thumbnails for YouTube videos, Shorts, and educational series.",
      te: "YouTube వీడియోలు, Shorts మరియు ఎడ్యుకేషనల్ సిరీస్ కోసం స్పష్టమైన థంబ్‌నెయిల్స్.",
    },
    deliverables: [
      { en: "16:9 & vertical cover options", te: "16:9 & వర్టికల్ కవర్ ఎంపికలు" },
      { en: "Readable typography & visual hierarchy", te: "స్పష్టమైన టైపోగ్రఫీ & విజువల్ హైరార్కీ" },
    ],
    relatedCategory: "thumbnails",
  },
  {
    id: "graphic-design",
    slug: "graphic-design",
    iconKey: "palette",
    title: { en: "Graphic Design", te: "గ్రాఫిక్ డిజైన్" },
    description: {
      en: "Social media posts, posters, educational carousels, channel banners, and promotional graphics.",
      te: "సోషల్ మీడియా పోస్టులు, పోస్టర్లు, ఎడ్యుకేషనల్ కరోసెల్స్ మరియు ఛానల్ బ్యానర్లు.",
    },
    deliverables: [
      { en: "Multi-slide carousel sets", te: "మల్టీ-స్లైడ్ కరోసెల్ సెట్స్" },
      { en: "Platform-ready aspect ratios", te: "ప్లాట్‌ఫారమ్-సిద్ధమైన నిష్పత్తులు" },
    ],
    relatedCategory: "social-graphics",
  },
  {
    id: "audio-enhancement",
    slug: "audio-enhancement",
    iconKey: "volume",
    title: { en: "Audio Enhancement", te: "ఆడియో మెరుగుదల" },
    description: {
      en: "Noise reduction, voice clarity preservation, sound effects, and balanced background music.",
      te: "నాయిస్ తగ్గింపు, వాయిస్ స్పష్టత, సౌండ్ ఎఫెక్ట్స్ మరియు బ్యాలెన్స్‌డ్ బ్యాక్‌గ్రౌండ్ మ్యూజిక్.",
    },
    deliverables: [
      { en: "Background noise cleanup", te: "బ్యాక్‌గ్రౌండ్ నాయిస్ క్లీనప్" },
      { en: "Balanced voice-over levels", te: "సమతుల్యమైన వాయిస్-ఓవర్ స్థాయిలు" },
    ],
  },
  {
    id: "captions-subtitles",
    slug: "captions-subtitles",
    iconKey: "captions",
    title: { en: "Captions & Subtitles", te: "క్యాప్షన్స్ & సబ్‌టైటిల్స్" },
    description: {
      en: "Accurate English, Telugu, and Tenglish captions with keyword emphasis and readable timing.",
      te: "కీవర్డ్ హైలైటింగ్‌తో కూడిన ఖచ్చితమైన English, తెలుగు మరియు Tenglish క్యాప్షన్స్.",
    },
    deliverables: [
      { en: "English, Telugu & Tenglish support", te: "English, తెలుగు & Tenglish మద్దతు" },
      { en: "Animated keyword highlighting", te: "యానిమేటెడ్ కీవర్డ్ హైలైటింగ్" },
    ],
  },
  {
    id: "creator-package",
    slug: "complete-creator-package",
    iconKey: "layers",
    title: { en: "Complete Creator Package", te: "కంప్లీట్ క్రియేటర్ ప్యాకేజ్" },
    description: {
      en: "End-to-end editing combined with thumbnails and supporting social media creative assets.",
      te: "వీడియో ఎడిటింగ్‌తో పాటు థంబ్‌నెయిల్స్ మరియు సోషల్ మీడియా క్రియేటివ్ అసెట్స్.",
    },
    deliverables: [
      { en: "Edited video + thumbnail", te: "ఎడిట్ చేసిన వీడియో + థంబ్‌నెయిల్" },
      { en: "Supporting promotional graphics", te: "సహాయక ప్రమోషనల్ గ్రాఫిక్స్" },
    ],
  },
];

export const DEFAULT_CREATIVE_PACKAGES: Array<CreativePackageItem & { slug: string }> = [
  {
    id: "pkg-short-form",
    slug: "short-form-editing",
    category: "short-form",
    name: {
      en: "Short-Form Editing (Basic / Standard / Advanced / Premium)",
      te: "షార్ట్-ఫార్మ్ ఎడిటింగ్ (బేసిక్ / స్టాండర్డ్ / అడ్వాన్స్‌డ్ / ప్రీమియం)",
    },
    description: {
      en: "Tailored tiers for Reels, Shorts, and educational clips depending on pacing, captions, and motion graphics.",
      te: "పేసింగ్, క్యాప్షన్స్ మరియు మోషన్ గ్రాఫిక్స్ అవసరాలకు అనుగుణంగా వివిధ స్థాయిలు.",
    },
    pricingLabel: { en: "Request a Quote", te: "కోట్ అభ్యర్థించండి" },
  },
  {
    id: "pkg-long-form",
    slug: "long-form-editing",
    category: "long-form",
    name: {
      en: "Long-Form Editing (Basic / Standard / Advanced / Custom)",
      te: "లాంగ్-ఫార్మ్ ఎడిటింగ్ (బేసిక్ / స్టాండర్డ్ / అడ్వాన్స్‌డ్ / కస్టమ్)",
    },
    description: {
      en: "Scoped by raw footage duration, final length, B-roll depth, and motion graphics complexity.",
      te: "రా ఫుటేజ్ నిడివి, తుది వీడియో సమయం మరియు మోషన్ గ్రాఫిక్స్ ఆధారంగా.",
    },
    pricingLabel: { en: "Custom Pricing Based on Requirements", te: "అవసరాల ఆధారంగా కస్టమ్ ధర" },
  },
  {
    id: "pkg-design",
    slug: "design-packages",
    category: "design",
    name: {
      en: "Thumbnails, Graphics, Carousels & Motion Graphics",
      te: "థంబ్‌నెయిల్స్, గ్రాఫిక్స్, కరోసెల్స్ & మోషన్ గ్రాఫిక్స్",
    },
    description: {
      en: "Standalone or bundled visual design packages for creators, channels, and educational brands.",
      te: "క్రియేటర్లు మరియు ఛానెళ్ల కోసం ప్రత్యేక లేదా బండిల్ విజువల్ డిజైన్ ప్యాకేజీలు.",
    },
    pricingLabel: { en: "Request a Quote", te: "కోట్ అభ్యర్థించండి" },
  },
  {
    id: "pkg-monthly",
    slug: "monthly-creator-packages",
    category: "monthly",
    name: {
      en: "Monthly Creator Packages (Starter / Growth / Pro / Custom)",
      te: "నెలవారీ క్రియేటర్ ప్యాకేజీలు (స్టార్టర్ / గ్రోత్ / ప్రో / కస్టమ్)",
    },
    description: {
      en: "Recurring monthly editing and design workflows configured to your publishing cadence.",
      te: "మీ పబ్లిషింగ్ షెడ్యూల్‌కు అనుగుణంగా నెలవారీ ఎడిటింగ్ మరియు డిజైన్ సేవలు.",
    },
    pricingLabel: { en: "Custom Pricing", te: "కస్టమ్ ధర" },
    featured: true,
  },
];
