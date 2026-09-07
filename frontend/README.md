# n-Talk Web Application

The official web frontend for the **n-Talk Enterprise AI Platform**, built with React 19, Vite, Tailwind CSS, and Redux Toolkit.

---

## 🛠️ Technology Stack

- **Framework**: React 19 + Vite 7
- **Routing**: React Router DOM (v7)
- **State Management**: Redux Toolkit
- **Styling**: Tailwind CSS 4 + Lucide React Icons
- **Data Visualization**: Recharts
- **Content Rendering**: React Markdown + remark-gfm

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- npm or pnpm

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment:
   ```bash
   cp .env.example .env.development
   ```
   Adjust API base paths if running outside standard defaults.

3. Start development server:
   ```bash
   npm run dev
   ```
   The application will run on [http://localhost:5173](http://localhost:5173).

---

## 📦 Production Build

To build the optimized static production bundle:
```bash
npm run build
```
The output will be placed in the `dist/` directory.

To preview the production build locally:
```bash
npm run preview
```

---

## 🌐 Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_DEPLOYMENT_BASE_PATH` | Deployment subpath | `/ntalk` |
| `VITE_BASE_PATH` | Base path for router | `/ntalk/` |
| `VITE_API_PREFIX` | Prefix for API requests | `/ntalk/api` |
| `VITE_API_URL` | Full prefix including API version | `/ntalk/api/v1` |
