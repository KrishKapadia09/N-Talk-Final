import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ntalk_mobile/features/bookmarks/data/saved_answers_storage.dart';
import 'package:ntalk_mobile/features/bookmarks/domain/models/saved_answer_model.dart';
import 'package:ntalk_mobile/features/documents/domain/models/document_model.dart';
import 'package:ntalk_mobile/features/documents/domain/repositories/document_repository.dart';
import 'package:ntalk_mobile/features/search/data/search_service.dart';
import 'package:ntalk_mobile/features/search/domain/models/search_result_model.dart';
import 'package:ntalk_mobile/features/sessions/domain/models/session_model.dart';
import 'package:ntalk_mobile/features/sessions/domain/repositories/session_repository.dart';

class FakeSessionRepository implements SessionRepository {
  final List<SessionModel> sessions;
  FakeSessionRepository(this.sessions);

  @override
  Future<List<SessionModel>> getSessions() async => sessions;
  @override
  Future<SessionModel> createSession({String? title, String mode = 'chat'}) async => throw UnimplementedError();
  @override
  Future<void> deleteSession(String sessionId) async {}
  @override
  Future<SessionModel> renameSession(String sessionId, String newTitle) async => throw UnimplementedError();
  @override
  Future<bool> togglePinSession(String sessionId, bool isPinned) async => isPinned;
}

class FakeDocumentRepository implements DocumentRepository {
  final List<DocumentModel> docs;
  FakeDocumentRepository(this.docs);

  @override
  Future<List<DocumentModel>> getDocuments() async => docs;
  @override
  Future<DocumentModel> uploadDocument({String? filePath, Uint8List? fileBytes, required String fileName, ProgressCallback? onProgress}) async => throw UnimplementedError();
  @override
  Future<void> deleteDocument(String id) async {}
  @override
  Future<Map<String, dynamic>> askDocument({required String documentId, required String question, String? sessionId}) async => throw UnimplementedError();
}

class FakeSavedAnswersStorage implements SavedAnswersStorage {
  final List<SavedAnswerModel> answers;
  FakeSavedAnswersStorage(this.answers);

  @override
  Future<List<SavedAnswerModel>> getSavedAnswers() async => answers;
  @override
  Future<void> saveAnswer(SavedAnswerModel answer) async {}
  @override
  Future<void> removeAnswer(String id) async {}
  @override
  Future<bool> isAnswerSaved(String messageId) async => false;
  @override
  Future<void> clearAll() async {}
}

void main() {
  group('SearchService', () {
    late SearchService searchService;

    setUp(() {
      final now = DateTime.now();
      final sessions = [
        SessionModel(
          id: 's1',
          title: 'Financial Q3 Discussion',
          mode: 'chat',
          updatedAt: now,
          createdAt: now,
          messageCount: 5,
        ),
        SessionModel(
          id: 's2',
          title: 'Customer Churn SQL Analysis',
          mode: 'sql',
          updatedAt: now,
          createdAt: now,
          messageCount: 3,
        ),
      ];

      final documents = [
        DocumentModel(
          id: 'd1',
          title: 'Q3 Financial Report.pdf',
          fileType: 'pdf',
          fileSize: 2048,
          status: DocumentStatus.processed,
          uploadedAt: now,
          chunkCount: 10,
        ),
      ];

      final bookmarks = [
        SavedAnswerModel(
          id: 'b1',
          messageId: 'm1',
          sessionId: 's1',
          sessionTitle: 'Financial Q3 Discussion',
          mode: 'chat',
          content: 'The net profit margin grew by 14% year over year.',
          savedAt: now,
        ),
      ];

      searchService = SearchService(
        sessionRepository: FakeSessionRepository(sessions),
        documentRepository: FakeDocumentRepository(documents),
        savedAnswersStorage: FakeSavedAnswersStorage(bookmarks),
      );
    });

    test('returns empty results on empty query', () async {
      final results = await searchService.search('');
      expect(results, isEmpty);
    });

    test('finds matching items across all sources for "Financial"', () async {
      final results = await searchService.search('Financial');
      expect(results.length, 3); // 1 chat session, 1 document, 1 saved answer
      expect(results.any((r) => r.type == SearchResultType.chatSession), isTrue);
      expect(results.any((r) => r.type == SearchResultType.document), isTrue);
      expect(results.any((r) => r.type == SearchResultType.savedAnswer), isTrue);
    });

    test('finds SQL session when querying "SQL"', () async {
      final results = await searchService.search('SQL');
      expect(results.length, 1);
      expect(results.first.type, SearchResultType.sqlSession);
      expect(results.first.title, 'Customer Churn SQL Analysis');
    });
  });
}
