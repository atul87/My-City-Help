// ====================================
//  KANPUR CIVIC PORTAL - CONFIGURATION
//  All app constants and settings
// ====================================

const CONFIG = {
    APP_NAME: 'MyCity Help',
    VERSION: '2.0.0',
    REPORT_PREFIX: 'KNP',  // Report ID prefix

    // API Configuration
    API_BASE_URL: '/api',
    WS_URL: '',

    // Gemini AI Configuration
    GEMINI_API_KEY: '',
    GEMINI_MODEL: '',

    // Feature Flags
    FEATURES: {
        AI_CATEGORIZATION: true,
        AI_PRIORITY_DETECTION: true,
        AI_SENTIMENT_ANALYSIS: true,
        AI_PREDICTIVE_ANALYTICS: true,
        VOICE_RECOGNITION: true,
        TEXT_TO_SPEECH: true,
        MULTI_LANGUAGE: true,
        BLOCKCHAIN_INTEGRATION: false,  // Requires backend
        IOT_SENSOR_INTEGRATION: false,  // Requires backend
        PWA_SUPPORT: true,
        OFFLINE_MODE: true,
        BIOMETRIC_AUTH: false,  // Browser support limited
        THREE_D_VISUALIZATION: false,  // Performance intensive
        SOCIAL_FEATURES: true,
        GAMIFICATION: true,
        PEER_VALIDATION: true,
        PUSH_NOTIFICATIONS: true,
        TELEGRAM_BOT: false,  // Requires backend
        WHATSAPP_BOT: false   // Requires backend
    },

    // Language Support (6 practical languages; others expandable later)
    SUPPORTED_LANGUAGES: [
        { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸', rtl: false },
        { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳', rtl: false },
        { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', rtl: false },
        { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', rtl: false },
        { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', rtl: false },
        { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', rtl: false }
    ],
    DEFAULT_LANGUAGE: 'en',

    // Map Configuration
    MAP_CENTER: [26.4499, 80.3319], // Kanpur, Uttar Pradesh
    MAP_ZOOM: 12,
    MAP_MAX_ZOOM: 18,
    MAP_MIN_ZOOM: 8,

    // File Upload
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_FILE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    MAX_FILES_PER_REPORT: 5,

    // IoT Sensor Integration
    IOT: {
        MQTT_BROKER: 'mqtt://iot.kanpur.gov.in:1883',
        DEVICE_TYPES: ['air_quality', 'water_level', 'traffic', 'temperature'],
        AUTO_REPORT_THRESHOLD: {
            air_quality: 150,  // AQI
            water_level: 5,    // meters
            traffic: 80,       // congestion %
            temperature: 42    // celsius
        }
    },

    // Blockchain Configuration
    BLOCKCHAIN: {
        NETWORK: 'polygon',
        CONTRACT_ADDRESS: '0x0000000000000000000000000000000000000000',
        VERIFICATION_ENABLED: false,
        RECORD_TYPES: ['report_creation', 'status_change', 'resolution']
    },

    // Security
    SECURITY: {
        JWT_EXPIRY: 86400,  // 24 hours
        SESSION_TIMEOUT: 1800,  // 30 minutes
        PASSWORD_MIN_LENGTH: 8,
        PASSWORD_REQUIRE_SPECIAL: true,
        ENABLE_2FA: false,
        ENCRYPTION_ENABLED: true
    },

    // Performance
    PERFORMANCE: {
        ENABLE_CACHING: true,
        CACHE_DURATION: 300,  // 5 minutes
        LAZY_LOAD_IMAGES: true,
        COMPRESS_IMAGES: true,
        USE_CDN: false,
        API_RATE_LIMIT: 100  // requests per minute
    },

    // Notifications
    NOTIFICATIONS: {
        PUSH_ENABLED: true,
        EMAIL_ENABLED: false,
        SMS_ENABLED: false,
        WHATSAPP_ENABLED: false,
        TRIGGERS: {
            REPORT_SUBMITTED: true,
            STATUS_CHANGED: true,
            RESOLUTION_COMPLETED: true,
            REWARD_EARNED: true,
            BADGE_UNLOCKED: true
        }
    },

    // Gamification
    POINTS: {
        REPORT_SUBMISSION: 10,
        REPORT_RESOLVED: 25,
        VOICE_REPORT: 10,
        PHOTO_EVIDENCE: 5,
        COMMUNITY_VERIFICATION: 15,
        AI_ENHANCEMENT_USED: 5,
        FIRST_REPORT_BONUS: 50
    },

    LEVELS: [
        { name: { en: 'New Citizen', hi: 'नया नागरिक' }, min: 0, max: 99 },
        { name: { en: 'Active Citizen', hi: 'सक्रिय नागरिक' }, min: 100, max: 299 },
        { name: { en: 'Community Helper', hi: 'सामुदायिक सहायक' }, min: 300, max: 599 },
        { name: { en: 'Civic Leader', hi: 'नागरिक नेता' }, min: 600, max: 999 },
        { name: { en: 'Super Citizen', hi: 'सुपर नागरिक' }, min: 1000, max: 9999 }
    ],

    // Debug
    DEBUG: true,
    LOG_LEVEL: 'info'  // 'debug', 'info', 'warn', 'error'
};

// Category Data
const CATEGORIES = [
    {
        id: 1,
        name: { en: 'Pothole', hi: 'गड्ढा' },
        icon: '🕳️',
        color: '#FF5722',
        department: { en: 'Public Works', hi: 'लोक निर्माण' }
    },
    {
        id: 2,
        name: { en: 'Street Light', hi: 'स्ट्रीट लाइट' },
        icon: '💡',
        color: '#FFC107',
        department: { en: 'Electrical', hi: 'विद्युत' }
    },
    {
        id: 3,
        name: { en: 'Garbage', hi: 'कचरा' },
        icon: '🗑️',
        color: '#4CAF50',
        department: { en: 'Sanitation', hi: 'स्वच्छता' }
    },
    {
        id: 4,
        name: { en: 'Water Leakage', hi: 'पानी का रिसाव' },
        icon: '💧',
        color: '#2196F3',
        department: { en: 'Water Board', hi: 'जल बोर्ड' }
    },
    {
        id: 5,
        name: { en: 'Illegal Dumping', hi: 'अवैध कचरा' },
        icon: '🚮',
        color: '#795548',
        department: { en: 'Environment', hi: 'पर्यावरण' }
    },
    {
        id: 6,
        name: { en: 'Tree/Green', hi: 'पेड़/हरियाली' },
        icon: '🌳',
        color: '#8BC34A',
        department: { en: 'Horticulture', hi: 'बागवानी' }
    }
];

// Sample Rewards (order synced with database seed)
const REWARDS = [
    {
        id: 1,
        title: { en: 'Digital Certificate', hi: 'डिजिटल प्रमाणपत्र' },
        description: { en: 'Official certificate of appreciation', hi: 'आधिकारिक प्रशंसा पत्र' },
        points: 100,
        icon: '📜',
        type: 'certificate'
    },
    {
        id: 2,
        title: { en: 'Tree Plantation', hi: 'वृक्षारोपण' },
        description: { en: 'A tree planted in your name', hi: 'आपके नाम पर एक पेड़' },
        points: 200,
        icon: '🌳',
        type: 'environmental'
    },
    {
        id: 3,
        title: { en: 'Civic Hero T-Shirt', hi: 'सिविक हीरो टी-शर्ट' },
        description: { en: 'Civic program merchandise', hi: 'नागरिक कार्यक्रम merchandise' },
        points: 300,
        icon: '👕',
        type: 'merchandise'
    },
    {
        id: 4,
        title: { en: 'Property Tax Discount', hi: 'संपत्ति कर छूट' },
        description: { en: 'Discount voucher subject to approval', hi: 'अनुमोदन के अधीन छूट वाउचर' },
        points: 500,
        icon: '💰',
        type: 'voucher'
    }
];

// Sample Badges
const BADGES = [
    {
        id: 1,
        name: { en: 'First Reporter', hi: 'पहला रिपोर्टर' },
        description: { en: 'Submitted first report', hi: 'पहली रिपोर्ट जमा की' },
        icon: '🌟',
        points: 10
    },
    {
        id: 2,
        name: { en: 'Active Reporter', hi: 'सक्रिय रिपोर्टर' },
        description: { en: 'Submitted 5 reports', hi: '5 रिपोर्ट जमा की' },
        icon: '⭐',
        points: 50
    },
    {
        id: 3,
        name: { en: 'Voice Pioneer', hi: 'वॉइस अग्रदूत' },
        description: { en: 'Used voice input', hi: 'वॉइस इनपुट का उपयोग किया' },
        icon: '🎤',
        points: 50
    },
    {
        id: 4,
        name: { en: 'AI Collaborator', hi: 'एआई सहयोगी' },
        description: { en: 'Used AI assistance', hi: 'एआई सहायता का उपयोग किया' },
        icon: '🤖',
        points: 100
    },
    {
        id: 5,
        name: { en: 'Problem Solver', hi: 'समस्या समाधानकर्ता' },
        description: { en: '10 reports resolved', hi: '10 रिपोर्ट हल की' },
        icon: '✅',
        points: 200
    },
    {
        id: 6,
        name: { en: 'Community Champion', hi: 'समुदाय चैंपियन' },
        description: { en: '50 reports resolved', hi: '50 रिपोर्ट हल की' },
        icon: '🏆',
        points: 500
    }
];

// Translations
const TRANSLATIONS = {
    en: {
        language: 'English',
        subtitle: 'Your Community, Your Voice',
        portal_title: 'Civic Issues Portal',
        home: 'Home',
        report_issue: 'Report Issue',
        track: 'Track',
        map: 'Map',
        dashboard: 'Dashboard',
        rewards: 'Rewards',
        admin: 'Admin',
        login: 'Login',
        logout: 'Logout',
        submit: 'Submit',
        next: 'Next',
        previous: 'Previous',
        cancel: 'Cancel',
        save: 'Save',
        success: 'Success!',
        error: 'Error',
        loading: 'Loading...',
        welcome: 'Welcome to Kanpur Civic Portal',
        recent_reports: 'Recent Reports',
        report_title: 'Report a Civic Issue',
        report_subtitle: 'Use our AI-powered form with voice input support',
        step_category: 'Category',
        step_details: 'Details',
        step_location: 'Location',
        step_evidence: 'Evidence',
        select_category: 'Select Issue Category',
        track_title: 'Track Your Report',
        track_placeholder: 'Enter Tracking ID (e.g., KNP-2026-001)',
        track_btn: 'Track Report',
        admin_title: 'Admin Dashboard',
        admin_subtitle: 'Manage civic reports and analytics',
        total_reports: 'Total Reports',
        pending: 'Pending',
        in_progress: 'In Progress',
        resolved: 'Resolved',
        export_data: 'Export Data',
        category_detected: 'Category auto-detected',
        priority_suggested: 'AI suggested priority',
        duplicate_found: 'Possible duplicate nearby',
        report_submitted: 'Report submitted successfully!',
        login_success: 'Login successful!',
        logout_success: 'Logged out successfully'
    },
    hi: {
        language: 'हिंदी',
        home: 'होम',
        report_issue: 'समस्या रिपोर्ट करें',
        track: 'ट्रैक करें',
        map: 'मैप',
        dashboard: 'डैशबोर्ड',
        rewards: 'पुरस्कार ',
        admin: 'एडमिन',
        login: 'लॉगिन',
        logout: 'लॉगआउट',
        submit: 'जमा करें',
        next: 'अगला',
        previous: 'पिछला',
        cancel: 'रद्द करें',
        save: 'सेव करें',
        success: 'सफल!',
        error: 'त्रुटि',
        loading: 'लोड हो रहा है...',
        welcome: 'कानपुर नागरिक पोर्टल में आपका स्वागत है',
        subtitle: 'आपका समुदाय, आपकी आवाज़',
        portal_title: 'नागरिक समस्याएं पोर्टल',
        recent_reports: 'हाल की रिपोर्ट',
        report_title: 'नागरिक समस्या रिपोर्ट करें',
        report_subtitle: 'वॉइस इनपुट के साथ AI फॉर्म का उपयोग करें',
        step_category: 'श्रेणी', step_details: 'विवरण', step_location: 'स्थान', step_evidence: 'साक्ष्य',
        select_category: 'समस्या श्रेणी चुनें',
        track_title: 'अपनी रिपोर्ट ट्रैक करें',
        track_placeholder: 'ट्रैकिंग ID दर्ज करें',
        track_btn: 'रिपोर्ट ट्रैक करें',
        admin_title: 'एडमिन डैशबोर्ड',
        admin_subtitle: 'रिपोर्ट और एनालिटिक्स प्रबंधित करें',
        total_reports: 'कुल रिपोर्ट', pending: 'लंबित', in_progress: 'प्रगति में', resolved: 'हल',
        export_data: 'डेटा निर्यात',
        category_detected: 'श्रेणी स्वतः पहचानी गई',
        priority_suggested: 'AI ने प्राथमिकता सुझाई',
        duplicate_found: 'पास में संभावित डुप्लिकेट',
        report_submitted: 'रिपोर्ट सफलतापूर्वक जमा की गई!',
        login_success: 'लॉगिन सफल!',
        logout_success: 'लॉगआउट सफल'
    },
    bn: {
        language: 'বাংলা',
        home: 'হোম', report_issue: 'সমস্যা রিপোর্ট', track: 'ট্র্যাক', map: 'মানচিত্র',
        dashboard: 'ড্যাশবোর্ড', rewards: 'পুরস্কার', admin: 'অ্যাডমিন', login: 'লগইন', logout: 'লগআউট',
        submit: 'জমা দিন', next: 'পরবর্তী', previous: 'পূর্ববর্তী', cancel: 'বাতিল', save: 'সংরক্ষণ',
        welcome: 'কানপুর সিভিক পোর্টালে স্বাগতম'
    },
    mr: {
        language: 'मराठी',
        home: 'मुख्यपृष्ठ', report_issue: 'समस्या नोंदवा', track: 'ट्रॅक', map: 'नकाशा',
        dashboard: 'डॅशबोर्ड', rewards: 'बक्षीस', admin: 'प्रशासक', login: 'लॉगिन', logout: 'लॉगआउट',
        submit: 'सबमिट', next: 'पुढे', previous: 'मागे', cancel: 'रद्द', save: 'जतन',
        welcome: 'कानपूर नागरिक पोर्टलमध्ये स्वागत आहे'
    },
    ta: {
        language: 'தமிழ்',
        home: 'முகப்பு', report_issue: 'பிரச்சனை புகார்', track: 'கண்காணி', map: 'வரைபடம்',
        dashboard: 'டாஷ்போர்டு', rewards: 'வெகுமதி', admin: 'நிர்வாகி', login: 'உள்நுழை', logout: 'வெளியேறு',
        submit: 'சமர்ப்பி', next: 'அடுத்து', previous: 'முந்தைய', cancel: 'ரத்து', save: 'சேமி',
        welcome: 'கான்பூர் சிவிக் போர்ட்டலுக்கு வரவேற்கிறோம்'
    },
    te: {
        language: 'తెలుగు',
        home: 'హోమ్', report_issue: 'సమస్య నివేదిక', track: 'ట్రాక్', map: 'మ్యాప్',
        dashboard: 'డాష్‌బోర్డ్', rewards: 'బహుమతులు', admin: 'అడ్మిన్', login: 'లాగిన్', logout: 'లాగ్అవుట్',
        submit: 'సమర్పించు', next: 'తదుపరి', previous: 'మునుపటి', cancel: 'రద్దు', save: 'సేవ్',
        welcome: 'కాన్పూర్ సివిక్ పోర్టల్‌కు స్వాగతం'
    }
};

function translateText(lang, key) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return dict[key] || TRANSLATIONS.en[key] || key;
}

CONFIG.CATEGORIES = CATEGORIES;
