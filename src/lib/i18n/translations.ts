export type UiLocale = 'en' | 'hi' | 'bn';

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
    disclaimer: 'শুধুমাত্র সিদ্ধান্ত-সহায়তা প্রোটোটাইপ। এটি কোনো প্রকৃত জরুরি ডিসপ্যাচ পরিষেবা নয়।',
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
};
