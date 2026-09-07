import 'package:flutter_test/flutter_test.dart';
import 'package:ntalk_mobile/features/audio/data/audio_models.dart';
import 'package:ntalk_mobile/features/audio/data/text_to_speech_service.dart';
import 'package:ntalk_mobile/features/audio/domain/audio_state.dart';

void main() {
  group('Audio Data Models & Serialization', () {
    test('VoiceLanguage fromCode matches valid and fallback codes', () {
      expect(VoiceLanguage.fromCode('en_US'), VoiceLanguage.english);
      expect(VoiceLanguage.fromCode('hi_IN'), VoiceLanguage.hindi);
      expect(VoiceLanguage.fromCode('gu_IN'), VoiceLanguage.gujarati);
      expect(VoiceLanguage.fromCode('es_ES'), VoiceLanguage.spanish);
      expect(VoiceLanguage.fromCode('unknown'), VoiceLanguage.englishIndia);
      expect(VoiceLanguage.fromCode(null), VoiceLanguage.autoDetect);
    });

    test('TranscriptionResult JSON round-trip', () {
      const result = TranscriptionResult(
        text: 'Show sales for Q3',
        confidence: 0.98,
        languageCode: 'en_US',
        isFinal: true,
        duration: Duration(seconds: 4),
      );

      final json = result.toJson();
      final fromJson = TranscriptionResult.fromJson(json);

      expect(fromJson.text, 'Show sales for Q3');
      expect(fromJson.confidence, 0.98);
      expect(fromJson.languageCode, 'en_US');
      expect(fromJson.isFinal, isTrue);
      expect(fromJson.duration.inSeconds, 4);
    });

    test('VoiceSettingsModel defaults and copyWith', () {
      const defaultSettings = VoiceSettingsModel();
      expect(defaultSettings.voiceInputEnabled, isTrue);
      expect(defaultSettings.voiceOutputEnabled, isTrue);
      expect(defaultSettings.autoReadResponses, isFalse);
      expect(defaultSettings.selectedLanguage, VoiceLanguage.autoDetect);
      expect(defaultSettings.speechRate, 1.0);
      expect(defaultSettings.pitch, 1.0);

      final updated = defaultSettings.copyWith(
        autoReadResponses: true,
        selectedLanguage: VoiceLanguage.hindi,
        speechRate: 1.2,
      );

      expect(updated.autoReadResponses, isTrue);
      expect(updated.selectedLanguage, VoiceLanguage.hindi);
      expect(updated.speechRate, 1.2);
    });

    test('VoiceTicketModel derives smart fields from voice transcript', () {
      const urgentSqlText =
          'Critical database outage: Please check why orders table queries are failing immediately!';
      final ticket = VoiceTicketModel.fromTranscription(urgentSqlText);

      expect(ticket.priority, 'Urgent');
      expect(ticket.category, 'SQL Query');
      expect(ticket.title.isNotEmpty, isTrue);
      expect(ticket.description, urgentSqlText);

      const bugText =
          'Found a bug where export CSV button is not responding on mobile.';
      final bugTicket = VoiceTicketModel.fromTranscription(bugText);
      expect(bugTicket.priority, 'Medium');
      expect(bugTicket.category, 'Bug');
    });
  });

  group('Text-to-Speech Markdown Sanitization', () {
    test('Sanitizes code blocks, headings, bold text and markdown tables', () {
      const rawMarkdown = '''
### Sales Analysis Report
Here are the total results:
* Total Revenue: **\$50,000**
* Top Customer: [Acme Corp](https://acme.com)

```sql
SELECT SUM(amount) FROM sales;
```

| Region | Sales |
| East | \$20k |
''';

      final clean = TextToSpeechService.sanitizeMarkdownForSpeech(rawMarkdown);

      expect(clean.contains('###'), isFalse);
      expect(clean.contains('**'), isFalse);
      expect(clean.contains('```sql'), isFalse);
      expect(clean.contains('SELECT SUM'), isFalse);
      expect(clean.contains('Code block omitted'), isTrue);
      expect(clean.contains('[Acme Corp]'), isFalse);
      expect(clean.contains('Acme Corp'), isTrue);
      expect(clean.contains('Sales Analysis Report'), isTrue);
    });
  });

  group('Audio Domain State Machines', () {
    test('AudioRecordingState transitions', () {
      var state = const AudioRecordingState();
      expect(state.isIdle, isTrue);

      state = state.copyWith(status: RecordingStatus.recording);
      expect(state.isRecording, isTrue);

      state = state.copyWith(
        status: RecordingStatus.transcribed,
        currentTranscription: const TranscriptionResult(text: 'Hello n-Talk'),
      );
      expect(state.isTranscribed, isTrue);
      expect(state.currentTranscription?.text, 'Hello n-Talk');
    });

    test('TtsPlaybackState message-specific active check', () {
      var ttsState = const TtsPlaybackState();
      expect(ttsState.isStopped, isTrue);

      ttsState = ttsState.copyWith(
        state: TtsState.playing,
        activeMessageId: 'msg-123',
      );

      expect(ttsState.isPlaying, isTrue);
      expect(ttsState.isMessagePlaying('msg-123'), isTrue);
      expect(ttsState.isMessagePlaying('msg-456'), isFalse);
    });
  });
}
