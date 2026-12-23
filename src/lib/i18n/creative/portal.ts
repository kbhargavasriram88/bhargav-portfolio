import type { CreativeLang } from "./index";

export interface CreativePortalDictionary {
  portalName: string;
  portalSubtitle: string;
  nav: {
    dashboard: string;
    projects: string;
    files: string;
    uploads: string;
    downloads: string;
    messages: string;
    notifications: string;
    review: string;
    revisions: string;
    profile: string;
    settings: string;
    logout: string;
    backToPortfolio: string;
    allPortfolios: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    identifierLabel: string;
    identifierPlaceholder: string;
    passwordLabel: string;
    showPassword: string;
    hidePassword: string;
    loginButton: string;
    loggingIn: string;
    forgotPasswordLink: string;
    invalidCredentials: string;
    setupTitle: string;
    setupSubtitle: string;
    fullNameLabel: string;
    newPasswordLabel: string;
    confirmPasswordLabel: string;
    phoneLabel: string;
    businessLabel: string;
    channelLabel: string;
    activateButton: string;
    activating: string;
    setupSuccessTitle: string;
    yourClientId: string;
    proceedToLogin: string;
    invalidInvite: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendResetButton: string;
    resetTitle: string;
    resetSubtitle: string;
    resetButton: string;
    resetSuccess: string;
  };
  dashboard: {
    welcome: string;
    clientIdLabel: string;
    statusLabel: string;
    activeProjects: string;
    completedProjects: string;
    pendingActions: string;
    unreadMessages: string;
    currentProjects: string;
    recentNotifications: string;
    quickActions: string;
    noProjectsTitle: string;
    noProjectsDesc: string;
    viewProject: string;
  };
  projects: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allStatuses: string;
    progress: string;
    deadline: string;
    milestones: string;
    updates: string;
    files: string;
    messages: string;
    requirements: string;
    reviewComingSoon: string;
    sendMessagePlaceholder: string;
    sendMessage: string;
  };
  files: {
    title: string;
    uploadsTitle: string;
    downloadsTitle: string;
    storageUnavailableTitle: string;
    selectProject: string;
    category: string;
    description: string;
    chooseFile: string;
    uploadButton: string;
    uploading: string;
    noFiles: string;
    noDownloads: string;
  };
  notifications: {
    title: string;
    markAllRead: string;
    markRead: string;
    empty: string;
  };
  profile: {
    title: string;
    settingsTitle: string;
    saveProfile: string;
    saving: string;
    saved: string;
    changePasswordTitle: string;
    currentPassword: string;
    newPassword: string;
    updatePassword: string;
    emailNotifications: string;
    projectNotifications: string;
  };
  review: {
    studioTitle: string;
    selectVersion: string;
    noDraftsTitle: string;
    noDraftsDesc: string;
    addCommentAt: string;
    generalComment: string;
    commentPlaceholder: string;
    submitComment: string;
    replyPlaceholder: string;
    replyButton: string;
    reopenButton: string;
    requestRevisionButton: string;
    revisionSummaryPlaceholder: string;
    submitRevisionButton: string;
    approveDraftButton: string;
    finalApprovalButton: string;
    confirmApprovalTitle: string;
    unresolvedWarning: string;
    confirmButton: string;
    cancelButton: string;
    versionHistory: string;
    compareVersions: string;
    compareNote: string;
    revisionsTitle: string;
    noRevisions: string;
    downloadButton: string;
    releasedDeliverablesTitle: string;
    noReleasedDeliverables: string;
  };
}

export const CREATIVE_PORTAL_I18N: Record<CreativeLang, CreativePortalDictionary> = {
  en: {
    portalName: "Creative Client Portal",
    portalSubtitle: "Bhargava Sri Ram — Video Editor",
    nav: {
      dashboard: "Dashboard",
      projects: "My Projects",
      files: "All Files",
      uploads: "Upload Assets",
      downloads: "Downloads",
      messages: "Messages",
      notifications: "Notifications",
      review: "Review Studio",
      revisions: "Revisions",
      profile: "Profile",
      settings: "Settings",
      logout: "Sign Out",
      backToPortfolio: "Creative Portfolio",
      allPortfolios: "All Portfolios",
    },
    auth: {
      loginTitle: "Creative Client Login",
      loginSubtitle: "Sign in with your Creative Client ID (VE-XXXXXXXX) or verified email.",
      identifierLabel: "Creative Client ID or Email",
      identifierPlaceholder: "VE-XXXXXXXX or you@example.com",
      passwordLabel: "Password",
      showPassword: "Show password",
      hidePassword: "Hide password",
      loginButton: "Sign In",
      loggingIn: "Signing in...",
      forgotPasswordLink: "Forgot password?",
      invalidCredentials: "Invalid credentials or inactive creative membership.",
      setupTitle: "Activate Creative Client Account",
      setupSubtitle: "Verify your details and set up your portal access.",
      fullNameLabel: "Full Name *",
      newPasswordLabel: "Create Password (min 8 chars) *",
      confirmPasswordLabel: "Confirm Password *",
      phoneLabel: "Phone Number (Optional)",
      businessLabel: "Business / Organization (Optional)",
      channelLabel: "YouTube Channel / Creator Name (Optional)",
      activateButton: "Activate Account",
      activating: "Activating...",
      setupSuccessTitle: "Creative Account Activated",
      yourClientId: "Your Creative Client ID",
      proceedToLogin: "Proceed to Client Login",
      invalidInvite: "This invitation link is invalid, expired, consumed, or revoked.",
      forgotTitle: "Password Recovery",
      forgotSubtitle: "Enter your verified email address to request a password reset link.",
      sendResetButton: "Request Password Reset",
      resetTitle: "Set New Password",
      resetSubtitle: "Choose a strong new password for your Creative Client Portal.",
      resetButton: "Update Password",
      resetSuccess: "Your password has been updated. You can now sign in.",
    },
    dashboard: {
      welcome: "Welcome back",
      clientIdLabel: "Client ID",
      statusLabel: "Status",
      activeProjects: "Active Projects",
      completedProjects: "Completed Projects",
      pendingActions: "Pending Actions",
      unreadMessages: "Unread Messages",
      currentProjects: "Assigned Projects",
      recentNotifications: "Recent Notifications",
      quickActions: "Quick Actions",
      noProjectsTitle: "No Assigned Projects Yet",
      noProjectsDesc:
        "Once your approved editing request is converted into an active project by Bhargava Sri Ram, it will appear here.",
      viewProject: "Open Project",
    },
    projects: {
      title: "My Creative Projects",
      subtitle: "Track milestones, deliverables, uploaded assets, and project messages.",
      searchPlaceholder: "Search by title or reference...",
      allStatuses: "All Statuses",
      progress: "Progress",
      deadline: "Expected Deadline",
      milestones: "Milestones",
      updates: "Recent Updates",
      files: "Project Files",
      messages: "Project Messages",
      requirements: "Client-Visible Requirements",
      reviewComingSoon:
        "Timestamp-based draft video review and revision approvals will become available in Phase 7.",
      sendMessagePlaceholder: "Write a message about this project...",
      sendMessage: "Send Message",
    },
    files: {
      title: "Project Files",
      uploadsTitle: "Upload Raw Footage & Assets",
      downloadsTitle: "Available Deliverables & Files",
      storageUnavailableTitle: "Private Media Storage Not Configured",
      selectProject: "Select Authorized Project",
      category: "Asset Category",
      description: "Optional Description",
      chooseFile: "Select File",
      uploadButton: "Upload Securely",
      uploading: "Uploading...",
      noFiles: "No files uploaded for your authorized projects yet.",
      noDownloads: "No downloadable deliverables have been shared yet.",
    },
    notifications: {
      title: "Notifications",
      markAllRead: "Mark All Read",
      markRead: "Mark Read",
      empty: "No notifications yet.",
    },
    profile: {
      title: "Client Profile",
      settingsTitle: "Account Settings",
      saveProfile: "Save Changes",
      saving: "Saving...",
      saved: "Profile preferences saved.",
      changePasswordTitle: "Change Password",
      currentPassword: "Current Password",
      newPassword: "New Password",
      updatePassword: "Update Password",
      emailNotifications: "Email notifications",
      projectNotifications: "In-portal project updates",
    },
    review: {
      studioTitle: "Video Review Studio",
      selectVersion: "Draft Version",
      noDraftsTitle: "No Drafts Ready for Review",
      noDraftsDesc: "Once Bhargava Sri Ram publishes a draft version for review, it will appear here.",
      addCommentAt: "Add comment at",
      generalComment: "General comment (no timestamp)",
      commentPlaceholder: "Enter your timestamp feedback...",
      submitComment: "Post Comment",
      replyPlaceholder: "Write a reply...",
      replyButton: "Reply",
      reopenButton: "Reopen",
      requestRevisionButton: "Request Revision",
      revisionSummaryPlaceholder: "Summarize the requested changes for this version...",
      submitRevisionButton: "Submit Revision Request",
      approveDraftButton: "Approve Draft",
      finalApprovalButton: "Final Project Approval",
      confirmApprovalTitle: "Confirm Approval",
      unresolvedWarning: "There are still unresolved comments on this draft version.",
      confirmButton: "Confirm Approval",
      cancelButton: "Cancel",
      versionHistory: "Version History",
      compareVersions: "Compare Versions",
      compareNote: "Timelines and durations may differ between versions; comments remain tied to their original version.",
      revisionsTitle: "Revision Requests",
      noRevisions: "No revision requests submitted yet.",
      downloadButton: "Download Deliverable",
      releasedDeliverablesTitle: "Approved Final Deliverables",
      noReleasedDeliverables: "No final deliverables have been released yet.",
    },
  },
  te: {
    portalName: "క్రియేటివ్ క్లయింట్ పోర్టల్",
    portalSubtitle: "భార్గవ్ శ్రీ రామ్ — వీడియో ఎడిటర్",
    nav: {
      dashboard: "డ్యాష్‌బోర్డ్",
      projects: "నా ప్రాజెక్టులు",
      files: "అన్ని ఫైళ్లు",
      uploads: "అసెట్స్ అప్‌లోడ్",
      downloads: "డౌన్‌లోడ్లు",
      messages: "సందేశాలు",
      notifications: "నోటిఫికేషన్లు",
      review: "రివ్యూ స్టూడియో",
      revisions: "రివిజన్లు",
      profile: "ప్రొఫైల్",
      settings: "సెట్టింగ్స్",
      logout: "సైన్ అవుట్",
      backToPortfolio: "క్రియేటివ్ పోర్ట్‌ఫోలియో",
      allPortfolios: "అన్ని పోర్ట్‌ఫోలియోలు",
    },
    auth: {
      loginTitle: "క్రియేటివ్ క్లయింట్ లాగిన్",
      loginSubtitle: "మీ Creative Client ID (VE-XXXXXXXX) లేదా ధృవీకరించబడిన ఇమెయిల్‌తో సైన్ ఇన్ చేయండి.",
      identifierLabel: "Creative Client ID లేదా ఇమెయిల్",
      identifierPlaceholder: "VE-XXXXXXXX లేదా you@example.com",
      passwordLabel: "పాస్‌వర్డ్",
      showPassword: "పాస్‌వర్డ్ చూపించు",
      hidePassword: "పాస్‌వర్డ్ దాచు",
      loginButton: "సైన్ ఇన్",
      loggingIn: "సైన్ ఇన్ అవుతోంది...",
      forgotPasswordLink: "పాస్‌వర్డ్ మర్చిపోయారా?",
      invalidCredentials: "తప్పు వివరాలు లేదా క్రియేటివ్ సభ్యత్వం యాక్టివ్‌గా లేదు.",
      setupTitle: "క్రియేటివ్ క్లయింట్ ఖాతాను యాక్టివేట్ చేయండి",
      setupSubtitle: "మీ వివరాలను నిర్ధారించి పోర్టల్ యాక్సెస్‌ను సెట్ చేయండి.",
      fullNameLabel: "పూర్తి పేరు *",
      newPasswordLabel: "పాస్‌వర్డ్ సృష్టించండి (కనీసం 8 అక్షరాలు) *",
      confirmPasswordLabel: "పాస్‌వర్డ్ నిర్ధారించండి *",
      phoneLabel: "ఫోన్ నంబర్ (ఐచ్ఛికం)",
      businessLabel: "వ్యాపారం / సంస్థ (ఐచ్ఛికం)",
      channelLabel: "YouTube ఛానల్ / క్రియేటర్ పేరు (ఐచ్ఛికం)",
      activateButton: "ఖాతాను యాక్టివేట్ చేయండి",
      activating: "యాక్టివేట్ అవుతోంది...",
      setupSuccessTitle: "క్రియేటివ్ ఖాతా యాక్టివేట్ అయింది",
      yourClientId: "మీ Creative Client ID",
      proceedToLogin: "క్లయింట్ లాగిన్‌కు వెళ్ళండి",
      invalidInvite: "ఈ ఆహ్వాన లింక్ చెల్లదు, గడువు ముగిసింది లేదా ఇప్పటికే ఉపయోగించబడింది.",
      forgotTitle: "పాస్‌వర్డ్ రికవరీ",
      forgotSubtitle: "పాస్‌వర్డ్ రీసెట్ లింక్ కోసం మీ ధృవీకరించబడిన ఇమెయిల్‌ను నమోదు చేయండి.",
      sendResetButton: "పాస్‌వర్డ్ రీసెట్ అభ్యర్థించండి",
      resetTitle: "కొత్త పాస్‌వర్డ్ సెట్ చేయండి",
      resetSubtitle: "మీ Creative Client Portal కోసం బలమైన కొత్త పాస్‌వర్డ్‌ను ఎంచుకోండి.",
      resetButton: "పాస్‌వర్డ్ మార్చండి",
      resetSuccess: "మీ పాస్‌వర్డ్ అప్‌డేట్ చేయబడింది. ఇప్పుడు సైన్ ఇన్ చేయవచ్చు.",
    },
    dashboard: {
      welcome: "తిరిగి స్వాగతం",
      clientIdLabel: "క్లయింట్ ID",
      statusLabel: "స్థితి",
      activeProjects: "యాక్టివ్ ప్రాజెక్టులు",
      completedProjects: "పూర్తయిన ప్రాజెక్టులు",
      pendingActions: "పెండింగ్ చర్యలు",
      unreadMessages: "చదవని సందేశాలు",
      currentProjects: "కేటాయించిన ప్రాజెక్టులు",
      recentNotifications: "తాజా నోటిఫికేషన్లు",
      quickActions: "త్వరిత చర్యలు",
      noProjectsTitle: "ఇంకా ప్రాజెక్టులు కేటాయించబడలేదు",
      noProjectsDesc:
        "మీ ఆమోదించబడిన ఎడిటింగ్ అభ్యర్థన ప్రాజెక్ట్‌గా మారిన తర్వాత ఇక్కడ కనిపిస్తుంది.",
      viewProject: "ప్రాజెక్ట్ తెరవండి",
    },
    projects: {
      title: "నా క్రియేటివ్ ప్రాజెక్టులు",
      subtitle: "మైల్‌స్టోన్లు, డెలివరబుల్స్, ఫైళ్లు మరియు సందేశాలను ట్రాక్ చేయండి.",
      searchPlaceholder: "శీర్షిక లేదా రిఫరెన్స్ ద్వారా వెతకండి...",
      allStatuses: "అన్ని స్థితులు",
      progress: "పురోగతి",
      deadline: "ఆశించిన గడువు",
      milestones: "మైల్‌స్టోన్లు",
      updates: "తాజా అప్‌డేట్లు",
      files: "ప్రాజెక్ట్ ఫైళ్లు",
      messages: "ప్రాజెక్ట్ సందేశాలు",
      requirements: "ప్రాజెక్ట్ అవసరాలు",
      reviewComingSoon: "టైమ్‌స్టాంప్ ఆధారిత వీడియో సమీక్ష మరియు రివిజన్లు Phase 7 లో అందుబాటులోకి వస్తాయి.",
      sendMessagePlaceholder: "ఈ ప్రాజెక్ట్ గురించి సందేశం రాయండి...",
      sendMessage: "సందేశం పంపండి",
    },
    files: {
      title: "ప్రాజెక్ట్ ఫైళ్లు",
      uploadsTitle: "రా ఫుటేజ్ & అసెట్స్ అప్‌లోడ్ చేయండి",
      downloadsTitle: "అందుబాటులో ఉన్న డెలివరబుల్స్ & ఫైళ్లు",
      storageUnavailableTitle: "ప్రైవేట్ మీడియా స్టోరేజ్ కాన్ఫిగర్ చేయబడలేదు",
      selectProject: "అధికారిక ప్రాజెక్ట్‌ను ఎంచుకోండి",
      category: "అసెట్ విభాగం",
      description: "వివరణ (ఐచ్ఛికం)",
      chooseFile: "ఫైల్ ఎంచుకోండి",
      uploadButton: "సురక్షితంగా అప్‌లోడ్ చేయండి",
      uploading: "అప్‌లోడ్ అవుతోంది...",
      noFiles: "మీ ప్రాజెక్టులకు ఇంకా ఫైళ్లు అప్‌లోడ్ చేయబడలేదు.",
      noDownloads: "ఇంకా డౌన్‌లోడ్ చేయగల డెలివరబుల్స్ లేవు.",
    },
    notifications: {
      title: "నోటిఫికేషన్లు",
      markAllRead: "అన్నీ చదివినట్లు గుర్తించు",
      markRead: "చదివినట్లు గుర్తించు",
      empty: "ఇంకా నోటిఫికేషన్లు లేవు.",
    },
    profile: {
      title: "క్లయింట్ ప్రొఫైల్",
      settingsTitle: "ఖాతా సెట్టింగ్స్",
      saveProfile: "మార్పులను సేవ్ చేయండి",
      saving: "సేవ్ అవుతోంది...",
      saved: "ప్రొఫైల్ సెట్టింగ్స్ సేవ్ చేయబడ్డాయి.",
      changePasswordTitle: "పాస్‌వర్డ్ మార్చండి",
      currentPassword: "ప్రస్తుత పాస్‌వర్డ్",
      newPassword: "కొత్త పాస్‌వర్డ్",
      updatePassword: "పాస్‌వర్డ్ అప్‌డేట్ చేయండి",
      emailNotifications: "ఇమెయిల్ నోటిఫికేషన్లు",
      projectNotifications: "పోర్టల్ ప్రాజెక్ట్ అప్‌డేట్లు",
    },
    review: {
      studioTitle: "వీడియో రివ్యూ స్టూడియో",
      selectVersion: "డ్రాఫ్ట్ వెర్షన్",
      noDraftsTitle: "సమీక్షకు డ్రాఫ్ట్‌లు ఇంకా సిద్ధంగా లేవు",
      noDraftsDesc: "భార్గవ్ శ్రీ రామ్ సమీక్ష కోసం డ్రాఫ్ట్ వెర్షన్‌ను పబ్లిష్ చేసిన తర్వాత ఇక్కడ కనిపిస్తుంది.",
      addCommentAt: "వద్ద వ్యాఖ్య జోడించండి",
      generalComment: "సాధారణ వ్యాఖ్య (టైమ్‌స్టాంప్ లేదు)",
      commentPlaceholder: "మీ టైమ్‌స్టాంప్ ఫీడ్‌బ్యాక్ నమోదు చేయండి...",
      submitComment: "వ్యాఖ్య పంపండి",
      replyPlaceholder: "సమాధానం రాయండి...",
      replyButton: "సమాధానం",
      reopenButton: "మళ్ళీ తెరవండి",
      requestRevisionButton: "రివిజన్ అభ్యర్థించండి",
      revisionSummaryPlaceholder: "ఈ వెర్షన్‌లో కావాల్సిన మార్పులను సంక్షిప్తంగా వివరించండి...",
      submitRevisionButton: "రివిజన్ అభ్యర్థన పంపండి",
      approveDraftButton: "డ్రాఫ్ట్ ఆమోదించండి",
      finalApprovalButton: "తుది ప్రాజెక్ట్ ఆమోదం",
      confirmApprovalTitle: "ఆమోదాన్ని నిర్ధారించండి",
      unresolvedWarning: "ఈ డ్రాఫ్ట్ వెర్షన్‌లో ఇంకా పరిష్కరించబడని వ్యాఖ్యలు ఉన్నాయి.",
      confirmButton: "ఆమోదాన్ని నిర్ధారించండి",
      cancelButton: "రద్దు చేయండి",
      versionHistory: "వెర్షన్ చరిత్ర",
      compareVersions: "వెర్షన్లను పోల్చండి",
      compareNote: "వెర్షన్ల మధ్య నిడివి మారవచ్చు; వ్యాఖ్యలు వాటి అసలు వెర్షన్‌తోనే ఉంటాయి.",
      revisionsTitle: "రివిజన్ అభ్యర్థనలు",
      noRevisions: "ఇంకా రివిజన్ అభ్యర్థనలు లేవు.",
      downloadButton: "డెలివరబుల్ డౌన్‌లోడ్ చేయండి",
      releasedDeliverablesTitle: "ఆమోదించబడిన తుది డెలివరబుల్స్",
      noReleasedDeliverables: "ఇంకా తుది డెలివరబుల్స్ విడుదల చేయబడలేదు.",
    },
  },
};
