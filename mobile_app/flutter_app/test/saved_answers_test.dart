import 'package:flutter_test/flutter_test.dart';
import 'package:ntalk_mobile/features/bookmarks/domain/models/saved_answer_model.dart';

void main() {
  group('SavedAnswerModel', () {
    test('JSON serialization & deserialization', () {
      final now = DateTime.now();
      final model = SavedAnswerModel(
        id: 'saved-1',
        messageId: 'msg-1',
        sessionId: 'session-1',
        sessionTitle: 'Quarterly Revenue Analysis',
        mode: 'sql',
        content: 'Total revenue for Q3 is \$1.2M',
        sources: ['finance_2026.xlsx'],
        savedAt: now,
      );

      final json = model.toJson();
      expect(json['id'], 'saved-1');
      expect(json['message_id'], 'msg-1');
      expect(json['mode'], 'sql');
      expect(json['session_title'], 'Quarterly Revenue Analysis');

      final fromJson = SavedAnswerModel.fromJson(json);
      expect(fromJson.id, 'saved-1');
      expect(fromJson.messageId, 'msg-1');
      expect(fromJson.sources, ['finance_2026.xlsx']);
    });

    test('copyWith updates specified fields', () {
      final model = SavedAnswerModel(
        id: 'saved-1',
        messageId: 'msg-1',
        sessionId: 'session-1',
        sessionTitle: 'Original Title',
        mode: 'chat',
        content: 'Original content',
        savedAt: DateTime.now(),
      );

      final updated = model.copyWith(sessionTitle: 'New Title', mode: 'document');
      expect(updated.sessionTitle, 'New Title');
      expect(updated.mode, 'document');
      expect(updated.content, 'Original content');
    });
  });
}
