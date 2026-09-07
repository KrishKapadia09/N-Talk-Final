# 🚀 n-Talk: Enterprise Full-Stack AI Platform

<div align="center">

![FastAPI](https://img.shields.io/badge/FastAPI-0.135-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7.0-646C9F?style=for-the-badge&logo=vite&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-3.x-02569B?style=for-the-badge&logo=flutter&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**An enterprise-grade, multi-platform conversational AI system featuring Document RAG, OCR Ingestion, Natural Language to SQL generation, Admin Governance, and interactive Analytics.**

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Repository Structure](#-repository-structure)
- [Prerequisites](#-prerequisites)
- [Quick Start: Docker Compose](#-quick-start-docker-compose)
- [Manual Local Development](#-manual-local-development)
  - [1. Backend Setup (FastAPI)](#1-backend-setup-fastapi)
  - [2. Frontend Setup (React + Vite)](#2-frontend-setup-react--vite)
  - [3. Mobile Setup (Flutter)](#3-mobile-setup-flutter)
- [Default Development Credentials](#-default-development-credentials)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)

---

## 💡 Overview

**n-Talk** is an all-in-one conversational intelligence platform designed for enterprise data workflows. It bridges the gap between unstructured documents, relational enterprise databases, and end users through high-accuracy LLMs, vector search, and strict security boundaries.

Users can converse directly with documents (PDFs, Word docs, scanned files via OCR), query complex SQL databases using plain English with automated visualization charts, and interact across both a responsive modern web dashboard and a cross-platform Flutter mobile app.

---

## ✨ Key Features

- 📄 **Advanced Document RAG (Retrieval-Augmented Generation)**:
  - Chunking with smart overlap, semantic search via `nomic-embed-text` and `pgvector`.
  - Ingestion of PDF, DOCX, and TXT files.
  - Optical Character Recognition (OCR) powered by Tesseract for scanned PDFs and images.
- 📊 **Natural Language to SQL (NL-to-SQL)**:
  - Generates optimized SQL queries against connected enterprise databases.
  - Built-in SQL safety validations, execution timeouts, and read-only transaction limits.
  - Automatic chart configuration generation (rendered with Recharts on web).
- 💬 **Contextual Chat & Memory**:
  - Multi-turn conversation history with session management.
  - Customizable system prompt templates per client and workspace.
- 🔐 **Enterprise Security & Governance**:
  - Role-Based Access Control (Admins, Internal Users, API Clients).
  - JWT authentication with idle session timeouts and token refresh queues.
  - Fernet encryption for external database credentials at rest.
- 📱 **Multi-Platform Client Suite**:
  - **Web Client**: React 19, Tailwind CSS, Lucide icons, Redux Toolkit state management.
  - **Mobile Client**: Flutter application supporting Android, iOS, and Mobile Web with Riverpod 2.x and secure token storage.

---

## 🏗️ System Architecture

```text
                       ┌────────────────────────────────────────────────────────┐
                       │                   Client Layer                         │
                       │   React 19 Web App (Vite)    Flutter Mobile (Dio/Riverpod) │
                       └─────────────────────────┬──────────────────────────────┘
                                                 │ HTTPS / REST / SSE
                                                 ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                FastAPI Backend Service (Port 8001)                                │
│                                                                                                  │
│  ┌─────────────────────────┐  ┌─────────────────────────┐  ┌──────────────────────────────────┐  │
│  │   Auth & RBAC Middleware│  │  Document RAG & OCR     │  │   Text-to-SQL & Visualization    │  │
│  │  (JWT + Idle Sessions)  │  │  (Tesseract + Chunking) │  │  (Schema Inspection + Validator) │  │
│  └─────────────────────────┘  └─────────────────────────┘  └──────────────────────────────────┘  │
└──────────────┬─────────────────────────────┬─────────────────────────────────┬───────────────────┘
               │                             │                                 │
               ▼                             ▼                                 ▼
┌─────────────────────────────┐┌─────────────────────────────┐┌───────────────────────────────────┐
│ PostgreSQL 16 + pgvector   ││     Ollama LLM Engine       ││      External Databases           │
│ - Embeddings (768-dim)      ││ - Qwen 2.5 / DeepSeek / OSS ││ (Target SQL databases connected   │
│ - Chat & Conversation State ││ - nomic-embed-text          ││  with encrypted credentials)      │
│ - Users, Clients, Prompts   ││                             ││                                   │
└─────────────────────────────┘└─────────────────────────────┘└───────────────────────────────────┘
```

---

## 📁 Repository Structure

```text
chatbot/
├── backend/                      # Python FastAPI application
│   ├── app/                      # Core application source code
│   │   ├── api/v1/               # API routes (auth, chat, documents, sql, admin)
│   │   ├── core/                 # App configuration, security, database session
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── schemas/              # Pydantic validation schemas
│   │   └── services/             # Business logic (RAG, SQL, OCR, auth, encryption)
│   ├── data/                     # Local storage (documents, vector_store - gitignored)
│   ├── scripts/                  # DB migrations, benchmark, and maintenance utilities
│   ├── tests/                    # Backend test suite (pytest)
│   ├── .env.example              # Environment variables template
│   ├── Dockerfile                # Backend containerization
│   └── requirements.txt          # Python dependencies
│
├── frontend/                     # React 19 + Vite web application
│   ├── src/                      # React source code (components, pages, store, hooks)
│   ├── public/                   # Static public assets
│   ├── .env.example              # Frontend environment variables template
│   ├── Dockerfile                # Frontend multi-stage containerization
│   └── package.json              # Node.js dependencies
│
├── mobile_app/                   # Cross-platform client workspace
│   └── flutter_app/              # Flutter mobile project
│       ├── lib/                  # Dart source (Riverpod, Dio, GoRouter, features)
│       ├── android/              # Native Android wrapper
│       ├── pubspec.yaml          # Flutter dependencies
│       └── README.md             # Mobile-specific setup documentation
│
├── docker-compose.yml            # Multi-container orchestration (DB, Ollama, Backend, Frontend)
├── run.bat                       # Windows unified development launcher
├── .gitignore                    # Comprehensive multi-stack ignore configuration
├── .gitattributes                # Consistent line-ending normalization
└── README.md                     # Root project documentation
```

---

## ⚙️ Prerequisites

- **Docker & Docker Compose** (recommended for quickest setup) OR:
  - **Python**: 3.10 or 3.11
  - **Node.js**: 18+ (Node 20+ recommended)
  - **PostgreSQL**: 16 with the [pgvector](https://github.com/pgvector/pgvector) extension
  - **Ollama**: Running locally or remotely
  - **Flutter SDK**: 3.24+ (only if developing the mobile app)
  - **Tesseract OCR**: Optional, required for scanned PDF extraction

---

## 🐳 Quick Start: Docker Compose

The easiest way to run the entire n-Talk stack (PostgreSQL + pgvector, Ollama, Backend, and Frontend) is via Docker Compose:

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd chatbot
   ```

2. **Configure backend environment:**
   ```bash
   cp backend/.env.example backend/.env
   ```
   *Edit `backend/.env` with your desired configuration (e.g. database credentials, Ollama endpoint).*

3. **Start all services:**
   ```bash
   docker compose up --build -d
   ```

4. **Verify running containers:**
   - **Frontend**: [http://localhost:5173](http://localhost:5173)
   - **Backend API Docs**: [http://localhost:8001/docs](http://localhost:8001/docs)
   - **Ollama Service**: [http://localhost:11434](http://localhost:11434)
   - **Database**: `localhost:5432`

5. **Initialize Admin User:**
   ```bash
   docker compose exec backend python create_admin.py
   ```

---

## 💻 Manual Local Development

If you prefer running services directly on your host machine:

### 1. Backend Setup (FastAPI)

```bash
cd backend

# 1. Create and activate a virtual environment
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Create .env configuration
cp .env.example .env
# Open .env and adjust DATABASE_URL, OLLAMA_BASE_URL, JWT_SECRET, etc.

# 4. Run database migrations
python run_migrations.py

# 5. Create the default admin account
python create_admin.py

# 6. Start the development server
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

### 2. Frontend Setup (React + Vite)

```bash
cd frontend

# 1. Install Node.js dependencies
npm install

# 2. Set up environment configuration (defaults to /ntalk API prefix)
cp .env.example .env.development

# 3. Start development server
npm run dev
```
The web dashboard will be available at [http://localhost:5173](http://localhost:5173).

### 3. Mobile Setup (Flutter)

```bash
cd mobile_app/flutter_app

# 1. Install Flutter dependencies
flutter pub get

# 2. Run on connected Android device / emulator
flutter run

# Or build native release APK
flutter build apk --release --no-tree-shake-icons
```
*For detailed mobile app architecture and configuration, see [mobile_app/flutter_app/README.md](mobile_app/flutter_app/README.md).*

### Windows Unified Launcher

On Windows, you can use the included `run.bat` script to launch services in separate terminal windows:
```cmd
run.bat all          :: Starts both Backend and Frontend
run.bat backend      :: Starts FastAPI backend only
run.bat frontend     :: Starts React frontend only
run.bat android      :: Starts Flutter mobile app on Android
run.bat build-apk    :: Builds production Android APK
```

---

## 🔑 Default Development Credentials

When you run `python create_admin.py`, the following development administrator is seeded:

| Field | Value |
| :--- | :--- |
| **Email** | `admin@example.com` |
| **Password** | `admin123` |
| **Role** | `admin` (System Administrator) |

> ⚠️ **Important**: Always change this password or create dedicated admin credentials in production!

---

## 🔒 Environment Variables

Key environment variables in `backend/.env` (see [backend/.env.example](backend/.env.example) for full list):

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | Async PostgreSQL connection string | `postgresql+asyncpg://postgres:postgres@localhost:5432/ntalk` |
| `OLLAMA_BASE_URL` | Base URL for the Ollama inference server | `http://localhost:11434` |
| `OLLAMA_MODEL_NAME` | LLM model name to invoke | `qwen2.5:7b-instruct` |
| `EMBEDDING_MODEL_NAME` | Vector embedding model | `nomic-embed-text` |
| `JWT_SECRET` | Secret key for signing authentication tokens | *Generate strong random 64-char string* |
| `ENCRYPTION_KEY` | Fernet key for encrypting client DB credentials | *Generate via cryptography.fernet* |
| `ENABLE_OCR` | Enable OCR for scanned documents | `true` |
| `TESSERACT_PATH` | Path to tesseract binary (optional) | *Auto-detected if unset* |

---

## 📖 API Documentation

Once the backend is running, interactive OpenAPI documentation is automatically available:
- **Swagger UI**: [http://localhost:8001/docs](http://localhost:8001/docs)
- **ReDoc**: [http://localhost:8001/redoc](http://localhost:8001/redoc)

---

## 📄 License

This project is licensed under the terms specified by your organization.
