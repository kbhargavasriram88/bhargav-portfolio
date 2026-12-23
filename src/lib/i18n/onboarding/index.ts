import type { OnboardingLocale } from "@/lib/onboarding/types";

export interface OnboardingDictionary {
  badge: string;
  title: string;
  subtitle: string;
  stepOf: string;
  stageLabel: string;
  steps: string[];
  stepHelp: string[];
  actions: {
    back: string;
    continue: string;
    saveExit: string;
    saving: string;
    reset: string;
    resetConfirm: string;
    requestPricing: string;
    pricingPending: string;
    pricingApproved: string;
    pricingRejected: string;
    pricingRevoked: string;
    submitRequest: string;
    submitting: string;
    acceptQuote: string;
    submitProof: string;
    signInOrVerify: string;
    goToPortal: string;
    returnToReview: string;
    yes: string;
    no: string;
  };
  labels: {
    clientName: string;
    authorizedRep: string;
    email: string;
    phone: string;
    whatsapp: string;
    location: string;
    businessCategory: string;
    businessType: string;
    selectCategory: string;
    selectBusinessType: string;
    searchFeatures: string;
    otherBusinessDetails: string;
    businessName: string;
    yearsInBusiness: string;
    serviceArea: string;
    existingLinks: string;
    projectGoals: string;
    targetAudience: string;
    designPreference: string;
    colorPreference: string;
    hasLogo: string;
    websiteLanguages: string;
    contentProvider: string;
    startDate: string;
    expectedDeadline: string;
    budgetRange: string;
    domainHostingNeeds: string;
    customFeatures: string;
    couponCode: string;
    applyCoupon: string;
    categorySummary: string;
    subtotal: string;
    couponDiscount: string;
    developmentTotal: string;
    advanceDue: string;
    remainingBalance: string;
    recurringSeparate: string;
    customQuoteNotice: string;
    paymentWithheldNotice: string;
    transactionRef: string;
    paidAmountInr: string;
    proofUpload: string;
    recommendedFromAnswers: string;
    noPublishedQuestions: string;
    noPublishedCatalog: string;
    draftSaved: string;
    draftRestored: string;
    submissionRecorded: string;
    awaitingQuoteTitle: string;
    awaitingQuoteBody: string;
    notSubmittedTitle: string;
    notSubmittedBody: string;
    requestReference: string;
    nextStepsTitle: string;
    requiredBadge: string;
    recommendedBadge: string;
  };
  errors: {
    step1Required: string;
    step2Required: string;
    otherDetailsRequired: string;
    step3Required: string;
    deadlineBeforeStart: string;
    saveFailed: string;
    networkError: string;
    quotePreviewFailed: string;
  };
  warnings: {
    typeChangeConfirm: string;
    verifiedAccountRequired: string;
    guestDraftHint: string;
  };
}

export const ONBOARDING_DICTIONARY: Record<OnboardingLocale, OnboardingDictionary> = {
  en: {
    badge: "Dynamic Project Onboarding",
    title: "Request Your Custom Website",
    subtitle:
      "Tailored business discovery, category-wise quotation, and secure project activation.",
    stepOf: "Step {step} of 7",
    stageLabel: "Stage",
    steps: [
      "Client Information",
      "Business Discovery",
      "Business Requirements",
      "Website & Features",
      "Design & Planning",
      "Quotation & Discount",
      "Submission & Next Steps",
    ],
    stepHelp: [
      "Enter primary contact details. Guests can draft freely; verified email is required to submit.",
      "Choose your published business category and type to load tailored discovery questions.",
      "Answer business-specific requirements. Relevant features are automatically recommended.",
      "Select required pages and modules. Individual rates stay hidden until approved disclosure.",
      "Share visual style, timeline, content readiness, and domain/hosting preferences.",
      "Review server-computed category totals, apply an issued coupon, and submit your scope.",
      "Track your submission reference and next gated actions in the Development Client Portal.",
    ],
    actions: {
      back: "Back",
      continue: "Continue",
      saveExit: "Save Draft",
      saving: "Saving...",
      reset: "Reset",
      resetConfirm: "Clear all unsaved answers in this form?",
      requestPricing: "Request Feature Pricing",
      pricingPending: "Pricing Disclosure Pending",
      pricingApproved: "Itemized Pricing Approved",
      pricingRejected: "Pricing Disclosure Rejected",
      pricingRevoked: "Pricing Disclosure Revoked",
      submitRequest: "Submit Requirements",
      submitting: "Submitting...",
      acceptQuote: "Accept Quotation & Proceed",
      submitProof: "Submit Payment Evidence",
      signInOrVerify: "Sign In / Verify Email",
      goToPortal: "Open Client Portal",
      returnToReview: "Return to Review & Submit",
      yes: "Yes",
      no: "No",
    },
    labels: {
      clientName: "Client / Organization Name",
      authorizedRep: "Authorized Representative",
      email: "Contact Email",
      phone: "Phone Number",
      whatsapp: "WhatsApp Number (Optional)",
      location: "City / Location",
      businessCategory: "Business Category",
      businessType: "Business Type",
      selectCategory: "-- Select Category --",
      selectBusinessType: "-- Select Business Type --",
      searchFeatures: "Search pages or features...",
      otherBusinessDetails: "Describe Your Business Type",
      businessName: "Official Business Name",
      yearsInBusiness: "Years in Business",
      serviceArea: "Service Area / Region",
      existingLinks: "Existing Website or Social Links",
      projectGoals: "Primary Website Goals",
      targetAudience: "Target Audience",
      designPreference: "Design Style Preference",
      colorPreference: "Brand Colors (Optional)",
      hasLogo: "Logo / Brand Assets",
      websiteLanguages: "Website Languages",
      contentProvider: "Content Provider",
      startDate: "Preferred Start Date",
      expectedDeadline: "Expected Launch Deadline",
      budgetRange: "Estimated Budget Range",
      domainHostingNeeds: "Domain, Hosting & Maintenance",
      customFeatures: "Additional / Custom Requirements",
      couponCode: "Coupon Code (Admin-Issued)",
      applyCoupon: "Apply",
      categorySummary: "Category-Wise Quotation Summary",
      subtotal: "Eligible Subtotal",
      couponDiscount: "Coupon Discount",
      developmentTotal: "Estimated Development Total",
      advanceDue: "Advance Payment Due",
      remainingBalance: "Remaining Balance",
      recurringSeparate: "Separate Recurring / Pass-Through Charges",
      customQuoteNotice:
        "One or more selected items require custom administrator review. Submit your requirements to receive an official quotation.",
      paymentWithheldNotice:
        "Payment instructions and test QR are unlocked in your Client Portal only after you explicitly accept an issued quotation.",
      transactionRef: "Transaction / UTR Reference",
      paidAmountInr: "Amount Paid (INR)",
      proofUpload: "Upload Payment Proof (PNG, JPG, WEBP, PDF — max 5MB)",
      recommendedFromAnswers: "Recommended from your Step 3 answers",
      noPublishedQuestions:
        "No additional business-specific questions are published for this business type yet. You may proceed to select features.",
      noPublishedCatalog:
        "No published catalog features are active yet. Describe your required pages and modules below for custom quotation review.",
      draftSaved: "Draft saved",
      draftRestored: "Restored saved draft",
      submissionRecorded: "Requirements submitted successfully",
      awaitingQuoteTitle: "Requirements Submitted — Awaiting Quotation Review",
      awaitingQuoteBody:
        "Your requirements have been recorded with a permanent reference code. Our team will review your scope and issue a formal quotation in your Client Portal.",
      notSubmittedTitle: "Draft Not Submitted Yet",
      notSubmittedBody:
        "Review your quotation summary on Step 6 and click Submit Requirements to generate your official request reference.",
      requestReference: "Request Reference",
      nextStepsTitle: "What Happens Next",
      requiredBadge: "Required",
      recommendedBadge: "Recommended",
    },
    errors: {
      step1Required: "Please fill in Client Name, Email, and Phone Number.",
      step2Required: "Please select Business Category, Business Type, and enter Business Name.",
      otherDetailsRequired: "Please describe your custom business type.",
      step3Required: "Please complete all required business requirement fields.",
      deadlineBeforeStart: "Expected deadline cannot be earlier than the start date.",
      saveFailed: "Unable to save draft.",
      networkError: "Network error. Please retry.",
      quotePreviewFailed: "Unable to compute quotation preview right now.",
    },
    warnings: {
      typeChangeConfirm:
        "Changing your business type will clear incompatible business-specific answers. Continue?",
      verifiedAccountRequired:
        "Sign in or verify your email to submit your request, claim this draft across devices, or request itemized pricing.",
      guestDraftHint:
        "Your draft is saved in this browser session. Sign in or verify your email before Step 6 to submit.",
    },
  },
  te: {
    badge: "డైనమిక్ ప్రాజెక్ట్ ఆన్‌బోర్డింగ్",
    title: "మీ కస్టమ్ వెబ్‌సైట్ అభ్యర్థన",
    subtitle:
      "మీ వ్యాపారానికి అనుగుణమైన ప్రశ్నావళి, స్పష్టమైన కొటేషన్ మరియు సురక్షిత ప్రాజెక్ట్ ప్రారంభం.",
    stepOf: "దశ {step} / 7",
    stageLabel: "దశ",
    steps: [
      "క్లయింట్ వివరాలు",
      "వ్యాపార వివరాలు",
      "వ్యాపార అవసరాలు",
      "వెబ్‌సైట్ & ఫీచర్లు",
      "డిజైన్ & ప్రణాళిక",
      "కొటేషన్ & డిస్కౌంట్",
      "సమర్పణ & తదుపరి దశలు",
    ],
    stepHelp: [
      "మీ సంప్రదింపు వివరాలను నమోదు చేయండి. డ్రాఫ్ట్ సేవ్ చేయవచ్చు; సమర్పించడానికి ఇమెయిల్ ధృవీకరణ అవసరం.",
      "మీ వ్యాపార విభాగం మరియు రకాన్ని ఎంచుకోండి.",
      "మీ వ్యాపారానికి ప్రత్యేకమైన ప్రశ్నలకు సమాధానం ఇవ్వండి.",
      "మీకు అవసరమైన పేజీలు మరియు ఫీచర్లను ఎంచుకోండి.",
      "డిజైన్ శైలి, సమయపాలన మరియు డొమైన్/హోస్టింగ్ ప్రాధాన్యతలను తెలపండి.",
      "విభాగాల వారీ కొటేషన్‌ను సమీక్షించి, కూపన్ ఉంటే వర్తింపజేసి సమర్పించండి.",
      "మీ అభ్యర్థన నంబర్ మరియు తదుపరి దశలను క్లయింట్ పోర్టల్‌లో చూడండి.",
    ],
    actions: {
      back: "వెనుకకు",
      continue: "కొనసాగించండి",
      saveExit: "డ్రాఫ్ట్ సేవ్ చేయండి",
      saving: "సేవ్ అవుతోంది...",
      reset: "రీసెట్",
      resetConfirm: "ఈ ఫారమ్‌లోని వివరాలను తొలగించాలనుకుంటున్నారా?",
      requestPricing: "ఫీచర్ ధరలను అభ్యర్థించండి",
      pricingPending: "ధరల అనుమతి పెండింగ్‌లో ఉంది",
      pricingApproved: "వివరమైన ధరలకు అనుమతి లభించింది",
      pricingRejected: "ధరల అభ్యర్థన తిరస్కరించబడింది",
      pricingRevoked: "ధరల అనుమతి రద్దు చేయబడింది",
      submitRequest: "అభ్యర్థనను సమర్పించండి",
      submitting: "సమర్పిస్తోంది...",
      acceptQuote: "కొటేషన్ అంగీకరించి కొనసాగండి",
      submitProof: "చెల్లింపు ఆధారాన్ని సమర్పించండి",
      signInOrVerify: "సైన్ ఇన్ / ఇమెయిల్ ధృవీకరించండి",
      goToPortal: "క్లయింట్ పోర్టల్ తెరవండి",
      returnToReview: "సమీక్షకు తిరిగి వెళ్ళండి",
      yes: "అవును",
      no: "కాదు",
    },
    labels: {
      clientName: "క్లయింట్ / సంస్థ పేరు",
      authorizedRep: "అధికారిక ప్రతినిధి పేరు",
      email: "ఇమెయిల్ చిరునామా",
      phone: "ఫోన్ నంబర్",
      whatsapp: "వాట్సాప్ నంబర్ (ఐచ్ఛికం)",
      location: "నగరం / ప్రాంతం",
      businessCategory: "వ్యాపార విభాగం",
      businessType: "వ్యాపార రకం",
      selectCategory: "-- విభాగాన్ని ఎంచుకోండి --",
      selectBusinessType: "-- వ్యాపార రకాన్ని ఎంచుకోండి --",
      searchFeatures: "పేజీలు లేదా ఫీచర్లను వెతకండి...",
      otherBusinessDetails: "మీ వ్యాపార రకాన్ని వివరించండి",
      businessName: "అధికారిక వ్యాపార పేరు",
      yearsInBusiness: "వ్యాపార అనుభవం (సంవత్సరాలు)",
      serviceArea: "సేవా ప్రాంతం",
      existingLinks: "ప్రస్తుత వెబ్‌సైట్ లేదా సోషల్ లింకులు",
      projectGoals: "వెబ్‌సైట్ ప్రధాన లక్ష్యాలు",
      targetAudience: "లక్ష్య కస్టమర్లు",
      designPreference: "డిజైన్ శైలి ప్రాధాన్యత",
      colorPreference: "బ్రాండ్ రంగులు (ఐచ్ఛికం)",
      hasLogo: "లోగో / బ్రాండ్ ఆస్తులు",
      websiteLanguages: "వెబ్‌సైట్ భాషలు",
      contentProvider: "కంటెంట్ ఎవరు అందిస్తారు?",
      startDate: "ప్రారంభ తేదీ",
      expectedDeadline: "ఆశించిన పూర్తి తేదీ",
      budgetRange: "అంచనా బడ్జెట్",
      domainHostingNeeds: "డొమైన్, హోస్టింగ్ & నిర్వహణ",
      customFeatures: "అదనపు / ప్రత్యేక అవసరాలు",
      couponCode: "కూపన్ కోడ్",
      applyCoupon: "వర్తింపజేయండి",
      categorySummary: "విభాగాల వారీ కొటేషన్ సారాంశం",
      subtotal: "ఉప-మొత్తం",
      couponDiscount: "కూపన్ డిస్కౌంట్",
      developmentTotal: "అంచనా డెవలప్‌మెంట్ మొత్తం",
      advanceDue: "చెల్లించాల్సిన అడ్వాన్స్",
      remainingBalance: "మిగిలిన బ్యాలెన్స్",
      recurringSeparate: "ప్రత్యేక పునరావృత / థర్డ్-పార్టీ ఛార్జీలు",
      customQuoteNotice:
        "ఎంచుకున్న కొన్ని అంశాలకు కస్టమ్ కొటేషన్ అవసరం. అడ్మిన్ సమీక్ష కోసం మీ అభ్యర్థనను సమర్పించండి.",
      paymentWithheldNotice:
        "జారీ చేసిన కొటేషన్‌ను అంగీకరించిన తర్వాత మాత్రమే మీ క్లయింట్ పోర్టల్‌లో చెల్లింపు వివరాలు కనిపిస్తాయి.",
      transactionRef: "లావాదేవీ / UTR నంబర్",
      paidAmountInr: "చెల్లించిన మొత్తం (INR)",
      proofUpload: "చెల్లింపు రసీదు అప్‌లోడ్ చేయండి (PNG, JPG, WEBP, PDF — గరిష్టం 5MB)",
      recommendedFromAnswers: "మీ దశ 3 సమాధానాల ఆధారంగా సూచించినవి",
      noPublishedQuestions:
        "ఈ వ్యాపార రకానికి అదనపు ప్రశ్నలు ఇంకా ప్రచురించబడలేదు. మీరు ఫీచర్ల ఎంపికకు కొనసాగవచ్చు.",
      noPublishedCatalog:
        "ఇంకా ఫీచర్ కేటలాగ్ ప్రచురించబడలేదు. మీ అవసరాలను క్రింద వివరించండి.",
      draftSaved: "డ్రాఫ్ట్ సేవ్ చేయబడింది",
      draftRestored: "సేవ్ చేసిన డ్రాఫ్ట్ పునరుద్ధరించబడింది",
      submissionRecorded: "అభ్యర్థన విజయవంతంగా సమర్పించబడింది",
      awaitingQuoteTitle: "అభ్యర్థన సమర్పించబడింది — కొటేషన్ సమీక్షలో ఉంది",
      awaitingQuoteBody:
        "మీ అభ్యర్థన నమోదు చేయబడింది. మా బృందం మీ అవసరాలను సమీక్షించి మీ క్లయింట్ పోర్టల్‌లో కొటేషన్ జారీ చేస్తుంది.",
      notSubmittedTitle: "అభ్యర్థన ఇంకా సమర్పించబడలేదు",
      notSubmittedBody:
        "దశ 6 వద్ద మీ కొటేషన్ సారాంశాన్ని సమీక్షించి, అభ్యర్థనను సమర్పించండి బటన్ నొక్కండి.",
      requestReference: "అభ్యర్థన నంబర్",
      nextStepsTitle: "తదుపరి ఏమి జరుగుతుంది",
      requiredBadge: "తప్పనిసరి",
      recommendedBadge: "సూచించబడింది",
    },
    errors: {
      step1Required: "దయచేసి క్లయింట్ పేరు, ఇమెయిల్ మరియు ఫోన్ నంబర్ నమోదు చేయండి.",
      step2Required: "దయచేసి వ్యాపార విభాగం, వ్యాపార రకం మరియు వ్యాపార పేరు నమోదు చేయండి.",
      otherDetailsRequired: "దయచేసి మీ ప్రత్యేక వ్యాపార రకాన్ని వివరించండి.",
      step3Required: "దయచేసి అన్ని తప్పనిసరి వ్యాపార అవసరాల ఫీల్డ్‌లను పూర్తి చేయండి.",
      deadlineBeforeStart: "ఆశించిన పూర్తి తేదీ ప్రారంభ తేదీ కంటే ముందు ఉండకూడదు.",
      saveFailed: "డ్రాఫ్ట్ సేవ్ చేయడంలో విఫలమైంది.",
      networkError: "నెట్‌వర్క్ లోపం. దయచేసి మళ్ళీ ప్రయత్నించండి.",
      quotePreviewFailed: "ప్రస్తుతం కొటేషన్ ప్రివ్యూ లెక్కించడం సాధ్యం కాలేదు.",
    },
    warnings: {
      typeChangeConfirm:
        "వ్యాపార రకాన్ని మారిస్తే పాత ప్రశ్నల సమాధానాలు రీసెట్ అవుతాయి. కొనసాగాలా?",
      verifiedAccountRequired:
        "అభ్యర్థన సమర్పించడానికి, డ్రాఫ్ట్‌ను క్లెయిమ్ చేయడానికి లేదా ఫీచర్ ధరలను అభ్యర్థించడానికి సైన్ ఇన్ / ఇమెయిల్ ధృవీకరించండి.",
      guestDraftHint:
        "మీ డ్రాఫ్ట్ ఈ బ్రౌజర్‌లో సేవ్ చేయబడింది. సమర్పించడానికి ముందు ఇమెయిల్ ధృవీకరించండి.",
    },
  },
};
