export type UiLocale = 'en' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'es' | 'fr';

export interface TranslationBundle {
  brand: string;
  subtitle: string;
  disclaimer: string;
  nav: {
    commandCenter: string;
    liveIncidents: string;
    incidentMap: string;
    aiIntelligence: string;
    resourcePlanner: string;
    simulationLab: string;
    trustReliability: string;
    reportsAnalytics: string;
    operatorActivity: string;
    controlsSettings: string;
  };
  metrics: {
    totalReports: string;
    criticalIncidents: string;
    highPriority: string;
    needsVerification: string;
    verifiedIncidents: string;
    resolvedIncidents: string;
  };
  actions: {
    submitReport: string;
    confirm: string;
    edit: string;
    reject: string;
    resolve: string;
    review: string;
    runEvaluation: string;
    resetSimulation: string;
  };
  status: {
    prototypeMode: string;
    simulationActive: string;
    aiReady: string;
    aiUnavailable: string;
    aiPaused: string;
    dbSupabase: string;
    dbPrototype: string;
  };
}

export const LANGUAGE_OPTIONS: Array<{ code: UiLocale; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'mr', label: 'मराठी' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

export const TRANSLATIONS: Record<UiLocale, TranslationBundle> = {
  en: {
    brand: 'CrisisSense',
    subtitle: 'AI Emergency Triage Command Center',
    disclaimer: 'Decision-support prototype only. Not an emergency dispatch service.',
    nav: {
      commandCenter: 'Command Center',
      liveIncidents: 'Live Incidents',
      incidentMap: 'Incident Map',
      aiIntelligence: 'AI Intelligence',
      resourcePlanner: 'Resource Planner',
      simulationLab: 'Simulation Lab',
      trustReliability: 'Trust & Reliability',
      reportsAnalytics: 'Reports & Analytics',
      operatorActivity: 'Operator Activity',
      controlsSettings: 'Controls & Settings',
    },
    metrics: {
      totalReports: 'Total Incoming Reports',
      criticalIncidents: 'Critical Incidents',
      highPriority: 'High-Priority Incidents',
      needsVerification: 'Needs Human Verification',
      verifiedIncidents: 'Verified Incidents',
      resolvedIncidents: 'Resolved Incidents',
    },
    actions: {
      submitReport: 'Submit Report',
      confirm: 'Confirm',
      edit: 'Edit & Verify',
      reject: 'Reject',
      resolve: 'Mark Resolved',
      review: 'Review Incident',
      runEvaluation: 'Run Labelled Evaluation',
      resetSimulation: 'Reset Simulation',
    },
    status: {
      prototypeMode: 'Prototype Mode',
      simulationActive: 'Simulation Active',
      aiReady: 'Gemini Ready',
      aiUnavailable: 'AI Unavailable',
      aiPaused: 'AI Paused',
      dbSupabase: 'Supabase Connected',
      dbPrototype: 'Local Prototype Store',
    },
  },
  hi: {
    brand: 'क्राइसिससेंस',
    subtitle: 'एआई आपातकालीन ट्राइएज कमांड सेंटर',
    disclaimer: 'केवल निर्णय-सहायता प्रोटोटाइप। यह वास्तविक आपातकालीन डिस्पैच सेवा नहीं है।',
    nav: {
      commandCenter: 'कमांड सेंटर',
      liveIncidents: 'लाइव घटनाएं',
      incidentMap: 'घटना मानचित्र',
      aiIntelligence: 'एआई इंटेलिजेंस',
      resourcePlanner: 'संसाधन योजनाकार',
      simulationLab: 'सिमुलेशन लैब',
      trustReliability: 'विश्वास और विश्वसनीयता',
      reportsAnalytics: 'रिपोर्ट और विश्लेषण',
      operatorActivity: 'ऑपरेटर गतिविधि',
      controlsSettings: 'नियंत्रण और सेटिंग्स',
    },
    metrics: {
      totalReports: 'कुल प्राप्त रिपोर्ट',
      criticalIncidents: 'गंभीर घटनाएं',
      highPriority: 'उच्च-प्राथमिकता घटनाएं',
      needsVerification: 'मानव सत्यापन आवश्यक',
      verifiedIncidents: 'सत्यापित घटनाएं',
      resolvedIncidents: 'सुलझाई गई घटनाएं',
    },
    actions: {
      submitReport: 'रिपोर्ट दर्ज करें',
      confirm: 'पुष्टि करें',
      edit: 'संपादित व सत्यापित करें',
      reject: 'अस्वीकार करें',
      resolve: 'सुलझा हुआ चिह्नित करें',
      review: 'समीक्षा करें',
      runEvaluation: 'मूल्यांकन चलाएं',
      resetSimulation: 'सिमुलेशन रीसेट करें',
    },
    status: {
      prototypeMode: 'प्रोटोटाइप मोड',
      simulationActive: 'सिमुलेशन सक्रिय',
      aiReady: 'जेमिनी तैयार',
      aiUnavailable: 'एआई अनुपलब्ध',
      aiPaused: 'एआई रुका हुआ',
      dbSupabase: 'सुपabase जुड़ा है',
      dbPrototype: 'स्थानीय प्रोटोटाइप स्टोर',
    },
  },
  bn: {
    brand: 'ক্রাইসিসসেন্স',
    subtitle: 'এআই জরুরি ট্রায়াজ কমান্ড সেন্টার',
    disclaimer: 'শুধুমাত্র সিদ্ধান্ত-সহায়তা প্রোটोटাইপ। এটি কোনো প্রকৃত জরুরি ডিসপ্যাচ পরিষেবা নয়।',
    nav: {
      commandCenter: 'কমান্ড সেন্টার',
      liveIncidents: 'লাইভ ঘটনা',
      incidentMap: 'ঘটনা মানচিত্র',
      aiIntelligence: 'এআই ইন্টেলিজেন্স',
      resourcePlanner: 'রিসোর্স প্ল্যানার',
      simulationLab: 'সিমুলেশন ল্যাব',
      trustReliability: 'বিশ্বাস ও নির্ভরযোগ্যতা',
      reportsAnalytics: 'রিপোর্ট ও বিশ্লেষণ',
      operatorActivity: 'অপারেটর কার্যকলাপ',
      controlsSettings: 'নিয়ন্ত্রণ ও সেটিংস',
    },
    metrics: {
      totalReports: 'মোট প্রাপ্ত রিপোর্ট',
      criticalIncidents: 'গুরুতর ঘটনা',
      highPriority: 'উচ্চ-অগ্রাধিকার ঘটনা',
      needsVerification: 'মানব যাচাই প্রয়োজন',
      verifiedIncidents: 'যাচাইকৃত ঘটনা',
      resolvedIncidents: 'সমাধানকৃত ঘটনা',
    },
    actions: {
      submitReport: 'রিপোর্ট জমা দিন',
      confirm: 'নিশ্চিত করুন',
      edit: 'সম্পাদনা ও যাচাই',
      reject: 'প্রত্যাখ্যান করুন',
      resolve: 'সমাধান চিহ্নিত করুন',
      review: 'পর্যালোচনা করুন',
      runEvaluation: 'মূল্যায়ন চালান',
      resetSimulation: 'সিমুলেশন রিসেট',
    },
    status: {
      prototypeMode: 'প্রোটোটাইপ মোড',
      simulationActive: 'সিমুলেশন সক্রিয়',
      aiReady: 'জেমিনি প্রস্তুত',
      aiUnavailable: 'এআই অনুপলব্ধ',
      aiPaused: 'এআই বিরতি',
      dbSupabase: 'সুপাবেস সংযুক্ত',
      dbPrototype: 'লোকাল প্রোটোটাইপ স্টোর',
    },
  },
  ta: {
    brand: 'கிரைசிஸ்சென்ஸ்',
    subtitle: 'AI அவசர முன்னுரிமை கட்டளை மையம்',
    disclaimer: 'முடிவெடுக்கும் உதவி முன்மாதிரி மட்டுமே. இது அவசர அனுப்புதல் சேவை அல்ல.',
    nav: {
      commandCenter: 'கட்டளை மையம்',
      liveIncidents: 'நேரடி நிகழ்வுகள்',
      incidentMap: 'நிகழ்வு வரைபடம்',
      aiIntelligence: 'AI நுண்ணறிவு',
      resourcePlanner: 'வள திட்டமிடல்',
      simulationLab: 'உருவகப்படுத்துதல் ஆய்வகம்',
      trustReliability: 'நம்பிக்கை மற்றும் நம்பகத்தன்மை',
      reportsAnalytics: 'அறிக்கைகள் மற்றும் பகுப்பாய்வு',
      operatorActivity: 'ஆபரேட்டர் செயல்பாடு',
      controlsSettings: 'கட்டுப்பாடுகள் மற்றும் அமைப்புகள்',
    },
    metrics: {
      totalReports: 'மொத்த அறிக்கைகள்',
      criticalIncidents: 'மிக அவசர நிகழ்வுகள்',
      highPriority: 'உயர் முன்னுரிமை',
      needsVerification: 'மனித சரிபார்ப்பு தேவை',
      verifiedIncidents: 'சரிபார்க்கப்பட்டவை',
      resolvedIncidents: 'தீர்க்கப்பட்டவை',
    },
    actions: {
      submitReport: 'அறிக்கை சமர்ப்பி',
      confirm: 'உறுதிப்படுத்து',
      edit: 'திருத்தி சரிபார்',
      reject: 'நிராகரி',
      resolve: 'தீர்க்கப்பட்டது எனக் குறி',
      review: 'நிகழ்வை மதிப்பாய்வு செய்',
      runEvaluation: 'மதிப்பீட்டை இயக்கு',
      resetSimulation: 'உருவகப்படுத்துதலை மீட்டமை',
    },
    status: {
      prototypeMode: 'முன்மாதிரி நிலை',
      simulationActive: 'உருவகப்படுத்துதல் செயலில்',
      aiReady: 'Gemini தயார்',
      aiUnavailable: 'AI கிடைக்கவில்லை',
      aiPaused: 'AI நிறுத்தப்பட்டது',
      dbSupabase: 'Supabase இணைக்கப்பட்டது',
      dbPrototype: 'உள்ளூர் முன்மாதிரி',
    },
  },
  te: {
    brand: 'క్రైసిస్‌సెన్స్',
    subtitle: 'AI అత్యవసర ట్రయాజ్ కమాండ్ సెంటర్',
    disclaimer: 'నిర్ణయ-సహాయ నమూనా మాత్రమే. ఇది నిజమైన అత్యవసర డిస్పాచ్ సేవ కాదు.',
    nav: {
      commandCenter: 'కమాండ్ సెంటర్',
      liveIncidents: 'లైవ్ సంఘటనలు',
      incidentMap: 'సంఘటన మ్యాప్',
      aiIntelligence: 'AI ఇంటెలిజెన్స్',
      resourcePlanner: 'వనరుల ప్రణాళిక',
      simulationLab: 'సిమ్యులేషన్ ల్యాబ్',
      trustReliability: 'నమ్మకం & విశ్వసనీయత',
      reportsAnalytics: 'నివేదికలు & విశ్లేషణ',
      operatorActivity: 'ఆపరేటర్ కార్యకలాపం',
      controlsSettings: 'నియంత్రణలు & సెట్టింగ్‌లు',
    },
    metrics: {
      totalReports: 'మొత్తం నివేదికలు',
      criticalIncidents: 'క్లిష్టమైన సంఘటనలు',
      highPriority: 'అధిక ప్రాధాన్యత',
      needsVerification: 'మానవ ధృవీకరణ అవసరం',
      verifiedIncidents: 'ధృవీకరించబడినవి',
      resolvedIncidents: 'పరిష్కరించబడినవి',
    },
    actions: {
      submitReport: 'నివేదిక సమర్పించు',
      confirm: 'నిర్ధారించు',
      edit: 'సవరించి ధృవీకరించు',
      reject: 'తిరస్కరించు',
      resolve: 'పరిష్కరించబడినట్లు గుర్తించు',
      review: 'సమీక్షించు',
      runEvaluation: 'మూల్యాంకనం అమలు చేయి',
      resetSimulation: 'సిమ్యులేషన్ రీసెట్',
    },
    status: {
      prototypeMode: 'ప్రోటోటైప్ మోడ్',
      simulationActive: 'సిమ్యులేషన్ యాక్టివ్',
      aiReady: 'Gemini సిద్ధంగా ఉంది',
      aiUnavailable: 'AI అందుబాటులో లేదు',
      aiPaused: 'AI ఆగిపోయింది',
      dbSupabase: 'Supabase కనెక్ట్ అయింది',
      dbPrototype: 'లోకల్ ప్రోటోటైప్ స్టోర్',
    },
  },
  mr: {
    brand: 'क्रायसिससेन्स',
    subtitle: 'एआय आपत्कालीन ट्रायएज कमांड सेंटर',
    disclaimer: 'केवळ निर्णय-सहाय्य प्रोटोटाइप. ही प्रत्यक्ष आपत्कालीन डिस्पॅच सेवा नाही.',
    nav: {
      commandCenter: 'कमांड सेंटर',
      liveIncidents: 'लाइव्ह घटना',
      incidentMap: 'घटना नकाशा',
      aiIntelligence: 'एआय इंटेलिजन्स',
      resourcePlanner: 'संसाधन नियोजक',
      simulationLab: 'सिम्युलेशन लॅब',
      trustReliability: 'विश्वास आणि विश्वासार्हता',
      reportsAnalytics: 'अहवाल आणि विश्लेषण',
      operatorActivity: 'ऑपरेटर क्रियाकलाप',
      controlsSettings: 'नियंत्रणे आणि सेटिंग्ज',
    },
    metrics: {
      totalReports: 'एकूण प्राप्त अहवाल',
      criticalIncidents: 'गंभीर घटना',
      highPriority: 'उच्च-प्राधान्य घटना',
      needsVerification: 'मानवी पडताळणी आवश्यक',
      verifiedIncidents: 'पडताळलेल्या घटना',
      resolvedIncidents: 'सोडवलेल्या घटना',
    },
    actions: {
      submitReport: 'अहवाल सादर करा',
      confirm: 'पुष्टी करा',
      edit: 'संपादित व पडताळणी करा',
      reject: 'नाकारा',
      resolve: 'सोडवलेले चिन्हांकित करा',
      review: 'पुनरावलोकन करा',
      runEvaluation: 'मूल्यमापन चालवा',
      resetSimulation: 'सिम्युलेशन रीसेट करा',
    },
    status: {
      prototypeMode: 'प्रोटोटाइप मोड',
      simulationActive: 'सिम्युलेशन सक्रिय',
      aiReady: 'जेमिनी तयार',
      aiUnavailable: 'एआय अनुपलब्ध',
      aiPaused: 'एआय थांबवले',
      dbSupabase: 'Supabase जोडलेले',
      dbPrototype: 'स्थानिक प्रोटोटाइप स्टोअर',
    },
  },
  es: {
    brand: 'CrisisSense',
    subtitle: 'Centro de Comando de Triaje de Emergencias con IA',
    disclaimer: 'Prototipo de apoyo a decisiones. No es un servicio real de despacho.',
    nav: {
      commandCenter: 'Centro de Comando',
      liveIncidents: 'Incidentes en Vivo',
      incidentMap: 'Mapa de Incidentes',
      aiIntelligence: 'Inteligencia IA',
      resourcePlanner: 'Planificador de Recursos',
      simulationLab: 'Laboratorio de Simulación',
      trustReliability: 'Confianza y Fiabilidad',
      reportsAnalytics: 'Informes y Analítica',
      operatorActivity: 'Actividad del Operador',
      controlsSettings: 'Controles y Ajustes',
    },
    metrics: {
      totalReports: 'Total de Informes',
      criticalIncidents: 'Incidentes Críticos',
      highPriority: 'Alta Prioridad',
      needsVerification: 'Requiere Verificación',
      verifiedIncidents: 'Incidentes Verificados',
      resolvedIncidents: 'Incidentes Resueltos',
    },
    actions: {
      submitReport: 'Enviar Informe',
      confirm: 'Confirmar',
      edit: 'Editar y Verificar',
      reject: 'Rechazar',
      resolve: 'Marcar Resuelto',
      review: 'Revisar Incidente',
      runEvaluation: 'Ejecutar Evaluación',
      resetSimulation: 'Reiniciar Simulación',
    },
    status: {
      prototypeMode: 'Modo Prototipo',
      simulationActive: 'Simulación Activa',
      aiReady: 'Gemini Listo',
      aiUnavailable: 'IA No Disponible',
      aiPaused: 'IA Pausada',
      dbSupabase: 'Supabase Conectado',
      dbPrototype: 'Almacén Local',
    },
  },
  fr: {
    brand: 'CrisisSense',
    subtitle: 'Centre de Commandement de Triage IA',
    disclaimer: "Prototype d'aide à la décision uniquement. Pas un service d'urgence réel.",
    nav: {
      commandCenter: 'Centre de Commandement',
      liveIncidents: 'Incidents en Direct',
      incidentMap: 'Carte des Incidents',
      aiIntelligence: 'Intelligence IA',
      resourcePlanner: 'Planificateur de Ressources',
      simulationLab: 'Laboratoire de Simulation',
      trustReliability: 'Confiance et Fiabilité',
      reportsAnalytics: 'Rapports et Analyses',
      operatorActivity: "Activité de l'Opérateur",
      controlsSettings: 'Contrôles et Paramètres',
    },
    metrics: {
      totalReports: 'Total des Signalements',
      criticalIncidents: 'Incidents Critiques',
      highPriority: 'Haute Priorité',
      needsVerification: 'Vérification Requise',
      verifiedIncidents: 'Incidents Vérifiés',
      resolvedIncidents: 'Incidents Résolus',
    },
    actions: {
      submitReport: 'Envoyer le Signalement',
      confirm: 'Confirmer',
      edit: 'Modifier et Vérifier',
      reject: 'Rejeter',
      resolve: 'Marquer Résolu',
      review: "Examiner l'Incident",
      runEvaluation: "Lancer l'Évaluation",
      resetSimulation: 'Réinitialiser la Simulation',
    },
    status: {
      prototypeMode: 'Mode Prototype',
      simulationActive: 'Simulation Active',
      aiReady: 'Gemini Prêt',
      aiUnavailable: 'IA Indisponible',
      aiPaused: 'IA en Pause',
      dbSupabase: 'Supabase Connecté',
      dbPrototype: 'Stockage Local',
    },
  },
};
