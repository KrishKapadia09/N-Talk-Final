import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ntalk_mobile/app/app.dart';

void main() {
  testWidgets('App initializes successfully', (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: NTalkMobileApp()));
    expect(find.byType(NTalkMobileApp), findsOneWidget);
  });
}
