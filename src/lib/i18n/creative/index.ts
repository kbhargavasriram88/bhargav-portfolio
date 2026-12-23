import type { CreativeCategory, CreativeProjectType, LocalizedText } from "@/lib/creative/types";

export type CreativeLang = "en" | "te";

export function pickLocalized(
  text: LocalizedText | undefined,
  lang: CreativeLang,
  fallback = ""
): string {
  if (!text) return fallback;
  if (lang === "te" && text.te && text.te.trim().length > 0) {
    return text.te;
  }
  return text.en || fallback;
}

export interface CreativeDictionary {
  brand: {
    name: string;
    shortName: string;
    role: string;
    philosophy: string;
  };
  nav: {
    home: string;
    about: string;
    work: string;
    thumbnails: string;
    graphics: string;
    skills: string;
    services: string;
    pricing: string;
    contact: string;
    allPortfolios: string;
    watchShowreel: string;
    hireMe: string;
    requestEditing: string;
    clientLogin: string;
    comingSoonBadge: string;
    menuLabel: string;
    closeMenuLabel: string;
  };
  controls: {
    languageLabel: string;
    themeToLight: string;
    themeToDark: string;
    switchPortfolio: string;
    close: string;
    previous: string;
    next: string;
    playVideo: string;
    loadingMedia: string;
    mediaError: string;
  };
  loader: {
    stage1Status: string;
    stage2Status: string;
    entering: string;
    skip: string;
  };
  hero: {
    badge: string;
    headline: string;
    supportingHeadline: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    showreelCta: string;
    timelineTitle: string;
    timelineStatus: string;
    scrollHint: string;
  };
  showreel: {
    badge: string;
    title: string;
    comingSoonTitle: string;
    comingSoonDesc: string;
    exploreWorkCta: string;
    durationLabel: string;
  };
  about: {
    badge: string;
    title: string;
    intro: string;
    journeyTitle: string;
    journeyBody: string;
    approachTitle: string;
    approachBody: string;
    goalsTitle: string;
    goalsBody: string;
  };
  stats: {
    badge: string;
    title: string;
  };
  work: {
    featuredBadge: string;
    featuredTitle: string;
    featuredSubtitle: string;
    galleryBadge: string;
    galleryTitle: string;
    gallerySubtitle: string;
    viewAllCta: string;
    viewProjectCta: string;
    publishedLinkCta: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyCategoryDesc: string;
    shortFormTitle: string;
    longFormTitle: string;
    motionTitle: string;
    categories: Record<"all" | CreativeCategory, string>;
    projectTypes: Record<CreativeProjectType, string>;
  };
  projectDetail: {
    backToWork: string;
    overview: string;
    objective: string;
    projectType: string;
    platform: string;
    targetAudience: string;
    editingRequirements: string;
    creativeApproach: string;
    editingProcess: string;
    toolsUsed: string;
    techniques: string;
    motionGraphics: string;
    captionStyling: string;
    audioEnhancement: string;
    visualImprovements: string;
    challenges: string;
    solutions: string;
    beforeAfter: string;
    gallery: string;
    finalOutcome: string;
    watchPublished: string;
    relatedProjects: string;
    notFoundTitle: string;
    notFoundDesc: string;
  };
  beforeAfter: {
    badge: string;
    title: string;
    subtitle: string;
    beforeLabel: string;
    afterLabel: string;
    sideBySide: string;
    sliderMode: string;
    tabMode: string;
    improvementsLabel: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  thumbnails: {
    badge: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDesc: string;
    relatedProject: string;
  };
  graphics: {
    badge: string;
    title: string;
    subtitle: string;
    allFilter: string;
    categories: Record<
      "poster" | "social-post" | "carousel" | "promotional" | "educational" | "banner",
      string
    >;
    emptyTitle: string;
    emptyDesc: string;
    slideLabel: string;
  };
  skills: {
    badge: string;
    title: string;
    subtitle: string;
    categories: Array<{
      id: string;
      title: string;
      items: string[];
    }>;
    toolsTitle: string;
    toolsSubtitle: string;
    toolsEmpty: string;
  };
  services: {
    badge: string;
    title: string;
    subtitle: string;
    deliverablesLabel: string;
    requestQuoteCta: string;
    viewAllServices: string;
  };
  pricing: {
    badge: string;
    title: string;
    subtitle: string;
    notice: string;
    requestQuoteCta: string;
    featuredBadge: string;
  };
  workflow: {
    badge: string;
    title: string;
    subtitle: string;
    stages: Array<{
      step: string;
      title: string;
      description: string;
    }>;
  };
  testimonials: {
    badge: string;
    title: string;
    subtitle: string;
  };
  faq: {
    badge: string;
    title: string;
    subtitle: string;
    items: Array<{
      question: string;
      answer: string;
    }>;
  };
  contact: {
    badge: string;
    title: string;
    subtitle: string;
    requestQuoteCta: string;
    hireMeCta: string;
    requestFormNotice: string;
    youtubeLabel: string;
    emailLabel: string;
    backToAll: string;
  };
  footer: {
    description: string;
    navigationHeading: string;
    galleriesHeading: string;
    portfoliosHeading: string;
    developerPortfolio: string;
    allPortfolios: string;
    copyright: string;
  };
}

export const CREATIVE_DICTIONARY: Record<CreativeLang, CreativeDictionary> = {
  en: {
    brand: {
      name: "Bhargava Sri Ram — Video Editor",
      shortName: "Bhargava Sri Ram",
      role: "Video Editor & Creative Content Creator",
      philosophy: "Learn • Build • Innovate • Create",
    },
    nav: {
      home: "Home",
      about: "About",
      work: "My Work",
      thumbnails: "Thumbnails",
      graphics: "Graphics",
      skills: "Skills",
      services: "Services",
      pricing: "Pricing",
      contact: "Contact",
      allPortfolios: "All Portfolios",
      watchShowreel: "Showreel",
      hireMe: "Hire Me",
      requestEditing: "Request Editing",
      clientLogin: "Client Login",
      comingSoonBadge: "Soon",
      menuLabel: "Open navigation menu",
      closeMenuLabel: "Close navigation menu",
    },
    controls: {
      languageLabel: "Switch language",
      themeToLight: "Switch to light mode",
      themeToDark: "Switch to dark mode",
      switchPortfolio: "Switch Portfolio",
      close: "Close",
      previous: "Previous",
      next: "Next",
      playVideo: "Load and play video",
      loadingMedia: "Loading media...",
      mediaError: "Unable to load this media item right now.",
    },
    loader: {
      stage1Status: "Initializing Creative Studio...",
      stage2Status: "Creative Workspace Ready",
      entering: "Entering Video Editor Portfolio",
      skip: "Skip",
    },
    hero: {
      badge: "Video Editor & Creative Content Creator",
      headline: "Every Frame. A Story.",
      supportingHeadline: "Turning Raw Footage Into Powerful Visual Stories.",
      description:
        "I create engaging videos, motion graphics, professional thumbnails and visual content that help creators and businesses communicate their ideas effectively.",
      primaryCta: "View My Work",
      secondaryCta: "Hire Me",
      showreelCta: "Watch Showreel",
      timelineTitle: "CREATIVE_TIMELINE_SEQ.PRPROJ",
      timelineStatus: "READY",
      scrollHint: "Scroll to explore",
    },
    showreel: {
      badge: "Showreel",
      title: "Featured Showreel",
      comingSoonTitle: "Showreel Coming Soon",
      comingSoonDesc:
        "A curated video showreel is being prepared. In the meantime, explore the creative work gallery, thumbnail designs, and editing capabilities below.",
      exploreWorkCta: "Explore My Work",
      durationLabel: "Duration",
    },
    about: {
      badge: "About Me",
      title: "Technology Meets Visual Storytelling",
      intro:
        "Bhargava Sri Ram is a developer and creative content creator combining technology, video editing, motion graphics, and visual storytelling—including educational technology content under Bhargav Tech Solutions.",
      journeyTitle: "Creative Journey",
      journeyBody:
        "What began as a drive to explain technical concepts clearly grew into hands-on editing for educational technology content, short-form reels, and structured visual explainers.",
      approachTitle: "Editing Philosophy",
      approachBody:
        "Every cut, caption, sound cue, and motion graphic should serve clarity and viewer attention—removing friction so the message lands naturally.",
      goalsTitle: "Creative Focus",
      goalsBody:
        "Helping creators, educators, and businesses transform raw recordings into polished stories, motion explanations, and cohesive visual assets.",
    },
    stats: {
      badge: "Verified Metrics",
      title: "Creative Snapshot",
    },
    work: {
      featuredBadge: "Featured Work",
      featuredTitle: "Selected Creative Projects",
      featuredSubtitle:
        "Published video edits, educational explainers, and motion-driven visual pieces.",
      galleryBadge: "Portfolio Gallery",
      galleryTitle: "Creative Work Gallery",
      gallerySubtitle:
        "Filter by format and category to inspect editing structure, pacing, motion graphics, and deliverables.",
      viewAllCta: "Explore Full Gallery",
      viewProjectCta: "View Project",
      publishedLinkCta: "Published Video",
      searchPlaceholder: "Search projects...",
      emptyTitle: "Creative Projects Being Curated",
      emptyDesc:
        "Verified video projects and case studies will appear here once published from the upcoming dynamic content workspace.",
      emptyCategoryDesc: "No published projects match this filter yet.",
      shortFormTitle: "Short-Form Videos (9:16)",
      longFormTitle: "Long-Form Videos (16:9)",
      motionTitle: "Motion Graphics Showcase",
      categories: {
        all: "All Work",
        "short-form": "Short-form Videos",
        "long-form": "Long-form Videos",
        educational: "Educational Videos",
        "motion-graphics": "Motion Graphics",
        thumbnails: "Thumbnails",
        "social-graphics": "Social Media Graphics",
        promotional: "Promotional Videos",
        "before-after": "Before & After",
      },
      projectTypes: {
        personal: "Personal Project",
        educational: "Educational Content",
        client: "Client Project",
        concept: "Creative Concept",
      },
    },
    projectDetail: {
      backToWork: "Back to My Work",
      overview: "Project Overview",
      objective: "Project Objective",
      projectType: "Classification",
      platform: "Platform",
      targetAudience: "Target Audience",
      editingRequirements: "Editing Requirements",
      creativeApproach: "Creative Approach",
      editingProcess: "Editing Process",
      toolsUsed: "Tools Used",
      techniques: "Techniques Implemented",
      motionGraphics: "Motion Graphics",
      captionStyling: "Captions & Subtitles",
      audioEnhancement: "Audio Enhancement",
      visualImprovements: "Visual & Color Enhancement",
      challenges: "Challenges",
      solutions: "Solutions",
      beforeAfter: "Before & After",
      gallery: "Project Gallery",
      finalOutcome: "Final Outcome",
      watchPublished: "Watch Published Video",
      relatedProjects: "Related Creative Projects",
      notFoundTitle: "Creative Project Not Found",
      notFoundDesc: "This project is either unpublished or does not exist.",
    },
    beforeAfter: {
      badge: "Transformation",
      title: "Before & After Showcase",
      subtitle:
        "Comparing authorized raw footage and original assets against the final edited output.",
      beforeLabel: "Before (Raw)",
      afterLabel: "After (Edited)",
      sideBySide: "Side-by-Side",
      sliderMode: "Slider",
      tabMode: "Compare Tabs",
      improvementsLabel: "Key Improvements",
      emptyTitle: "Before & After Comparisons Pending",
      emptyDesc:
        "Only explicitly authorized raw-to-final comparisons are published here. Private client footage is never exposed.",
    },
    thumbnails: {
      badge: "Thumbnail Design",
      title: "Thumbnail Gallery",
      subtitle: "YouTube thumbnails, Shorts covers, and educational visual concepts.",
      emptyTitle: "Thumbnail Gallery Ready",
      emptyDesc: "Approved thumbnail designs will appear here once published.",
      relatedProject: "Related Project",
    },
    graphics: {
      badge: "Graphic Design",
      title: "Graphic Design Gallery",
      subtitle: "Social media posts, posters, multi-slide carousels, and channel assets.",
      allFilter: "All Graphics",
      categories: {
        poster: "Posters",
        "social-post": "Social Media Posts",
        carousel: "Carousels",
        promotional: "Promotional",
        educational: "Educational",
        banner: "Channel Banners",
      },
      emptyTitle: "Graphic Design Gallery Ready",
      emptyDesc: "Approved graphic designs and carousels will appear here once published.",
      slideLabel: "Slide",
    },
    skills: {
      badge: "Capabilities",
      title: "Editing Skills & Craft",
      subtitle: "Core editing, motion, audio, captioning, and design disciplines.",
      categories: [
        {
          id: "video-editing",
          title: "Video Editing",
          items: ["Trimming & Cutting", "Pacing", "Visual Storytelling", "B-Roll Integration", "Short-form & Long-form"],
        },
        {
          id: "motion-graphics",
          title: "Motion Graphics",
          items: ["Animated Text", "Animated Icons", "Technical Explanations", "Logo Animation", "Visual Transitions"],
        },
        {
          id: "captions",
          title: "Captions & Subtitles",
          items: ["English Captions", "Telugu Captions", "Tenglish Captions", "Animated Captions", "Keyword Highlighting"],
        },
        {
          id: "audio",
          title: "Audio Enhancement",
          items: ["Background Noise Reduction", "Sound Effects", "Background Music", "Voice Preservation", "Audio Balancing"],
        },
        {
          id: "visual",
          title: "Visual Enhancement",
          items: ["Lighting Enhancement", "Color Correction", "Composition", "Visual Consistency"],
        },
        {
          id: "graphic-design",
          title: "Graphic Design",
          items: ["Thumbnail Design", "Posters", "Carousels", "Social Media Graphics"],
        },
      ],
      toolsTitle: "Editing Software & Tools",
      toolsSubtitle: "Confirmed editing and creative tools configured via the studio workspace.",
      toolsEmpty: "Software tool badges will appear once confirmed in the creative workspace.",
    },
    services: {
      badge: "Services",
      title: "Creative Services",
      subtitle: "Flexible video editing, motion graphics, and creator design services.",
      deliverablesLabel: "Typical Deliverables",
      requestQuoteCta: "Request a Quote",
      viewAllServices: "View All Services",
    },
    pricing: {
      badge: "Packages & Quotations",
      title: "Pricing & Packages",
      subtitle: "Transparent project scoping tailored to your footage, format, and goals.",
      notice:
        "Video editing packages are scoped per project. Share your requirements to receive a custom quotation.",
      requestQuoteCta: "Request a Quote",
      featuredBadge: "Popular Scope",
    },
    workflow: {
      badge: "Process",
      title: "Professional Editing Workflow",
      subtitle: "An 8-stage production process designed for clarity, precision, and consistency.",
      stages: [
        { step: "01", title: "Requirements & Assets", description: "Understand content goals, editing style, and required deliverables." },
        { step: "02", title: "Transcription & Planning", description: "Review the script or recording and identify key narrative moments." },
        { step: "03", title: "Rough Cut", description: "Remove unnecessary gaps, repeated takes, and off-topic footage." },
        { step: "04", title: "Captions & Subtitles", description: "Add readable, synchronized captions with keyword highlights." },
        { step: "05", title: "Creative Editing", description: "Integrate motion graphics, icons, animations, and transitions." },
        { step: "06", title: "Audio & Visual Enhancement", description: "Refine sound levels, noise cleanup, lighting, and color consistency." },
        { step: "07", title: "Review & Revisions", description: "Review the edited draft together and apply agreed refinements." },
        { step: "08", title: "Final Delivery", description: "Deliver the approved video and supporting creative assets." },
      ],
    },
    testimonials: {
      badge: "Testimonials",
      title: "Client & Creator Feedback",
      subtitle: "Verified feedback from collaborators and creative clients.",
    },
    faq: {
      badge: "FAQ",
      title: "Frequently Asked Questions",
      subtitle: "Answers to common questions about editing scope, captions, files, and quotations.",
      items: [
        {
          question: "What types of videos can you edit?",
          answer: "Short-form videos (YouTube Shorts, Instagram Reels), educational technology videos, tutorials, promotional videos, and long-form YouTube content.",
        },
        {
          question: "Can you edit YouTube Shorts and Instagram Reels?",
          answer: "Yes. Vertical 9:16 editing includes pacing, hook framing, synchronized captions, and audio balancing.",
        },
        {
          question: "Do you provide long-form editing?",
          answer: "Yes. Long-form 16:9 editing covers narrative cuts, B-roll integration, visual callouts, and audio/color cleanup.",
        },
        {
          question: "Can you add Telugu or Tenglish captions?",
          answer: "Yes. Captions can be prepared in English, Telugu, or Tenglish with keyword highlighting for clarity.",
        },
        {
          question: "Do you provide thumbnails and graphics?",
          answer: "Yes. YouTube thumbnails, Shorts covers, posters, social media posts, and educational carousels are available.",
        },
        {
          question: "What files should I provide?",
          answer: "Raw footage, any voice-over or audio files, logos/brand assets, script or outline, and reference videos if you have a preferred style.",
        },
        {
          question: "How is pricing calculated?",
          answer: "Pricing is custom-quoted based on video type, raw footage duration, final length, motion graphics complexity, and design deliverables.",
        },
        {
          question: "How are revisions handled?",
          answer: "Revision scope is agreed upon during project quotation so feedback and refinements are handled clearly.",
        },
        {
          question: "Can you match an editing reference?",
          answer: "Yes. Sharing reference links helps align pacing, caption styling, and visual direction before editing begins.",
        },
        {
          question: "How do I request an editing project?",
          answer: "Use the Request a Quote / Hire Me action in the Contact section below to share your project requirements.",
        },
      ],
    },
    contact: {
      badge: "Contact & Hiring",
      title: "Let’s Create Something Impactful",
      subtitle:
        "Ready to discuss a video edit, motion graphics explainer, or creator package? Reach out to request a custom quote.",
      requestQuoteCta: "Request a Quote",
      hireMeCta: "Hire Me",
      requestFormNotice:
        "Use the multi-step Video Editing Request Form to share your project scope, public reference links, and target timeline for review.",
      youtubeLabel: "YouTube Channel",
      emailLabel: "Direct Email",
      backToAll: "Switch Portfolio",
    },
    footer: {
      description:
        "Video Editor & Creative Content Creator crafting clear, engaging visual stories, motion graphics, and creator assets.",
      navigationHeading: "Creative Studio",
      galleriesHeading: "Galleries & Pages",
      portfoliosHeading: "Portfolios",
      developerPortfolio: "Developer Portfolio",
      allPortfolios: "All Portfolios",
      copyright: "Bhargava Sri Ram. All rights reserved.",
    },
  },
  te: {
    brand: {
      name: "భార్గవ్ శ్రీ రామ్ — వీడియో ఎడిటర్",
      shortName: "భార్గవ్ శ్రీ రామ్",
      role: "వీడియో ఎడిటర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్",
      philosophy: "నేర్చుకోండి • నిర్మించండి • ఆవిష్కరించండి • సృష్టించండి",
    },
    nav: {
      home: "హోమ్",
      about: "నా గురించి",
      work: "నా పనులు",
      thumbnails: "థంబ్‌నెయిల్స్",
      graphics: "గ్రాఫిక్స్",
      skills: "నైపుణ్యాలు",
      services: "సేవలు",
      pricing: "ధరలు",
      contact: "సంప్రదించండి",
      allPortfolios: "అన్ని పోర్ట్‌ఫోలియోలు",
      watchShowreel: "షోరీల్",
      hireMe: "హైర్ మీ",
      requestEditing: "ఎడిటింగ్ అభ్యర్థన",
      clientLogin: "క్లయింట్ లాగిన్",
      comingSoonBadge: "త్వరలో",
      menuLabel: "నావిగేషన్ మెనూ తెరవండి",
      closeMenuLabel: "నావిగేషన్ మెనూ మూసివేయండి",
    },
    controls: {
      languageLabel: "భాష మార్చండి",
      themeToLight: "లైట్ మోడ్‌కు మార్చండి",
      themeToDark: "డార్క్ మోడ్‌కు మార్చండి",
      switchPortfolio: "పోర్ట్‌ఫోలియో మార్చండి",
      close: "మూసివేయండి",
      previous: "మునుపటి",
      next: "తదుపరి",
      playVideo: "వీడియో లోడ్ చేసి ప్లే చేయండి",
      loadingMedia: "మీడియా లోడ్ అవుతోంది...",
      mediaError: "ఈ మీడియాను ప్రస్తుతం లోడ్ చేయలేకపోయాము.",
    },
    loader: {
      stage1Status: "క్రియేటివ్ స్టూడియో ప్రారంభమవుతోంది...",
      stage2Status: "క్రియేటివ్ వర్క్‌స్పేస్ సిద్ధంగా ఉంది",
      entering: "వీడియో ఎడిటర్ పోర్ట్‌ఫోలియోలోకి ప్రవేశిస్తోంది",
      skip: "దాటవేయండి",
    },
    hero: {
      badge: "వీడియో ఎడిటర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్",
      headline: "ప్రతి ఫ్రేమ్. ఒక కథ.",
      supportingHeadline: "రా ఫుటేజ్‌ను శక్తివంతమైన దృశ్య కథలుగా మార్చడం.",
      description:
        "క్రియేటర్లు మరియు వ్యాపారాలు తమ ఆలోచనలను ప్రభావవంతంగా తెలియజేయడానికి ఆకర్షణీయమైన వీడియోలు, మోషన్ గ్రాఫిక్స్, థంబ్‌నెయిల్స్ మరియు విజువల్ కంటెంట్‌ను రూపొందిస్తాను.",
      primaryCta: "నా పనులు చూడండి",
      secondaryCta: "హైర్ మీ",
      showreelCta: "షోరీల్ చూడండి",
      timelineTitle: "CREATIVE_TIMELINE_SEQ.PRPROJ",
      timelineStatus: "సిద్ధం",
      scrollHint: "కిందకు స్క్రోల్ చేయండి",
    },
    showreel: {
      badge: "షోరీల్",
      title: "ప్రత్యేక షోరీల్",
      comingSoonTitle: "షోరీల్ త్వరలో వస్తోంది",
      comingSoonDesc:
        "ప్రత్యేక వీడియో షోరీల్ సిద్ధమవుతోంది. ఈలోగా క్రింద ఉన్న క్రియేటివ్ వర్క్ గ్యాలరీ, థంబ్‌నెయిల్స్ మరియు ఎడిటింగ్ నైపుణ్యాలను చూడండి.",
      exploreWorkCta: "నా పనులు చూడండి",
      durationLabel: "నిడివి",
    },
    about: {
      badge: "నా గురించి",
      title: "టెక్నాలజీ మరియు విజువల్ స్టోరీటెల్లింగ్ కలయిక",
      intro:
        "భార్గవ్ శ్రీ రామ్ టెక్నాలజీ, వీడియో ఎడిటింగ్, మోషన్ గ్రాఫిక్స్ మరియు విజువల్ స్టోరీటెల్లింగ్‌ను కలిపి కంటెంట్ రూపొందించే డెవలపర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్ — భార్గవ్ టెక్ సొల్యూషన్స్ కింద ఎడ్యుకేషనల్ టెక్ కంటెంట్‌తో సహా.",
      journeyTitle: "క్రియేటివ్ ప్రయాణం",
      journeyBody:
        "సాంకేతిక అంశాలను స్పష్టంగా వివరించాలనే ఆసక్తితో మొదలై, ఎడ్యుకేషనల్ టెక్నాలజీ వీడియోలు, షార్ట్-ఫార్మ్ రీల్స్ మరియు విజువల్ ఎక్స్‌ప్లెయినర్ల ఎడిటింగ్‌గా ఎదిగింది.",
      approachTitle: "ఎడిటింగ్ దృక్పథం",
      approachBody:
        "ప్రతి కట్, క్యాప్షన్, సౌండ్ ఎఫెక్ట్ మరియు మోషన్ గ్రాఫిక్ వీక్షకులకు సందేశం స్పష్టంగా చేరేలా ఉండాలి.",
      goalsTitle: "క్రియేటివ్ లక్ష్యం",
      goalsBody:
        "క్రియేటర్లు మరియు వ్యాపారాల రా రికార్డింగ్‌లను ఆకర్షణీయమైన దృశ్య కథలుగా మరియు విజువల్ అసెట్స్‌గా తీర్చిదిద్దడం.",
    },
    stats: {
      badge: "ధృవీకరించబడిన గణాంకాలు",
      title: "క్రియేటివ్ సారాంశం",
    },
    work: {
      featuredBadge: "ప్రముఖ పనులు",
      featuredTitle: "ఎంపిక చేసిన క్రియేటివ్ ప్రాజెక్టులు",
      featuredSubtitle: "పబ్లిష్ చేసిన వీడియో ఎడిట్స్, ఎడ్యుకేషనల్ వీడియోలు మరియు మోషన్ ప్రాజెక్టులు.",
      galleryBadge: "పోర్ట్‌ఫోలియో గ్యాలరీ",
      galleryTitle: "క్రియేటివ్ వర్క్ గ్యాలరీ",
      gallerySubtitle: "ఫార్మాట్ మరియు విభాగం ఆధారంగా ఫిల్టర్ చేసి ఎడిటింగ్ వివరాలను చూడండి.",
      viewAllCta: "పూర్తి గ్యాలరీ చూడండి",
      viewProjectCta: "ప్రాజెక్ట్ చూడండి",
      publishedLinkCta: "పబ్లిష్ చేసిన వీడియో",
      searchPlaceholder: "ప్రాజెక్టులను వెతకండి...",
      emptyTitle: "క్రియేటివ్ ప్రాజెక్టులు సిద్ధమవుతున్నాయి",
      emptyDesc:
        "తదుపరి దశలో డైనమిక్ కంటెంట్ సిస్టమ్ ద్వారా పబ్లిష్ చేసిన తర్వాత ధృవీకరించబడిన ప్రాజెక్టులు ఇక్కడ కనిపిస్తాయి.",
      emptyCategoryDesc: "ఈ విభాగంలో ఇంకా పబ్లిష్ చేసిన ప్రాజెక్టులు లేవు.",
      shortFormTitle: "షార్ట్-ఫార్మ్ వీడియోలు (9:16)",
      longFormTitle: "లాంగ్-ఫార్మ్ వీడియోలు (16:9)",
      motionTitle: "మోషన్ గ్రాఫిక్స్",
      categories: {
        all: "అన్నీ",
        "short-form": "షార్ట్-ఫార్మ్ వీడియోలు",
        "long-form": "లాంగ్-ఫార్మ్ వీడియోలు",
        educational: "ఎడ్యుకేషనల్ వీడియోలు",
        "motion-graphics": "మోషన్ గ్రాఫిక్స్",
        thumbnails: "థంబ్‌నెయిల్స్",
        "social-graphics": "సోషల్ మీడియా గ్రాఫిక్స్",
        promotional: "ప్రమోషనల్ వీడియోలు",
        "before-after": "బిఫోర్ & ఆఫ్టర్",
      },
      projectTypes: {
        personal: "వ్యక్తిగత ప్రాజెక్ట్",
        educational: "ఎడ్యుకేషనల్ కంటెంట్",
        client: "క్లయింట్ ప్రాజెక్ట్",
        concept: "క్రియేటివ్ కాన్సెప్ట్",
      },
    },
    projectDetail: {
      backToWork: "నా పనులకు తిరిగి వెళ్ళండి",
      overview: "ప్రాజెక్ట్ సారాంశం",
      objective: "ప్రాజెక్ట్ లక్ష్యం",
      projectType: "వర్గీకరణ",
      platform: "ప్లాట్‌ఫారమ్",
      targetAudience: "లక్ష్య ప్రేక్షకులు",
      editingRequirements: "ఎడిటింగ్ అవసరాలు",
      creativeApproach: "క్రియేటివ్ విధానం",
      editingProcess: "ఎడిటింగ్ ప్రక్రియ",
      toolsUsed: "ఉపయోగించిన టూల్స్",
      techniques: "అమలు చేసిన టెక్నిక్స్",
      motionGraphics: "మోషన్ గ్రాఫిక్స్",
      captionStyling: "క్యాప్షన్స్ & సబ్‌టైటిల్స్",
      audioEnhancement: "ఆడియో మెరుగుదల",
      visualImprovements: "విజువల్ & కలర్ మెరుగుదల",
      challenges: "సవాళ్లు",
      solutions: "పరిష్కారాలు",
      beforeAfter: "బిఫోర్ & ఆఫ్టర్",
      gallery: "ప్రాజెక్ట్ గ్యాలరీ",
      finalOutcome: "తుది ఫలితం",
      watchPublished: "పబ్లిష్ చేసిన వీడియో చూడండి",
      relatedProjects: "సంబంధిత ప్రాజెక్టులు",
      notFoundTitle: "ప్రాజెక్ట్ కనుగొనబడలేదు",
      notFoundDesc: "ఈ ప్రాజెక్ట్ పబ్లిష్ చేయబడలేదు లేదా అందుబాటులో లేదు.",
    },
    beforeAfter: {
      badge: "మార్పు",
      title: "బిఫోర్ & ఆఫ్టర్ ప్రదర్శన",
      subtitle: "అనుమతి పొందిన రా ఫుటేజ్ మరియు తుది ఎడిట్ మధ్య పోలిక.",
      beforeLabel: "ముందు (రా)",
      afterLabel: "తర్వాత (ఎడిట్)",
      sideBySide: "పక్కపక్కనే",
      sliderMode: "స్లైడర్",
      tabMode: "ట్యాబ్స్",
      improvementsLabel: "ప్రధాన మెరుగుదలలు",
      emptyTitle: "బిఫోర్ & ఆఫ్టర్ పోలికలు సిద్ధమవుతున్నాయి",
      emptyDesc:
        "అనుమతి పొందిన పోలికలు మాత్రమే ఇక్కడ పబ్లిష్ చేయబడతాయి. ప్రైవేట్ క్లయింట్ ఫుటేజ్ ఎప్పటికీ చూపబడదు.",
    },
    thumbnails: {
      badge: "థంబ్‌నెయిల్ డిజైన్",
      title: "థంబ్‌నెయిల్ గ్యాలరీ",
      subtitle: "YouTube థంబ్‌నెయిల్స్, Shorts కవర్లు మరియు ఎడ్యుకేషనల్ డిజైన్లు.",
      emptyTitle: "థంబ్‌నెయిల్ గ్యాలరీ సిద్ధంగా ఉంది",
      emptyDesc: "ఆమోదించబడిన థంబ్‌నెయిల్ డిజైన్లు పబ్లిష్ చేసిన తర్వాత ఇక్కడ కనిపిస్తాయి.",
      relatedProject: "సంబంధిత ప్రాజెక్ట్",
    },
    graphics: {
      badge: "గ్రాఫిక్ డిజైన్",
      title: "గ్రాఫిక్ డిజైన్ గ్యాలరీ",
      subtitle: "సోషల్ మీడియా పోస్టులు, పోస్టర్లు, కరోసెల్స్ మరియు ఛానల్ బ్యానర్లు.",
      allFilter: "అన్ని గ్రాఫిక్స్",
      categories: {
        poster: "పోస్టర్లు",
        "social-post": "సోషల్ మీడియా పోస్టులు",
        carousel: "కరోసెల్స్",
        promotional: "ప్రమోషనల్",
        educational: "ఎడ్యుకేషనల్",
        banner: "ఛానల్ బ్యానర్లు",
      },
      emptyTitle: "గ్రాఫిక్ డిజైన్ గ్యాలరీ సిద్ధంగా ఉంది",
      emptyDesc: "ఆమోదించబడిన గ్రాఫిక్ డిజైన్లు పబ్లిష్ చేసిన తర్వాత ఇక్కడ కనిపిస్తాయి.",
      slideLabel: "స్లైడ్",
    },
    skills: {
      badge: "నైపుణ్యాలు",
      title: "ఎడిటింగ్ నైపుణ్యాలు",
      subtitle: "వీడియో ఎడిటింగ్, మోషన్, ఆడియో, క్యాప్షనింగ్ మరియు డిజైన్ విభాగాలు.",
      categories: [
        {
          id: "video-editing",
          title: "వీడియో ఎడిటింగ్",
          items: ["ట్రిమ్మింగ్ & కటింగ్", "పేసింగ్", "విజువల్ స్టోరీటెల్లింగ్", "B-Roll సమన్వయం", "షార్ట్ & లాంగ్ ఫార్మ్"],
        },
        {
          id: "motion-graphics",
          title: "మోషన్ గ్రాఫిక్స్",
          items: ["యానిమేటెడ్ టెక్స్ట్", "యానిమేటెడ్ ఐకాన్స్", "టెక్నికల్ వివరణలు", "లోగో యానిమేషన్", "విజువల్ ట్రాన్సిషన్స్"],
        },
        {
          id: "captions",
          title: "క్యాప్షన్స్ & సబ్‌టైటిల్స్",
          items: ["English క్యాప్షన్స్", "తెలుగు క్యాప్షన్స్", "Tenglish క్యాప్షన్స్", "యానిమేటెడ్ క్యాప్షన్స్", "కీవర్డ్ హైలైటింగ్"],
        },
        {
          id: "audio",
          title: "ఆడియో మెరుగుదల",
          items: ["బ్యాక్‌గ్రౌండ్ నాయిస్ తగ్గింపు", "సౌండ్ ఎఫెక్ట్స్", "బ్యాక్‌గ్రౌండ్ మ్యూజిక్", "వాయిస్ స్పష్టత", "ఆడియో బ్యాలెన్సింగ్"],
        },
        {
          id: "visual",
          title: "విజువల్ మెరుగుదల",
          items: ["లైటింగ్ సర్దుబాటు", "కలర్ కరెక్షన్", "కంపోజిషన్", "విజువల్ సమన్వయం"],
        },
        {
          id: "graphic-design",
          title: "గ్రాఫిక్ డిజైన్",
          items: ["థంబ్‌నెయిల్ డిజైన్", "పోస్టర్లు", "కరోసెల్స్", "సోషల్ మీడియా గ్రాఫిక్స్"],
        },
      ],
      toolsTitle: "ఎడిటింగ్ సాఫ్ట్‌వేర్ & టూల్స్",
      toolsSubtitle: "స్టూడియో వర్క్‌స్పేస్ ద్వారా నిర్ధారించబడిన సాఫ్ట్‌వేర్ టూల్స్.",
      toolsEmpty: "నిర్ధారించబడిన సాఫ్ట్‌వేర్ టూల్ బ్యాడ్జ్‌లు త్వరలో ఇక్కడ కనిపిస్తాయి.",
    },
    services: {
      badge: "సేవలు",
      title: "క్రియేటివ్ సేవలు",
      subtitle: "వీడియో ఎడిటింగ్, మోషన్ గ్రాఫిక్స్ మరియు క్రియేటర్ డిజైన్ సేవలు.",
      deliverablesLabel: "ప్రధాన డెలివరబుల్స్",
      requestQuoteCta: "కోట్ అభ్యర్థించండి",
      viewAllServices: "అన్ని సేవలు చూడండి",
    },
    pricing: {
      badge: "ప్యాకేజీలు & కోటేషన్",
      title: "ధరలు & ప్యాకేజీలు",
      subtitle: "మీ ఫుటేజ్, ఫార్మాట్ మరియు అవసరాలకు అనుగుణంగా ప్రాజెక్ట్ అంచనా.",
      notice:
        "వీడియో ఎడిటింగ్ ప్యాకేజీ ధరలు ప్రాజెక్ట్ అవసరాల ఆధారంగా నిర్ణయించబడతాయి. కస్టమ్ కోట్ కోసం మీ వివరాలను పంపండి.",
      requestQuoteCta: "కోట్ అభ్యర్థించండి",
      featuredBadge: "ప్రముఖ ఎంపిక",
    },
    workflow: {
      badge: "పని విధానం",
      title: "ప్రొఫెషనల్ ఎడిటింగ్ వర్క్‌ఫ్లో",
      subtitle: "స్పష్టత మరియు నాణ్యత కోసం 8-దశల ఎడిటింగ్ ప్రక్రియ.",
      stages: [
        { step: "01", title: "అవసరాలు & అసెట్స్", description: "కంటెంట్ లక్ష్యం, ఎడిటింగ్ శైలి మరియు డెలివరబుల్స్‌ను అర్థం చేసుకోవడం." },
        { step: "02", title: "ట్రాన్స్‌క్రిప్షన్ & ప్లానింగ్", description: "స్క్రిప్ట్ లేదా రికార్డింగ్‌ను పరిశీలించి ముఖ్యమైన భాగాలను గుర్తించడం." },
        { step: "03", title: "రఫ్ కట్", description: "అనవసరమైన గ్యాప్‌లు మరియు రిపీట్ టేక్‌లను తొలగించడం." },
        { step: "04", title: "క్యాప్షన్స్ & సబ్‌టైటిల్స్", description: "కీవర్డ్ హైలైటింగ్‌తో స్పష్టమైన క్యాప్షన్స్ జోడించడం." },
        { step: "05", title: "క్రియేటివ్ ఎడిటింగ్", description: "మోషన్ గ్రాఫిక్స్, ఐకాన్స్, యానిమేషన్లు మరియు ట్రాన్సిషన్స్ జోడించడం." },
        { step: "06", title: "ఆడియో & విజువల్ మెరుగుదల", description: "సౌండ్ స్థాయిలు, నాయిస్ క్లీనప్, లైటింగ్ మరియు కలర్ మెరుగుపరచడం." },
        { step: "07", title: "సమీక్ష & మార్పులు", description: "ఎడిట్ చేసిన డ్రాఫ్ట్‌ను పరిశీలించి సూచించిన మార్పులు చేయడం." },
        { step: "08", title: "తుది డెలివరీ", description: "ఆమోదించబడిన వీడియో మరియు క్రియేటివ్ అసెట్స్ అందించడం." },
      ],
    },
    testimonials: {
      badge: "అభిప్రాయాలు",
      title: "క్లయింట్లు & క్రియేటర్ల అభిప్రాయాలు",
      subtitle: "సహకారులు మరియు క్లయింట్ల నుండి ధృవీకరించబడిన అభిప్రాయాలు.",
    },
    faq: {
      badge: "సందేహాలు",
      title: "తరచుగా అడిగే ప్రశ్నలు",
      subtitle: "ఎడిటింగ్ సేవలు, క్యాప్షన్స్, ఫైళ్లు మరియు కోటేషన్ గురించి సాధారణ ప్రశ్నలు.",
      items: [
        {
          question: "మీరు ఎలాంటి వీడియోలను ఎడిట్ చేస్తారు?",
          answer: "షార్ట్-ఫార్మ్ వీడియోలు (YouTube Shorts, Instagram Reels), ఎడ్యుకేషనల్ టెక్నాలజీ వీడియోలు, ట్యుటోరియల్స్, ప్రమోషనల్ వీడియోలు మరియు లాంగ్-ఫార్మ్ YouTube కంటెంట్.",
        },
        {
          question: "YouTube Shorts మరియు Instagram Reels ఎడిట్ చేస్తారా?",
          answer: "అవును. 9:16 వర్టికల్ ఎడిటింగ్‌లో పేసింగ్, హుక్ ఫ్రేమింగ్, సింక్ క్యాప్షన్స్ మరియు ఆడియో బ్యాలెన్సింగ్ ఉంటాయి.",
        },
        {
          question: "లాంగ్-ఫార్మ్ వీడియో ఎడిటింగ్ అందిస్తారా?",
          answer: "అవును. 16:9 లాంగ్-ఫార్మ్ ఎడిటింగ్‌లో కథనం కట్స్, B-roll, విజువల్ కాల్‌అవుట్లు మరియు ఆడియో/కలర్ క్లీనప్ ఉంటాయి.",
        },
        {
          question: "తెలుగు లేదా Tenglish క్యాప్షన్స్ జోడిస్తారా?",
          answer: "అవును. English, తెలుగు మరియు Tenglish భాషలలో కీవర్డ్ హైలైటింగ్‌తో క్యాప్షన్స్ అందిస్తాము.",
        },
        {
          question: "థంబ్‌నెయిల్స్ మరియు గ్రాఫిక్స్ కూడా చేస్తారా?",
          answer: "అవును. YouTube థంబ్‌నెయిల్స్, Shorts కవర్లు, పోస్టర్లు, సోషల్ పోస్టులు మరియు కరోసెల్స్ అందిస్తాము.",
        },
        {
          question: "నేను ఏ ఫైళ్లను అందించాలి?",
          answer: "రా ఫుటేజ్, వాయిస్-ఓవర్ లేదా ఆడియో ఫైళ్లు, లోగోలు/బ్రాండ్ అసెట్స్, స్క్రిప్ట్ మరియు రిఫరెన్స్ వీడియోలు ఉంటే ఇవ్వవచ్చు.",
        },
        {
          question: "ధర ఎలా నిర్ణయించబడుతుంది?",
          answer: "వీడియో రకం, రా ఫుటేజ్ నిడివి, తుది నిడివి, మోషన్ గ్రాఫిక్స్ మరియు డిజైన్ అవసరాల ఆధారంగా కస్టమ్ కోట్ ఇవ్వబడుతుంది.",
        },
        {
          question: "రివిజన్లు ఎలా ఉంటాయి?",
          answer: "ప్రాజెక్ట్ కోటేషన్ సమయంలోనే రివిజన్ల వివరాలు స్పష్టంగా నిర్ణయించబడతాయి.",
        },
        {
          question: "రిఫరెన్స్ వీడియో శైలిలో ఎడిట్ చేయగలరా?",
          answer: "అవును. రిఫరెన్స్ లింక్‌లు పంచుకోవడం ద్వారా పేసింగ్ మరియు క్యాప్షన్ శైలిని సమన్వయం చేయవచ్చు.",
        },
        {
          question: "ఎడిటింగ్ ప్రాజెక్ట్‌ను ఎలా అభ్యర్థించాలి?",
          answer: "క్రింద ఉన్న సంప్రదింపు విభాగంలోని కోట్ అభ్యర్థించండి / హైర్ మీ ద్వారా మీ ప్రాజెక్ట్ వివరాలను పంపండి.",
        },
      ],
    },
    contact: {
      badge: "సంప్రదింపు & హైరింగ్",
      title: "కలిసి అద్భుతమైన కంటెంట్ సృష్టిద్దాం",
      subtitle:
        "వీడియో ఎడిట్, మోషన్ గ్రాఫిక్స్ లేదా క్రియేటర్ ప్యాకేజ్ గురించి చర్చించడానికి కస్టమ్ కోట్ అభ్యర్థించండి.",
      requestQuoteCta: "కోట్ అభ్యర్థించండి",
      hireMeCta: "హైర్ మీ",
      requestFormNotice:
        "మీ ప్రాజెక్ట్ వివరాలు, రిఫరెన్స్ లింకులు మరియు గడువును పంపడానికి మల్టీ-స్టెప్ వీడియో ఎడిటింగ్ రిక్వెస్ట్ ఫారమ్‌ను ఉపయోగించండి.",
      youtubeLabel: "YouTube ఛానల్",
      emailLabel: "డైరెక్ట్ ఇమెయిల్",
      backToAll: "పోర్ట్‌ఫోలియో మార్చండి",
    },
    footer: {
      description:
        "స్పష్టమైన దృశ్య కథలు, మోషన్ గ్రాఫిక్స్ మరియు క్రియేటర్ అసెట్స్ రూపొందించే వీడియో ఎడిటర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్.",
      navigationHeading: "క్రియేటివ్ స్టూడియో",
      galleriesHeading: "గ్యాలరీలు & పేజీలు",
      portfoliosHeading: "పోర్ట్‌ఫోలియోలు",
      developerPortfolio: "డెవలపర్ పోర్ట్‌ఫోలియో (భార్గవ్ టెక్ 4.0)",
      allPortfolios: "అన్ని పోర్ట్‌ఫోలియోలు",
      copyright: "భార్గవ్ శ్రీ రామ్. అన్ని హక్కులు ప్రత్యేకించబడ్డాయి.",
    },
  },
};

export function getCreativeDictionary(lang: CreativeLang): CreativeDictionary {
  return CREATIVE_DICTIONARY[lang] ?? CREATIVE_DICTIONARY.en;
}
