"""Localized voice confirmation messages for approval & simulated execution outcomes."""

from collections.abc import Mapping

VOICE_APPROVAL_MESSAGES: Mapping[str, Mapping[str, str]] = {
    "en-IN": {
        "approval_required": (
            "I have prepared a recovery plan. It requires dispatcher approval before the "
            "proposed arrangements can proceed."
        ),
        "approved": (
            "The proposed recovery plan has been approved in our demonstration environment."
        ),
        "executed_simulation": (
            "The recovery request has been completed in the simulation. No real recovery "
            "vehicle has been dispatched."
        ),
        "execution_failed": (
            "The simulated action could not be completed. No external operation was performed."
        ),
        "rejected": (
            "The proposed action was not approved. I can help prepare an alternative plan."
        ),
        "revision_requested": (
            "A reviewer requested revisions to the plan. I will prepare an updated proposal."
        ),
        "cancelled": "The pending approval request has been cancelled.",
    },
    "ta-IN": {
        "approval_required": (
            "நான் ஒரு மீட்பு திட்டத்தைத் தயாரித்துள்ளேன். அடுத்த கட்ட நடவடிக்கைக்கு டிஸ்பேச்சர் ஒப்புதல் தேவை."
        ),
        "approved": ("முன்மொழியப்பட்ட மீட்பு திட்டம் எங்கள் டெமோ சூழலில் ஒப்புதல் அளிக்கப்பட்டுள்ளது."),
        "executed_simulation": (
            "மீட்பு கோரிக்கை சிமுலேஷனில் முடிந்தது. உண்மையான மீட்பு வாகனம் எதுவும் அனுப்பப்படவில்லை."
        ),
        "execution_failed": (
            "சிமுலேஷன் செயல்பாட்டை முடிக்க முடியவில்லை. எந்த வெளிப்புற நடவடிக்கையும் மேற்கொள்ளப்படவில்லை."
        ),
        "rejected": ("முன்மொழியப்பட்ட நடவடிக்கை ஒப்புதல் அளிக்கப்படவில்லை. மாற்று திட்டத்தைத் தயாரிக்க உதவுகிறேன்."),
        "revision_requested": (
            "மதிப்பாய்வாளர் திட்டத்தில் மாற்றங்களைக் கோரியுள்ளார். புதுப்பிக்கப்பட்ட திட்டத்தைத் தயாரிக்கிறேன்."
        ),
        "cancelled": "நிலுவையிலுள்ள ஒப்புதல் கோரிக்கை ரத்து செய்யப்பட்டுள்ளது.",
    },
    "hi-IN": {
        "approval_required": (
            "मैंने एक रिकवरी प्लान तैयार कर लिया है। आगे बढ़ने के लिए डिस्पैचर की मंजूरी आवश्यक है।"
        ),
        "approved": ("प्रस्तावित रिकवरी प्लान को हमारे डेमो वातावरण में स्वीकृत कर दिया गया है।"),
        "executed_simulation": (
            "रिकवरी अनुरोध सिमुलेशन में पूरा हो गया है। कोई वास्तविक रिकवरी वाहन नहीं भेजा गया है।"
        ),
        "execution_failed": ("सिमुलेटेड कार्रवाई पूरी नहीं हो सकी। कोई बाहरी संचालन नहीं किया गया।"),
        "rejected": ("प्रस्तावित कार्रवाई स्वीकृत नहीं हुई। मैं एक वैकल्पिक योजना बनाने में मदद कर सकता हूँ।"),
        "revision_requested": (
            "समीक्षक ने योजना में संशोधन का अनुरोध किया है। मैं एक अद्यतन प्रस्ताव तैयार करूँगा।"
        ),
        "cancelled": "लंबित स्वीकृति अनुरोध रद्द कर दिया गया है।",
    },
    "kn-IN": {
        "approval_required": ("ನಾನು ರಿಕವರಿ ಯೋಜನೆಯನ್ನು ಸಿದ್ಧಪಡಿಸಿದ್ದೇನೆ. ಮುಂದುವರಿಯಲು ಡಿಸ್ಪ್ಯಾಚರ್ ಅನುಮೋದನೆ ಅಗತ್ಯವಿದೆ."),
        "approved": ("ಪ್ರಸ್ತಾವಿತ ರಿಕವರಿ ಯೋಜನೆಯನ್ನು ನಮ್ಮ ಡೆಮೊ ಪರಿಸರದಲ್ಲಿ ಅನುಮೋದಿಸಲಾಗಿದೆ."),
        "executed_simulation": (
            "ರಿಕವರಿ ವಿನಂತಿಯನ್ನು ಸಿಮ್ಯುಲೇಶನ್‌ನಲ್ಲಿ ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ನಿಜವಾದ ವಾಹನವನ್ನು ಕಳುಹಿಸಲಾಗಿಲ್ಲ."
        ),
        "execution_failed": ("ಸಿಮ್ಯುಲೇಶನ್ ಕ್ರಿಯೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಯಾವುದೇ ಬಾಹ್ಯ ಕಾರ್ಯಾಚರಣೆ ನಡೆದಿಲ್ಲ."),
        "rejected": ("ಪ್ರಸ್ತಾವಿತ ಕ್ರಿಯೆಯನ್ನು ಅನುಮೋದಿಸಲಾಗಿಲ್ಲ. ಪರ್ಯಾಯ ಯೋಜನೆ ಸಿದ್ಧಪಡಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ."),
        "revision_requested": ("ಪರಿಶೀಲಕರು ಯೋಜನೆಯಲ್ಲಿ ತಿದ್ದುಪಡಿ ಕೋರಿದ್ದಾರೆ. ನವೀಕರಿಸಿದ ಪ್ರಸ್ತಾವನೆ ಸಿದ್ಧಪಡಿಸುತ್ತೇನೆ."),
        "cancelled": "ಬಾಕಿ ಇರುವ ಅನುಮೋದನೆ ವಿನಂತಿಯನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.",
    },
}


def get_voice_approval_message(language: str, event_key: str) -> str:
    """Return a concise localized voice phrase without claiming unverified real execution."""
    lang_map = VOICE_APPROVAL_MESSAGES.get(language) or VOICE_APPROVAL_MESSAGES["en-IN"]
    return lang_map.get(event_key) or VOICE_APPROVAL_MESSAGES["en-IN"][event_key]
