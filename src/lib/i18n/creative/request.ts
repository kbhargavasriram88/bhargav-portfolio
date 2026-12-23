import type { CreativeLang } from "./index";
import type { CreativeRequestServiceId } from "@/lib/creative/request-validation";

export interface CreativeRequestDictionary {
  pageTitle: string;
  pageSubtitle: string;
  badge: string;
  stepOf: string;
  steps: [string, string, string, string, string, string];
  serviceLabels: Record<CreativeRequestServiceId, string>;
  buttons: {
    previous: string;
    next: string;
    submit: string;
    submitting: string;
    edit: string;
    copyReference: string;
    copied: string;
    backToPortfolio: string;
    exploreWork: string;
    addLink: string;
    remove: string;
  };
  step1: {
    title: string;
    subtitle: string;
    fullName: string;
    email: string;
    phone: string;
    businessName: string;
    channelName: string;
    preferredContactMethod: string;
    contactOptions: Record<"email" | "phone" | "whatsapp" | "any", string>;
  };
  step2: {
    title: string;
    subtitle: string;
    primaryService: string;
    additionalServices: string;
  };
  step3: {
    title: string;
    subtitle: string;
    projectTitle: string;
    projectDescription: string;
    targetAudience: string;
    contentPlatform: string;
    editingStyle: string;
    creativeObjectives: string;
    additionalRequirements: string;
    conditionalTitle: string;
    fields: Record<string, string>;
  };
  step4: {
    title: string;
    subtitle: string;
    securityNote: string;
    referenceVideoLinks: string;
    referenceDesignLinks: string;
    linkPlaceholder: string;
    hasScript: string;
    hasRawFootage: string;
    hasLogo: string;
    hasBrandGuidelines: string;
    hasExistingThumbnail: string;
    assetNotes: string;
    yes: string;
    no: string;
    inProgress: string;
    upcoming: string;
  };
  step5: {
    title: string;
    subtitle: string;
    budgetUndecided: string;
    estimatedBudget: string;
    currency: string;
    flexibleDeadline: string;
    expectedDeliveryDate: string;
    priority: string;
    priorityOptions: Record<"standard" | "priority" | "urgent", string>;
    projectFrequency: string;
    frequencyOptions: Record<"one-time" | "recurring", string>;
    commercialNotes: string;
    budgetDisclaimer: string;
  };
  step6: {
    title: string;
    subtitle: string;
    privacyNoticeTitle: string;
    privacyNoticeBody: string;
    acknowledgmentLabel: string;
    sections: {
      client: string;
      services: string;
      requirements: string;
      assets: string;
      commercial: string;
    };
  };
  success: {
    title: string;
    message: string;
    referenceLabel: string;
    serviceLabel: string;
    statusLabel: string;
    statusValue: string;
    emailSentNote: string;
    emailSkippedNote: string;
  };
  errors: {
    fixHighlighted: string;
    minName: string;
    invalidEmail: string;
    invalidPhone: string;
    minTitle: string;
    minDescription: string;
    invalidUrl: string;
    pastDate: string;
    acknowledgeRequired: string;
  };
}

export const CREATIVE_REQUEST_I18N: Record<CreativeLang, CreativeRequestDictionary> = {
  en: {
    pageTitle: "Request Video Editing & Creative Services",
    pageSubtitle:
      "Share your project scope, creative references, and timeline. Every request is reviewed before a quotation or client portal invitation is sent.",
    badge: "Creative Project Intake",
    stepOf: "Step {current} of {total}",
    steps: [
      "Client Info",
      "Services",
      "Requirements",
      "Assets & Links",
      "Budget & Timeline",
      "Review & Submit",
    ],
    serviceLabels: {
      "short-form": "Short-Form Video Editing",
      "long-form": "Long-Form Video Editing",
      "motion-graphics": "Motion Graphics",
      "thumbnail-design": "Thumbnail Design",
      "graphic-design": "Graphic Design",
      "audio-enhancement": "Audio Enhancement",
      "captions-subtitles": "Captions & Subtitles",
      "complete-creator-package": "Complete Creator Package",
      "custom-project": "Custom Project",
    },
    buttons: {
      previous: "Previous",
      next: "Continue",
      submit: "Submit Request",
      submitting: "Submitting Request...",
      edit: "Edit",
      copyReference: "Copy Reference ID",
      copied: "Copied",
      backToPortfolio: "Return to Portfolio",
      exploreWork: "Explore More Work",
      addLink: "Add Link",
      remove: "Remove",
    },
    step1: {
      title: "Client Information",
      subtitle: "Tell us who is requesting the project and how we should reach you.",
      fullName: "Full Name *",
      email: "Email Address *",
      phone: "Phone Number (Optional)",
      businessName: "Business or Organization (Optional)",
      channelName: "YouTube Channel or Creator Name (Optional)",
      preferredContactMethod: "Preferred Contact Method",
      contactOptions: {
        email: "Email",
        phone: "Phone",
        whatsapp: "WhatsApp",
        any: "Any",
      },
    },
    step2: {
      title: "Service Selection",
      subtitle: "Select your primary service and any optional add-on services.",
      primaryService: "Primary Service *",
      additionalServices: "Optional Add-On Services",
    },
    step3: {
      title: "Project Requirements",
      subtitle: "Describe your project goals, platform, and service-specific details.",
      projectTitle: "Project Title *",
      projectDescription: "Detailed Project Description *",
      targetAudience: "Target Audience",
      contentPlatform: "Content Platform (e.g., YouTube, Instagram, LinkedIn)",
      editingStyle: "Preferred Editing Style",
      creativeObjectives: "Creative Objectives",
      additionalRequirements: "Additional Requirements",
      conditionalTitle: "Service-Specific Details",
      fields: {
        numberOfVideos: "Number of Videos",
        rawFootageDuration: "Approximate Raw Footage Duration",
        expectedFinalDuration: "Expected Final Duration",
        aspectRatio: "Preferred Aspect Ratio",
        captionLanguage: "Caption Language",
        captionStyle: "Caption Style",
        motionGraphicsNeeds: "Motion Graphics Requirements",
        backgroundMusicNeeds: "Background Music Preferences",
        thumbnailNeeded: "Thumbnail Required?",
        contentCategory: "Content Category",
        bRollNeeds: "B-Roll Requirements",
        audioCleanupNeeded: "Audio Cleanup Needed?",
        introOutroNeeded: "Intro / Outro Needed?",
        animationType: "Animation Type",
        approxDuration: "Approximate Duration",
        brandingAssetsAvailable: "Branding Assets Available?",
        expectedDeliverables: "Expected Deliverables",
        numberOfThumbnails: "Number of Thumbnails",
        videoTitleForThumbnail: "Video Title",
        thumbnailHeadline: "Thumbnail Headline Text",
        preferredDesignStyle: "Preferred Design Style",
        brandColors: "Existing Brand Colors",
        outputDimensions: "Output Dimensions",
        designType: "Design Type (Poster, Carousel, Banner, etc.)",
        numberOfDesigns: "Number of Designs",
        carouselSlideCount: "Carousel Slide Count",
        textContentSummary: "Text Content Summary",
        audioDuration: "Audio Duration",
        audioType: "Audio Type (Voice-over, Podcast, Interview)",
        noiseReductionNeeds: "Noise Reduction Needs",
        voicePreservationNeeds: "Voice Preservation Notes",
        audioBalancingNeeds: "Audio Balancing Needs",
        expectedOutputFormat: "Expected Output Format",
        spokenLanguage: "Spoken Language",
        subtitleFormat: "Subtitle Format (.srt, burned-in, etc.)",
        keywordHighlighting: "Keyword Highlighting?",
        shortFormCount: "Short-Form Video Count",
        longFormCount: "Long-Form Video Count",
        thumbnailCount: "Thumbnail Count",
        graphicCount: "Graphic Design Count",
        contentFrequency: "Content Frequency",
        targetPlatforms: "Target Publishing Platforms",
        customDeliverables: "Expected Custom Deliverables",
      },
    },
    step4: {
      title: "Creative Assets & Public References",
      subtitle: "Share public reference links and tell us which assets you already have.",
      securityNote:
        "Private raw footage and sensitive client files are NOT uploaded here. They are collected securely through the authenticated Creative Client Portal after request review and account verification.",
      referenceVideoLinks: "Public Reference Video Links (HTTPS)",
      referenceDesignLinks: "Public Reference Design Links (HTTPS)",
      linkPlaceholder: "https://...",
      hasScript: "Script Availability",
      hasRawFootage: "Raw Footage Availability",
      hasLogo: "Logo Available?",
      hasBrandGuidelines: "Brand Guidelines Available?",
      hasExistingThumbnail: "Existing Thumbnail Reference?",
      assetNotes: "Additional Asset Notes",
      yes: "Yes",
      no: "No",
      inProgress: "In Progress",
      upcoming: "Will Provide Later",
    },
    step5: {
      title: "Budget & Deadline",
      subtitle: "Share your target budget range and requested calendar timeline.",
      budgetUndecided: "Budget is undecided / request a custom quotation",
      estimatedBudget: "Estimated Budget",
      currency: "Currency",
      flexibleDeadline: "My delivery timeline is flexible",
      expectedDeliveryDate: "Requested Calendar Delivery Date",
      priority: "Project Priority",
      priorityOptions: {
        standard: "Standard",
        priority: "Priority",
        urgent: "Urgent",
      },
      projectFrequency: "Project Frequency",
      frequencyOptions: {
        "one-time": "One-Time Project",
        recurring: "Recurring / Ongoing",
      },
      commercialNotes: "Additional Commercial / Scheduling Notes",
      budgetDisclaimer:
        "Submitting an estimated budget or requested date does not constitute an approved quotation or binding delivery agreement.",
    },
    step6: {
      title: "Review & Submit",
      subtitle: "Verify your details before submitting your creative request.",
      privacyNoticeTitle: "Request Submission & Privacy Notice",
      privacyNoticeBody:
        "Your contact details and project requirements are stored privately for reviewing your request and preparing a quotation. Submitting this form does not create a binding contract, approve the project automatically, or create an unrestricted client account.",
      acknowledgmentLabel:
        "I understand that this is a project inquiry awaiting review and not a binding agreement.",
      sections: {
        client: "Client Information",
        services: "Selected Services",
        requirements: "Project Requirements",
        assets: "Assets & References",
        commercial: "Budget & Timeline",
      },
    },
    success: {
      title: "Request Submitted Successfully",
      message:
        "Your creative project request has been received. Your requirements will be reviewed before a quotation or project invitation is provided.",
      referenceLabel: "Request Reference ID",
      serviceLabel: "Primary Service",
      statusLabel: "Current Status",
      statusValue: "Submitted — Awaiting Review",
      emailSentNote: "A confirmation email has been sent to your email address.",
      emailSkippedNote:
        "Please save your Request Reference ID above for your records.",
    },
    errors: {
      fixHighlighted: "Please review the highlighted fields before continuing.",
      minName: "Please enter your full name (at least 2 characters).",
      invalidEmail: "Please enter a valid email address.",
      invalidPhone: "Please enter a valid phone number.",
      minTitle: "Please enter a project title (at least 3 characters).",
      minDescription: "Please describe your project (at least 15 characters).",
      invalidUrl: "All reference links must start with https:// and be valid URLs.",
      pastDate: "Requested delivery date cannot be in the past.",
      acknowledgeRequired: "Please acknowledge the submission notice to continue.",
    },
  },
  te: {
    pageTitle: "వీడియో ఎడిటింగ్ & క్రియేటివ్ సేవల అభ్యర్థన",
    pageSubtitle:
      "మీ ప్రాజెక్ట్ వివరాలు, రిఫరెన్సులు మరియు సమయాన్ని పంచుకోండి. కొటేషన్ లేదా క్లయింట్ పోర్టల్ ఆహ్వానం పంపే ముందు ప్రతి అభ్యర్థన పరిశీలించబడుతుంది.",
    badge: "క్రియేటివ్ ప్రాజెక్ట్ అభ్యర్థన",
    stepOf: "దశ {current} / {total}",
    steps: [
      "క్లయింట్ వివరాలు",
      "సేవలు",
      "ప్రాజెక్ట్ వివరాలు",
      "అసెట్స్ & లింకులు",
      "బడ్జెట్ & గడువు",
      "సమీక్ష & సమర్పణ",
    ],
    serviceLabels: {
      "short-form": "షార్ట్-ఫార్మ్ వీడియో ఎడిటింగ్",
      "long-form": "లాంగ్-ఫార్మ్ వీడియో ఎడిటింగ్",
      "motion-graphics": "మోషన్ గ్రాఫిక్స్",
      "thumbnail-design": "థంబ్‌నెయిల్ డిజైన్",
      "graphic-design": "గ్రాఫిక్ డిజైన్",
      "audio-enhancement": "ఆడియో మెరుగుదల",
      "captions-subtitles": "క్యాప్షన్స్ & సబ్‌టైటిల్స్",
      "complete-creator-package": "కంప్లీట్ క్రియేటర్ ప్యాకేజ్",
      "custom-project": "కస్టమ్ ప్రాజెక్ట్",
    },
    buttons: {
      previous: "వెనుకకు",
      next: "కొనసాగండి",
      submit: "అభ్యర్థన పంపండి",
      submitting: "సమర్పిస్తోంది...",
      edit: "మార్చండి",
      copyReference: "రిఫరెన్స్ ID కాపీ చేయండి",
      copied: "కాపీ అయింది",
      backToPortfolio: "పోర్ట్‌ఫోలియోకు వెళ్ళండి",
      exploreWork: "మరిన్ని పనులు చూడండి",
      addLink: "లింక్ జోడించండి",
      remove: "తొలగించండి",
    },
    step1: {
      title: "క్లయింట్ సమాచారం",
      subtitle: "మీ పేరు మరియు సంప్రదింపు వివరాలను నమోదు చేయండి.",
      fullName: "పూర్తి పేరు *",
      email: "ఇమెయిల్ చిరునామా *",
      phone: "ఫోన్ నంబర్ (ఐచ్ఛికం)",
      businessName: "వ్యాపారం లేదా సంస్థ పేరు (ఐచ్ఛికం)",
      channelName: "YouTube ఛానల్ లేదా క్రియేటర్ పేరు (ఐచ్ఛికం)",
      preferredContactMethod: "సంప్రదించడానికి ఇష్టపడే విధానం",
      contactOptions: {
        email: "ఇమెయిల్",
        phone: "ఫోన్",
        whatsapp: "WhatsApp",
        any: "ఏదైనా",
      },
    },
    step2: {
      title: "సేవ ఎంపిక",
      subtitle: "ప్రధాన సేవను మరియు అవసరమైతే అదనపు సేవలను ఎంచుకోండి.",
      primaryService: "ప్రధాన సేవ *",
      additionalServices: "అదనపు సేవలు (ఐచ్ఛికం)",
    },
    step3: {
      title: "ప్రాజెక్ట్ అవసరాలు",
      subtitle: "మీ ప్రాజెక్ట్ లక్ష్యాలు, ప్లాట్‌ఫారమ్ మరియు సేవా వివరాలను తెలియజేయండి.",
      projectTitle: "ప్రాజెక్ట్ శీర్షిక *",
      projectDescription: "ప్రాజెక్ట్ వివరణ *",
      targetAudience: "లక్ష్య ప్రేక్షకులు",
      contentPlatform: "కంటెంట్ ప్లాట్‌ఫారమ్ (YouTube, Instagram మొదలైనవి)",
      editingStyle: "ఇష్టపడే ఎడిటింగ్ శైలి",
      creativeObjectives: "క్రియేటివ్ లక్ష్యాలు",
      additionalRequirements: "అదనపు అవసరాలు",
      conditionalTitle: "సేవా-నిర్దిష్ట వివరాలు",
      fields: {
        numberOfVideos: "వీడియోల సంఖ్య",
        rawFootageDuration: "రా ఫుటేజ్ నిడివి",
        expectedFinalDuration: "ఆశించిన తుది నిడివి",
        aspectRatio: "యాస్పెక్ట్ రేషియో",
        captionLanguage: "క్యాప్షన్ భాష",
        captionStyle: "క్యాప్షన్ శైలి",
        motionGraphicsNeeds: "మోషన్ గ్రాఫిక్స్ అవసరాలు",
        backgroundMusicNeeds: "బ్యాక్‌గ్రౌండ్ మ్యూజిక్",
        thumbnailNeeded: "థంబ్‌నెయిల్ అవసరమా?",
        contentCategory: "కంటెంట్ విభాగం",
        bRollNeeds: "B-Roll అవసరాలు",
        audioCleanupNeeded: "ఆడియో క్లీనప్ అవసరమా?",
        introOutroNeeded: "ఇంట్రో / అవుట్రో అవసరమా?",
        animationType: "యానిమేషన్ రకం",
        approxDuration: "సుమారు నిడివి",
        brandingAssetsAvailable: "బ్రాండింగ్ అసెట్స్ ఉన్నాయా?",
        expectedDeliverables: "ఆశించిన డెలివరబుల్స్",
        numberOfThumbnails: "థంబ్‌నెయిల్స్ సంఖ్య",
        videoTitleForThumbnail: "వీడియో శీర్షిక",
        thumbnailHeadline: "థంబ్‌నెయిల్ హెడ్‌లైన్",
        preferredDesignStyle: "డిజైన్ శైలి",
        brandColors: "బ్రాండ్ రంగులు",
        outputDimensions: "అవుట్‌పుట్ కొలతలు",
        designType: "డిజైన్ రకం (పోస్టర్, కరోసెల్ మొదలైనవి)",
        numberOfDesigns: "డిజైన్ల సంఖ్య",
        carouselSlideCount: "కరోసెల్ స్లైడ్ల సంఖ్య",
        textContentSummary: "టెక్స్ట్ కంటెంట్ సారాంశం",
        audioDuration: "ఆడియో నిడివి",
        audioType: "ఆడియో రకం",
        noiseReductionNeeds: "నాయిస్ తగ్గింపు అవసరాలు",
        voicePreservationNeeds: "వాయిస్ స్పష్టత వివరాలు",
        audioBalancingNeeds: "ఆడియో బ్యాలెన్సింగ్",
        expectedOutputFormat: "అవుట్‌పుట్ ఫార్మాట్",
        spokenLanguage: "మాట్లాడే భాష",
        subtitleFormat: "సబ్‌టైటిల్ ఫార్మాట్",
        keywordHighlighting: "కీవర్డ్ హైలైటింగ్?",
        shortFormCount: "షార్ట్-ఫార్మ్ వీడియోల సంఖ్య",
        longFormCount: "లాంగ్-ఫార్మ్ వీడియోల సంఖ్య",
        thumbnailCount: "థంబ్‌నెయిల్స్ సంఖ్య",
        graphicCount: "గ్రాఫిక్ డిజైన్ల సంఖ్య",
        contentFrequency: "కంటెంట్ ఫ్రీక్వెన్సీ",
        targetPlatforms: "ప్రచురణ ప్లాట్‌ఫారమ్స్",
        customDeliverables: "కస్టమ్ డెలివరబుల్స్",
      },
    },
    step4: {
      title: "క్రియేటివ్ అసెట్స్ & రిఫరెన్సులు",
      subtitle: "పబ్లిక్ రిఫరెన్స్ లింకులను మరియు మీ వద్ద ఉన్న అసెట్స్ వివరాలను ఇవ్వండి.",
      securityNote:
        "ప్రైవేట్ రా ఫుటేజ్ మరియు సున్నితమైన ఫైళ్లు ఇక్కడ అప్‌లోడ్ చేయబడవు. అభ్యర్థన పరిశీలన తర్వాత సురక్షితమైన క్లయింట్ పోర్టల్ ద్వారా సేకరించబడతాయి.",
      referenceVideoLinks: "పబ్లిక్ రిఫరెన్స్ వీడియో లింకులు (HTTPS)",
      referenceDesignLinks: "పబ్లిక్ రిఫరెన్స్ డిజైన్ లింకులు (HTTPS)",
      linkPlaceholder: "https://...",
      hasScript: "స్క్రిప్ట్ అందుబాటులో ఉందా?",
      hasRawFootage: "రా ఫుటేజ్ అందుబాటులో ఉందా?",
      hasLogo: "లోగో ఉందా?",
      hasBrandGuidelines: "బ్రాండ్ గైడ్‌లైన్స్ ఉన్నాయా?",
      hasExistingThumbnail: "పాత థంబ్‌నెయిల్ రిఫరెన్స్ ఉందా?",
      assetNotes: "అసెట్స్ గురించి అదనపు గమనికలు",
      yes: "అవును",
      no: "లేదు",
      inProgress: "సిద్ధమవుతోంది",
      upcoming: "తర్వాత అందిస్తాను",
    },
    step5: {
      title: "బడ్జెట్ & గడువు",
      subtitle: "మీ అంచనా బడ్జెట్ మరియు ఆశించిన డెలివరీ తేదీని తెలియజేయండి.",
      budgetUndecided: "బడ్జెట్ ఇంకా నిర్ణయించలేదు / కస్టమ్ కోట్ కావాలి",
      estimatedBudget: "అంచనా బడ్జెట్",
      currency: "కరెన్సీ",
      flexibleDeadline: "డెలివరీ సమయం ఫ్లెక్సిబుల్‌గా ఉంది",
      expectedDeliveryDate: "ఆశించిన డెలివరీ తేదీ",
      priority: "ప్రాధాన్యత",
      priorityOptions: {
        standard: "సాధారణం",
        priority: "ప్రాధాన్యత",
        urgent: "అత్యవసరం",
      },
      projectFrequency: "ప్రాజెక్ట్ రకం",
      frequencyOptions: {
        "one-time": "ఒకసారి ప్రాజెక్ట్",
        recurring: "నెలవారీ / నిరంతరం",
      },
      commercialNotes: "అదనపు గమనికలు",
      budgetDisclaimer:
        "అంచనా బడ్జెట్ లేదా తేదీని పంపడం ఆమోదించబడిన కొటేషన్ లేదా ఒప్పందం కాదు.",
    },
    step6: {
      title: "సమీక్ష & సమర్పణ",
      subtitle: "పంపే ముందు మీ వివరాలను ఒకసారి సరిచూసుకోండి.",
      privacyNoticeTitle: "అభ్యర్థన & గోప్యతా గమనిక",
      privacyNoticeBody:
        "మీ సంప్రదింపు వివరాలు మరియు ప్రాజెక్ట్ అవసరాలు మీ అభ్యర్థనను పరిశీలించడానికి మాత్రమే ప్రైవేట్‌గా భద్రపరచబడతాయి.",
      acknowledgmentLabel:
        "ఇది పరిశీలనలో ఉన్న ప్రాజెక్ట్ అభ్యర్థన మాత్రమేనని, ఒప్పందం కాదని నేను అర్థం చేసుకున్నాను.",
      sections: {
        client: "క్లయింట్ సమాచారం",
        services: "ఎంచుకున్న సేవలు",
        requirements: "ప్రాజెక్ట్ అవసరాలు",
        assets: "అసెట్స్ & లింకులు",
        commercial: "బడ్జెట్ & గడువు",
      },
    },
    success: {
      title: "అభ్యర్థన విజయవంతంగా పంపబడింది",
      message:
        "మీ క్రియేటివ్ ప్రాజెక్ట్ అభ్యర్థన అందింది. కొటేషన్ లేదా ప్రాజెక్ట్ ఆహ్వానం అందించే ముందు మీ వివరాలు పరిశీలించబడతాయి.",
      referenceLabel: "రిక్వెస్ట్ రిఫరెన్స్ ID",
      serviceLabel: "ప్రధాన సేవ",
      statusLabel: "ప్రస్తుత స్థితి",
      statusValue: "సమర్పించబడింది — పరిశీలనలో ఉంది",
      emailSentNote: "మీ ఇమెయిల్‌కు నిర్ధారణ సందేశం పంపబడింది.",
      emailSkippedNote: "దయచేసి మీ రిఫరెన్స్ ID ను భద్రపరుచుకోండి.",
    },
    errors: {
      fixHighlighted: "కొనసాగే ముందు హైలైట్ చేసిన వివరాలను సరిచేయండి.",
      minName: "దయచేసి మీ పూర్తి పేరును నమోదు చేయండి.",
      invalidEmail: "దయచేసి సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.",
      invalidPhone: "దయచేసి సరైన ఫోన్ నంబర్‌ను నమోదు చేయండి.",
      minTitle: "దయచేసి ప్రాజెక్ట్ శీర్షికను నమోదు చేయండి.",
      minDescription: "దయచేసి కనీసం 15 అక్షరాలతో ప్రాజెక్ట్ వివరణ ఇవ్వండి.",
      invalidUrl: "అన్ని రిఫరెన్స్ లింకులు https:// తో ప్రారంభమయ్యే సరైన URL లుగా ఉండాలి.",
      pastDate: "డెలివరీ తేదీ గతంలో ఉండకూడదు.",
      acknowledgeRequired: "సమర్పించడానికి ముందు దయచేసి గమనికను అంగీకరించండి.",
    },
  },
};
