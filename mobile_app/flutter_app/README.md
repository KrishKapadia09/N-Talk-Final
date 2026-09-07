# n-Talk Mobile (Flutter)

A high-performance, mobile-first enterprise AI companion application for Android & iOS built with Flutter, connecting directly to the existing Python FastAPI backend.

---

## 🏗️ Architecture Overview

The application adopts a **Feature-First Architecture** with **Riverpod 2.x** for state management and dependency injection, and **Dio** for robust networking with 401 token refresh queue.

```text
lib/
├── app/
│   ├── app.dart                   # Root MaterialApp with theme & router bindings
│   ├── router.dart                # GoRouter setup with reactive auth redirects
│   └── theme/
│       ├── app_colors.dart        # n-Talk Warm Amber/Gold design tokens
│       ├── app_typography.dart    # Manrope typography scale
│       ├── light_theme.dart       # Light Theme Material 3 configuration
│       ├── dark_theme.dart        # Dark Theme Material 3 configuration
│       ├── app_theme.dart         # Unified theme entry
│       └── theme_controller.dart  # System/Light/Dark persistence with SharedPreferences
├── core/
│   ├── api/
│   │   ├── api_client.dart        # Centralized Dio HTTP client
│   │   ├── api_endpoints.dart     # Backend FastAPI endpoint mapping
│   │   ├── api_exception.dart     # Error normalization & mapping
│   │   └── api_interceptor.dart   # Auth headers & automatic 401 Token Refresh retry queue
│   ├── auth/
│   │   └── token_storage.dart     # Keychain/EncryptedSharedPreferences (flutter_secure_storage)
│   └── config/
│       └── environment.dart       # Environment configuration & URL resolution via --dart-define
├── features/
│   ├── auth/                      # Authentication, session restore, JWT tokens
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── chat/                      # Real AI Chat, SSE Streaming, Markdown, Code Highlights
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── sessions/                  # Chat History, Search, Grouping (Today/Yesterday/Week/Older)
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── sql/                       # SQL AI Studio, Collapsible SQL, Data Tables, FlChart Visualizer
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── documents/                 # Document Knowledge Base, Upload (PDF/DOCX), Vector Q&A Chat
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── profile/                   # User Profile, Theme Mode Selector, API Gateway Info, Logout
│   │   └── presentation/
│   └── home/                      # Shell with Bottom Navigation (Chat, SQL, Documents, Profile)
│       └── presentation/
└── shared/
    └── widgets/                   # AppButton, AppTextField, BrandHeader, Error views
```

---

## 🚀 Running the App

### 1. Android Emulator (Default Local Backend)
```bash
cd flutter_app
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8001/ntalk/api/v1
```

### 2. iOS Simulator (Default Local Backend)
```bash
cd flutter_app
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8001/ntalk/api/v1
```

### 3. Production / Cloud Deployed Backend
```bash
flutter run --release --dart-define=API_BASE_URL=https://your-domain.com/ntalk/api/v1
```

---

## 🔒 Security & Persistence
- **Tokens**: Stored in `flutter_secure_storage` using EncryptedSharedPreferences on Android and Keychain on iOS.
- **Auto Refresh**: On receiving `401 Unauthorized`, `AuthInterceptor` requests a new access token via `POST /auth/refresh` using the stored refresh token, and replays the original failed requests.
- **Theming**: User theme preferences (System / Light / Dark) persist across app restarts using `SharedPreferences`.
