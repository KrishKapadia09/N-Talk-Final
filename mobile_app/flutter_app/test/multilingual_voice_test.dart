import 'package:flutter_test/flutter_test.dart';
import 'package:ntalk_mobile/features/audio/data/audio_models.dart';

void main() {
  group('Multilingual Script & Language Detection', () {
    test('Detects Indian regional languages from authentic native scripts', () {
      // Hindi (Devanagari)
      expect(
        ScriptLanguageDetector.detectLanguageFromText('मुझे अगस्त की बिक्री रिपोर्ट दिखाओ।'),
        VoiceLanguage.hindi,
      );

      // Gujarati
      expect(
        ScriptLanguageDetector.detectLanguageFromText('મને ઓગસ્ટનો વેચાણ રિપોર્ટ બતાવો.'),
        VoiceLanguage.gujarati,
      );

      // Tamil
      expect(
        ScriptLanguageDetector.detectLanguageFromText('விற்பனை அறிக்கையைக் காட்டு.'),
        VoiceLanguage.tamil,
      );

      // Telugu
      expect(
        ScriptLanguageDetector.detectLanguageFromText('అమ్మకాల నివేదికను చూపించు.'),
        VoiceLanguage.telugu,
      );

      // Kannada
      expect(
        ScriptLanguageDetector.detectLanguageFromText('ಮಾರಾಟ ವರದಿಯನ್ನು ತೋರಿಸಿ.'),
        VoiceLanguage.kannada,
      );

      // Malayalam
      expect(
        ScriptLanguageDetector.detectLanguageFromText('വിൽപ്പന റിപ്പോർട്ട് കാണിക്കുക.'),
        VoiceLanguage.malayalam,
      );

      // Punjabi (Gurmukhi)
      expect(
        ScriptLanguageDetector.detectLanguageFromText('ਮੈਨੂੰ ਵਿਕਰੀ ਰਿਪੋਰਟ ਦਿਖਾਓ.'),
        VoiceLanguage.punjabi,
      );

      // Bengali
      expect(
        ScriptLanguageDetector.detectLanguageFromText('আমাকে বিক্রয়ের রিপোর্ট দেখান.'),
        VoiceLanguage.bengali,
      );

      // Urdu (Arabic script)
      expect(
        ScriptLanguageDetector.detectLanguageFromText('مجھے سیلز رپورٹ دکھائیں۔'),
        VoiceLanguage.urdu,
      );

      // Odia
      expect(
        ScriptLanguageDetector.detectLanguageFromText('ମୋତେ ବିକ୍ରୟ ରିପୋର୍ଟ ଦେଖାନ୍ତୁ।'),
        VoiceLanguage.odia,
      );

      // English
      expect(
        ScriptLanguageDetector.detectLanguageFromText('Show me the August sales report.'),
        VoiceLanguage.englishIndia,
      );
    });

    test('Identifies code-switching and mixed multilingual phrases', () {
      // Gujarati script + English technical word
      expect(
        ScriptLanguageDetector.isCodeSwitched('આજના sales report બતાવો'),
        isTrue,
      );

      // Hindi Devanagari + SQL
      expect(
        ScriptLanguageDetector.isCodeSwitched('मुझे SQL query दिखाओ'),
        isTrue,
      );

      // Pure Gujarati
      expect(
        ScriptLanguageDetector.isCodeSwitched('મને વેચાણ રિપોર્ટ બતાવો'),
        isFalse,
      );

      // Pure English
      expect(
        ScriptLanguageDetector.isCodeSwitched('Show sales report for customers'),
        isFalse,
      );
    });
  });

  group('VoiceCapabilities & Device TTS Inspection', () {
    test('Validates supported and missing TTS voices gracefully', () {
      const caps = VoiceCapabilities(
        availableTtsLanguages: ['en-US', 'en-IN', 'hi-IN', 'gu-IN', 'mr-IN', 'ta-IN'],
      );

      expect(caps.isTtsSupported(VoiceLanguage.englishIndia), isTrue);
      expect(caps.isTtsSupported(VoiceLanguage.hindi), isTrue);
      expect(caps.isTtsSupported(VoiceLanguage.gujarati), isTrue);
      expect(caps.isTtsSupported(VoiceLanguage.marathi), isTrue);
      expect(caps.isTtsSupported(VoiceLanguage.tamil), isTrue);

      // If Odia or Malayalam voice pack not in installed list, returns false gracefully
      expect(caps.isTtsSupported(VoiceLanguage.odia), isFalse);
      expect(caps.isTtsSupported(VoiceLanguage.malayalam), isFalse);
    });
  });

  group('TranscriptionResult Multilingual Metadata', () {
    test('Preserves script and language metadata', () {
      const gujaratiResult = TranscriptionResult(
        text: 'ગ્રાહક ઓર્ડર નો ડેટા બતાવો',
        confidence: 0.96,
        languageCode: 'gu_IN',
        scriptName: 'Gujarati',
        isCodeSwitched: false,
      );

      expect(gujaratiResult.detectedVoiceLanguage, VoiceLanguage.gujarati);
      expect(gujaratiResult.text.contains('ગ્રાહક'), isTrue);

      final json = gujaratiResult.toJson();
      final fromJson = TranscriptionResult.fromJson(json);

      expect(fromJson.text, 'ગ્રાહક ઓર્ડર નો ડેટા બતાવો');
      expect(fromJson.languageCode, 'gu_IN');
      expect(fromJson.scriptName, 'Gujarati');
    });
  });
}
