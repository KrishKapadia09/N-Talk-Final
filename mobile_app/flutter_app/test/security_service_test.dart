import 'package:flutter_test/flutter_test.dart';
import 'package:ntalk_mobile/features/auth/presentation/widgets/permission_guard.dart';
import 'package:ntalk_mobile/features/update/data/app_update_service.dart';

void main() {
  group('PermissionGuard & Role RBAC', () {
    test('Admin role has access to all permissions', () {
      expect(PermissionGuard.hasPermission('admin', AppPermission.chat), isTrue);
      expect(PermissionGuard.hasPermission('admin', AppPermission.sqlQuery), isTrue);
      expect(PermissionGuard.hasPermission('admin', AppPermission.documentUpload), isTrue);
      expect(PermissionGuard.hasPermission('admin', AppPermission.inspectTrace), isTrue);
      expect(PermissionGuard.hasPermission('admin', AppPermission.manageDatabase), isTrue);
    });

    test('Analyst role has access to chat, SQL, and upload but not admin trace', () {
      expect(PermissionGuard.hasPermission('analyst', AppPermission.chat), isTrue);
      expect(PermissionGuard.hasPermission('analyst', AppPermission.sqlQuery), isTrue);
      expect(PermissionGuard.hasPermission('analyst', AppPermission.documentUpload), isTrue);
      expect(PermissionGuard.hasPermission('analyst', AppPermission.inspectTrace), isFalse);
      expect(PermissionGuard.hasPermission('analyst', AppPermission.manageDatabase), isFalse);
    });

    test('Viewer role has read-only access and cannot upload documents', () {
      expect(PermissionGuard.hasPermission('viewer', AppPermission.chat), isTrue);
      expect(PermissionGuard.hasPermission('viewer', AppPermission.sqlQuery), isTrue);
      expect(PermissionGuard.hasPermission('viewer', AppPermission.documentUpload), isFalse);
      expect(PermissionGuard.hasPermission('viewer', AppPermission.inspectTrace), isFalse);
    });
  });

  group('AppUpdateService', () {
    test('detects newer version correctly', () async {
      final info1 = await AppUpdateService.checkForUpdates(serverVersion: '1.1.0');
      expect(info1.isUpdateAvailable, isTrue);
      expect(info1.latestVersion, '1.1.0');
      expect(info1.changelog.isNotEmpty, isTrue);

      final info2 = await AppUpdateService.checkForUpdates(serverVersion: '1.0.0');
      expect(info2.isUpdateAvailable, isFalse);
    });
  });
}
