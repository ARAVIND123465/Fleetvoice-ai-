import type { LanguageCode } from './liveCall';

export type DemoScenarioId = 'breakdown' | 'delay' | 'checkin' | 'warehouse' | 'confirmation';

export interface DemoTranscriptMessage {
  speaker: 'FleetVoice AI' | 'Counterparty';
  text: Record<LanguageCode, string>;
}

export interface DemoScenario {
  id: DemoScenarioId;
  label: string;
  shipment: {
    shipmentId: string;
    vehicleId: string;
    route: string;
    cargo: string;
    scheduledEta: string;
  };
  incidentStatus: string;
  requiresApproval: boolean;
  approvalPrompt: string;
  messages: ReadonlyArray<DemoTranscriptMessage>;
  timeline: ReadonlyArray<string>;
  finalOutcome: string;
}

export const DEMO_SCENARIOS: ReadonlyArray<DemoScenario> = [
  {
    id: 'breakdown',
    label: 'Vehicle breakdown',
    shipment: {
      shipmentId: 'SHP-4812',
      vehicleId: 'KA-01',
      route: 'Bengaluru → Salem (NH-44)',
      cargo: 'Auto components (12 pallets)',
      scheduledEta: '16:00 IST',
    },
    incidentStatus: 'Breakdown · Recovery approval pending',
    requiresApproval: true,
    approvalPrompt: 'Approve standby replacement truck dispatch from Salem depot (+90 min ETA)?',
    messages: [
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Hello, verifying driver ID for KA-01 on shipment SHP-4812 stopped near Salem.',
          ta: 'வணக்கம், சேலம் அருகே நின்ற KA-01 சரக்கு SHP-4812 ஓட்டுநர் விவரத்தை உறுதிப்படுத்துகிறேன்.',
          hi: 'नमस्ते, सेलम के पास रुके KA-01 शिपमेंट SHP-4812 के ड्राइवर की पुष्टि कर रहा हूँ।',
          kn: 'ನಮಸ್ಕಾರ, ಸೇಲಂ ಹತ್ತಿರ ನಿಂತ KA-01 ಸಾಗಣೆ SHP-4812 ಚಾಲಕರನ್ನು ದೃಢೀಕರಿಸುತ್ತಿದ್ದೇನೆ.',
        },
      },
      {
        speaker: 'Counterparty',
        text: {
          en: 'Verified. Engine is overheating on NH-44. I need recovery support.',
          ta: 'உறுதி செய்யப்பட்டது. NH-44-ல் இயந்திரம் அதிக வெப்பமாகிறது. மாற்று உதவி வேண்டும்.',
          hi: 'सत्यापित। NH-44 पर इंजन ज़्यादा गरम हो रहा है। रिकवरी सहायता चाहिए।',
          kn: 'ದೃಢೀಕರಣವಾಗಿದೆ. NH-44 ನಲ್ಲಿ ಎಂಜಿನ್ ಬಿಸಿಯಾಗುತ್ತಿದೆ. ರಿಕವರಿ ಸಹಾಯ ಬೇಕು.',
        },
      },
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Breakdown logged (#SIM-402). Alerting Salem depot and requesting dispatcher approval for recovery.',
          ta: 'பழுது (#SIM-402) பதிவு செய்யப்பட்டது. சேலம் டிப்போவுக்கு தெரிவித்து ஒப்புதல் கோருகிறேன்.',
          hi: 'ब्रेकडाउन (#SIM-402) दर्ज हो गया। सेलम डिपो को सूचित कर डिस्पैचर स्वीकृति भेज रहा हूँ।',
          kn: 'ಬ್ರೇಕ್‌ಡೌನ್ (#SIM-402) ದಾಖಲಾಗಿದೆ. ಸೇಲಂ ಡಿಪೋಗೆ ತಿಳಿಸಿ ಅನುಮೋದನೆ ಕೇಳುತ್ತಿದ್ದೇನೆ.',
        },
      },
    ],
    timeline: [
      'Driver identity & shipment SHP-4812 verified',
      'Breakdown incident #SIM-402 logged',
      'Salem depot notified of standby requirement',
      'Dispatcher approval requested before truck swap',
    ],
    finalOutcome: 'Replacement truck dispatched from Salem; customer updated with 17:30 IST ETA.',
  },
  {
    id: 'delay',
    label: 'Shipment delay',
    shipment: {
      shipmentId: 'SHP-4835',
      vehicleId: 'TN-09',
      route: 'Chennai → Hosur',
      cargo: 'Industrial packaging',
      scheduledEta: '16:55 IST',
    },
    incidentStatus: 'Delayed (+35 min) · Policy auto-approved',
    requiresApproval: false,
    approvalPrompt: '',
    messages: [
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Calling customer contact for shipment SHP-4835. Toll congestion near Hosur adds 35 minutes.',
          ta: 'SHP-4835 சரக்கு குறித்து அழைக்கிறேன். ஓசூர் அருகே போக்குவரத்தால் 35 நிமிடம் தாமதம்.',
          hi: 'शिपमेंट SHP-4835 के लिए कॉल कर रहा हूँ। होसुर टोल पर जाम से 35 मिनट की देरी है।',
          kn: 'ಸಾಗಣೆ SHP-4835 ಕುರಿತು ಕರೆ ಮಾಡುತ್ತಿದ್ದೇನೆ. ಹೊಸೂರು ಟೋಲ್ ದಟ್ಟಣೆಯಿಂದ 35 ನಿಮಿಷ ತಡವಾಗಿದೆ.',
        },
      },
      {
        speaker: 'Counterparty',
        text: {
          en: 'Thanks for the early update. Bay 2 stays open until 6:00 PM.',
          ta: 'முன்கூட்டியே தெரிவித்ததற்கு நன்றி. பே 2 மாலை 6:00 வரை திறந்திருக்கும்.',
          hi: 'समय पर बताने के लिए धन्यवाद। बे 2 शाम 6:00 बजे तक खुला रहेगा।',
          kn: 'ಮುಂಚಿತವಾಗಿ ತಿಳಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಬೇ 2 ಸಂಜೆ 6:00 ರವರೆಗೆ ತೆರೆದಿರುತ್ತದೆ.',
        },
      },
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Confirmed. Updating TMS arrival window to 5:30 PM and briefing dispatch.',
          ta: 'உறுதி செய்யப்பட்டது. புதிய வருகை நேரம் மாலை 5:30 என பதிவு செய்கிறேன்.',
          hi: 'पुष्टि हो गई। TMS में नया समय शाम 5:30 बजे अपडेट कर रहा हूँ।',
          kn: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ. TMS ನಲ್ಲಿ ಸಂಜೆ 5:30 ರ ಸಮಯವನ್ನು ನವೀಕರಿಸುತ್ತಿದ್ದೇನೆ.',
        },
      },
    ],
    timeline: [
      'ETA slippage (+35 min) detected by TMS rule',
      'Customer dock called in selected language',
      'Revised 17:30 IST delivery window accepted',
      'Shipment record updated automatically',
    ],
    finalOutcome: 'Customer confirmed Bay 2 access at 17:30 IST; zero manual dispatcher calls.',
  },
  {
    id: 'checkin',
    label: 'Driver check-in',
    shipment: {
      shipmentId: 'SHP-4859',
      vehicleId: 'KA-05',
      route: 'Mysuru → Bengaluru',
      cargo: 'Consumer electronics',
      scheduledEta: '14:20 IST',
    },
    incidentStatus: 'On Schedule · Routine verification complete',
    requiresApproval: false,
    approvalPrompt: '',
    messages: [
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Scheduled mid-route check-in for KA-05. Confirming fuel level, rest break and current progress.',
          ta: 'KA-05 வழித்தட சோதனை அழைப்பு. எரிபொருள், ஓய்வு மற்றும் தற்போதைய நிலையை உறுதிப்படுத்தவும்.',
          hi: 'KA-05 के लिए निर्धारित चेक-इन कॉल। ईंधन, विश्राम और मार्ग की स्थिति बताएं।',
          kn: 'KA-05 ಮಾರ್ಗ ಮಧ್ಯದ ಚೆಕ್-ಇನ್ ಕರೆ. ಇಂಧನ, ವಿಶ್ರಾಂತಿ ಮತ್ತು ಪ್ರಸ್ತುತ ಸ್ಥಿತಿಯನ್ನು ತಿಳಿಸಿ.',
        },
      },
      {
        speaker: 'Counterparty',
        text: {
          en: 'Rest break completed at Mandya. Fuel is at 70 percent and highway traffic is clear.',
          ta: 'மண்டியாவில் ஓய்வு முடிந்தது. எரிபொருள் 70% உள்ளது, போக்குவரத்து சீராக உள்ளது.',
          hi: 'मांड्या में विश्राम पूरा हुआ। ईंधन 70% है और मार्ग साफ़ है।',
          kn: 'ಮಂಡ್ಯದಲ್ಲಿ ವಿಶ್ರಾಂತಿ ಮುಗಿದಿದೆ. ಇಂಧನ 70% ಇದೆ, ಸಂಚಾರ ಸುಗಮವಾಗಿದೆ.',
        },
      },
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Logged check-in. Shipment SHP-4859 remains on schedule for 2:20 PM arrival.',
          ta: 'சோதனை பதிவு செய்யப்பட்டது. SHP-4859 பிற்பகல் 2:20-க்கு சரியான நேரத்தில் செல்லும்.',
          hi: 'चेक-इन दर्ज हो गया। SHP-4859 दोपहर 2:20 बजे समय पर पहुँचेगा।',
          kn: 'ಚೆಕ್-ಇನ್ ದಾಖಲಾಗಿದೆ. SHP-4859 ಮಧ್ಯಾಹ್ನ 2:20 ಕ್ಕೆ ಸರಿಯಾದ ಸಮಯಕ್ಕೆ ತಲುಪಲಿದೆ.',
        },
      },
    ],
    timeline: [
      'Scheduled route check-in dialled',
      'Driver rest and fuel status verified',
      'On-schedule status logged to TMS',
      'Next check-in scheduled for arrival',
    ],
    finalOutcome: 'Driver check-in verified; shipment remains on schedule with no exceptions.',
  },
  {
    id: 'warehouse',
    label: 'Warehouse waiting',
    shipment: {
      shipmentId: 'SHP-4841',
      vehicleId: 'MH-12',
      route: 'Pune → Nashik',
      cargo: 'Retail replenishment',
      scheduledEta: '11:30 IST',
    },
    incidentStatus: 'Dock Queue · Bay reassignment coordinated',
    requiresApproval: false,
    approvalPrompt: '',
    messages: [
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Calling Nashik hub dock desk. Trailer MH-12 on SHP-4841 has waited 45 minutes at Gate B.',
          ta: 'நாசிக் கிடங்குக்கு அழைக்கிறேன். SHP-4841 லாரி MH-12 கேட் B-ல் 45 நிமிடம் காத்திருக்கிறது.',
          hi: 'नासिक वेयरहाउस डेस्क से बात कर रहा हूँ। SHP-4841 का ट्रक MH-12 गेट B पर 45 मिनट से खड़ा है।',
          kn: 'ನಾಸಿಕ್ ಗೋದಾಮು ಡೆಸ್ಕ್‌ಗೆ ಕರೆ. SHP-4841 ಟ್ರಕ್ MH-12 ಗೇಟ್ B ನಲ್ಲಿ 45 ನಿಮಿಷಗಳಿಂದ ಕಾಯುತ್ತಿದೆ.',
        },
      },
      {
        speaker: 'Counterparty',
        text: {
          en: 'Bay 4 is clear now. Direct the driver to pull into Bay 4 immediately.',
          ta: 'பே 4 இப்போது காலியாக உள்ளது. ஓட்டுநரை உடனடியாக பே 4-க்கு வரச் சொல்லுங்கள்.',
          hi: 'बे 4 अभी खाली हुई है। ड्राइवर को तुरंत बे 4 पर आने के लिए कहें।',
          kn: 'ಬೇ 4 ಈಗ ಖಾಲಿಯಾಗಿದೆ. ಚಾಲಕನಿಗೆ ತಕ್ಷಣ ಬೇ 4 ಕ್ಕೆ ಬರಲು ತಿಳಿಸಿ.',
        },
      },
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Bay 4 confirmed. Updating yard log and alerting the driver.',
          ta: 'பே 4 உறுதி செய்யப்பட்டது. ஓட்டுநருக்கு தகவல் அனுப்புகிறேன்.',
          hi: 'बे 4 की पुष्टि हो गई। यार्ड लॉग अपडेट कर ड्राइवर को सूचित कर रहा हूँ।',
          kn: 'ಬೇ 4 ದೃಢೀಕರಿಸಲಾಗಿದೆ. ಯಾರ್ಡ್ ಲಾಗ್ ನವೀಕರಿಸಿ ಚಾಲಕನಿಗೆ ತಿಳಿಸುತ್ತಿದ್ದೇನೆ.',
        },
      },
    ],
    timeline: [
      'Yard geofence dwell exceeded 30 minutes',
      'Warehouse supervisor reached directly',
      'Bay 4 assignment confirmed',
      'Driver notified and detention closed',
    ],
    finalOutcome: 'Truck MH-12 cleared into Bay 4; yard wait time resolved.',
  },
  {
    id: 'confirmation',
    label: 'Delivery confirmation',
    shipment: {
      shipmentId: 'SHP-4903',
      vehicleId: 'KA-03',
      route: 'Hubballi → Belagavi',
      cargo: 'Medical supplies',
      scheduledEta: '10:15 IST',
    },
    incidentStatus: 'Gate Closed · Re-attempt slot confirmed',
    requiresApproval: true,
    approvalPrompt: 'Approve next-morning priority re-delivery slot (09:00–10:30 IST)?',
    messages: [
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Driver KA-03 is at your gate with shipment SHP-4903, but receiving appears closed. Can someone open or reschedule?',
          ta: 'SHP-4903 சரக்குடன் KA-03 வாயிலில் உள்ளது. இப்போது பெற முடியுமா அல்லது நேரம் மாற்றலாமா?',
          hi: 'शिपमेंट SHP-4903 लेकर KA-03 गेट पर है, पर रिसीविंग बंद है। क्या गेट खुलेगा या समय बदलें?',
          kn: 'ಸಾಗಣೆ SHP-4903 ನೊಂದಿಗೆ KA-03 ಗೇಟ್ ಬಳಿ ಇದೆ. ಈಗ ಸ್ವೀಕರಿಸುತ್ತೀರಾ ಅಥವಾ ಸಮಯ ಬದಲಿಸೋಣವೇ?',
        },
      },
      {
        speaker: 'Counterparty',
        text: {
          en: 'Please reschedule for tomorrow morning between 9:00 and 10:30 AM.',
          ta: 'தயவுசெய்து நாளை காலை 9:00 முதல் 10:30 மணிக்குள் மாற்றி வையுங்கள்.',
          hi: 'कृपया कल सुबह 9:00 से 10:30 बजे के बीच रीशेड्यूल कर दें।',
          kn: 'ದಯವಿಟ್ಟು ನಾಳೆ ಬೆಳಗ್ಗೆ 9:00 ರಿಂದ 10:30 ರೊಳಗೆ ಮರುಹೊಂದಿಸಿ.',
        },
      },
      {
        speaker: 'FleetVoice AI',
        text: {
          en: 'Noted. Queuing tomorrow morning priority slot for dispatcher approval and updating manifest.',
          ta: 'பதிவு செய்யப்பட்டது. நாளை காலை நேரத்திற்கு டிஸ்பேட்ச் ஒப்புதலுக்கு அனுப்புகிறேன்.',
          hi: 'दर्ज कर लिया है। कल सुबह के स्लॉट को डिस्पैचर स्वीकृति के लिए भेज रहा हूँ।',
          kn: 'ದಾಖಲಿಸಲಾಗಿದೆ. ನಾಳೆ ಬೆಳಗ್ಗಿನ ಸ್ಲಾಟ್ ಅನ್ನು ಡಿಸ್ಪ್ಯಾಚರ್ ಅನುಮೋದನೆಗೆ ಕಳುಹಿಸುತ್ತಿದ್ದೇನೆ.',
        },
      },
    ],
    timeline: [
      'Driver arrival at closed gate reported',
      'Receiver reached in preferred language',
      '09:00–10:30 AM re-attempt window requested',
      'Return-to-hub manifest queued for approval',
    ],
    finalOutcome: 'Next-morning priority delivery window confirmed and queued for dispatch.',
  },
];
