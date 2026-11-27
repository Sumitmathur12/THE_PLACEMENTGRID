# 🎓 ThePlacementGrid — Full-Stack AI Placement & Interview Preparation Platform

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.19-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?logo=socket.io&logoColor=white)](https://socket.io/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An enterprise-ready, AI-driven placement preparation platform that combines **adaptive mock interviews, speech recognition, live webcam proctoring, real-time feedback streaming, RAG-grounded company question banks, resume scanning, and personalized career roadmaps**.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [System Architecture](#-system-architecture)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Performance & Scalability Highlights](#-performance--scalability-highlights)
- [Project Directory Structure](#-project-directory-structure)
- [Getting Started (Local Setup)](#-getting-started-local-setup)
  - [Prerequisites](#prerequisites)
  - [1. Clone Repository](#1-clone-repository)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
  - [4. Run in Development Mode](#4-run-in-development-mode)
- [Environment Variables Guide](#-environment-variables-guide)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Deployment Architecture](#-deployment-architecture)
- [Contributing & License](#-contributing--license)

---

## 🌟 Overview

Landing a tech job requires multidimensional preparation: technical problem solving, clear spoken communication, company-specific awareness, and strict interview discipline.

**ThePlacementGrid** simulates realistic interview environments by integrating:
1. **Intelligent Conversational AI**: Generates targeted role & company questions using an ultra-low-latency 3-tier cascade (`Groq Qwen-27B` $\rightarrow$ `Gemini 3.6 Flash` $\rightarrow$ `Offline Fallback`).
2. **Real-time WebSockets (`Socket.IO`)**: Streams token-by-token live interviewer acknowledgments while answers are spoken.
3. **In-Browser Computer Vision Proctor**: Real-time webcam monitoring at 30 FPS tracking candidate presence, tab switches, focus drops, and copy-paste events.
4. **RAG Vector Search**: MongoDB Atlas vector search powered by native 384-dimensional embeddings (`gemini-embedding-001` / `@xenova/transformers`).
5. **Speech Evaluation Engine**: Web Speech API integration that normalizes spoken technical jargon (`"use effect"` $\rightarrow$ `useEffect`, `"a sink"` $\rightarrow$ `async`) and calculates objective, honest math scores.

---

## 🏗 System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Vite + Tailwind CSS)"]
        UI["Web App Viewport"]
        Mic["Web Speech API (STT)"]
        Cam["Webcam Proctor (30 FPS)"]
        SockClient["Socket.IO Client (Dual-Transport)"]
    end

    subgraph Edge ["Routing & Proxy"]
        Vercel["Vercel SPA & API Rewrite (/api/*)"]
    end

    subgraph Backend ["Backend API (Node.js + Express)"]
        SecMid["Security Suite (HSTS, Rate Limit, NoSQL Sanitizer)"]
        RestAPI["REST Controllers (Auth, Interviews, Questions, Roadmaps)"]
        SockServer["Socket.IO Server (Live Streaming + Proctor Telemetry)"]
        LLM["AI Orchestrator (Groq Qwen-27B / Gemini / RAG)"]
        Embed["Embedding Engine (Gemini 384-dim / Xenova)"]
    end

    subgraph Data ["Databases & Cloud Providers"]
        Mongo[("MongoDB Atlas (Vector Search + 14 Compound Indexes)")]
        Supa["Supabase Auth"]
        IK["ImageKit (Resume Uploads)"]
    end

    UI --> Vercel
    Mic --> UI
    Cam --> SockClient
    SockClient -->|Direct wss:// / polling| SockServer
    Vercel -->|Proxy /api/*| SecMid
    SecMid --> RestAPI
    RestAPI --> LLM
    RestAPI --> Embed
    RestAPI --> Mongo
    RestAPI --> Supa
    RestAPI --> IK
    SockServer --> LLM
    Embed --> Mongo
```

---

## 🚀 Key Features

### 1. 🎙️ AI Mock Interviewer with Live Reactions
- **Targeted Roles & Levels**: Practice for Frontend, Backend, Full Stack, Data Science, DevOps, and more.
- **Dynamic Question Synthesis**: Synthesizes 5 focused questions (Technical, Behavioral, Situational) based on uploaded resume and target company context.
- **Live Streamed Reactions**: Uses `Socket.IO` to stream real-time feedback (`What`, `How`, `Why`) directly after answering.
- **Speech-to-Text Input**: Continuous speech capture with instant append mode (`Add More (Voice)`), preserving previous thoughts without accidental erasure.

### 2. 👁️ In-Browser Proctoring Subsystem
- **30 FPS Video Viewfinder**: Live webcam monitoring to mimic genuine proctored environments.
- **Integrity Score Meter (0–100%)**: Dynamically deducts integrity points on:
  - Tab switching / window minimization (`-15 pts`)
  - Application focus drop (`-15 pts`)
  - Clipboard copy/paste attempts (`-25 pts`)
  - Facial landmarks lost (`-10 pts`)
  - Multiple faces detected (`-20 pts`)
- **Real-Time Telemetry**: Broadcasts proctor alerts to the backend over WebSockets for auditing.

### 3. 🎯 Transparent & Honest Mathematical Scoring
- **No Hallucinated Scores**: Eliminates artificial inflated scores (no generic "75% Excellent").
- **Strict Point-Based Evaluation**: Questions are graded individually (0–10) with detailed breakdowns of strengths, missed concepts, and leetcode/architecture improvement steps.
- **Honest Cumulative Score**: Explicit mathematical conversion to percentage with 5 performance tiers:
  - `80 - 100%`: Strong Performance (Offer Ready)
  - `65 - 79%`: Good Effort (Minor Polish Needed)
  - `50 - 64%`: Average Performance (Gaps Identified)
  - `35 - 49%`: Below Bar (Targeted Practice Needed)
  - `0 - 34%`: Not Ready Yet (Foundational Study Required)

### 4. 📚 Company Intelligence & RAG Question Explorer
- **Tier-1 Tech Company Profiles**: Explore hiring patterns, round cutoffs, tech stacks, and real student interview experiences (Google, Amazon, Microsoft, Intuit, TCS, etc.).
- **Aptitude & Coding Practice Arena**: Topic-wise practice for Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Core CS with heuristic code verification.

### 5. 📄 Smart Resume Scanner
- Upload PDF / DOCX resumes (managed securely via ImageKit / Multer).
- In-depth ATS compliance score, missing skill detection, formatting evaluation, and custom interview recommendations.

### 6. 🗺️ Personalized Domain Roadmaps
- Milestone-based interactive roadmaps for Full-Stack, System Design, DevOps, Cloud, AI/ML, and Mobile development.

---

## 🛠 Tech Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS, Lucide React, Monaco Editor, React Markdown, Socket.IO Client |
| **Backend** | Node.js (ES Modules), Express.js 4, Socket.IO 4.8, Mongoose ODM 8 |
| **AI / LLMs** | Groq SDK (`qwen/qwen3.8-27b`), Google GenAI (`gemini-3.6-flash`, `gemini-embedding-001`), `@xenova/transformers` (`all-MiniLM-L6-v2`) |
| **Database & Caching** | MongoDB Atlas (Vector Search + Compound B-Tree Indexes), In-Memory TTL Cache (`node-cache`) |
| **Authentication** | Supabase Auth (JWT verification & session management) |
| **Storage & Media** | ImageKit, Multer, PDF-Parse, Mammoth |
| **Security & Quality** | `helmet` (HSTS, X-Frame-Options, noSniff), `express-mongo-sanitize`, `express-rate-limit`, Secure Log Masking |

---

## ⚡ Performance & Scalability Highlights

- **98.8% Latency Drop via TTL Caching**: High-frequency company profiles & role roadmaps are served from in-memory TTL cache (`X-Cache: HIT` in **`1.22 ms`** vs. `103.7 ms` cold DB read).
- **Sub-Millisecond Compound Index Execution**: MongoDB Atlas queries on User Leaderboard (`{ leaderboardOptIn: 1, weeklyScore: -1 }`) and DailyActivity (`{ userId: 1, date: -1 }`) execute in **`1 ms`** using B-Tree index scans (`IXSCAN`).
- **Fast AI Generation Latency**: Down from `4.2s` to **`1.17s`** (~72% latency drop) via Groq streaming and compact prompt architectures.
- **Native Vector Dimensionality**: Gemini embedding configured with `outputDimensionality: 384` for 100% vector compatibility with Xenova offline embeddings and MongoDB vector index schemas.
- **Multi-Tier Rate Limiting (`express-rate-limit`)**:
  - Strict AI/RAG Limiter: `12 requests / minute` (protects LLM & Tavily quotas; 13th request triggers HTTP 429)
  - General API Limiter: `120 requests / minute`
  - Authentication Limiter: `30 requests / 15 minutes`
- **Single Shared MediaStream Proctoring**: Front-facing webcam + microphone acquired once on session start (`640x480 @ 30 FPS`), preventing audio actions from killing or freezing video tracks.

---

## 📁 Project Directory Structure

```text
ThePlacementGrid/
├── backend/
│   ├── config/              # MongoDB connection & pool configurations
│   ├── middleware/          # Security headers, rate limiters, NoSQL sanitizers
│   ├── models/              # Mongoose schemas (User, Interview, Roadmap, Question)
│   ├── routes/              # Express API route handlers (auth, interviews, questions, etc.)
│   ├── services/            # AI orchestrator, embedding service, seed scripts, email cron
│   ├── socket.js            # Socket.IO connection handler & live streaming logic
│   ├── server.js            # Express app entrypoint & HTTP server
│   ├── package.json
│   └── .env.example         # Backend environment blueprint
│
├── frontend/
│   ├── public/              # Static assets and icons
│   ├── src/
│   │   ├── components/      # Reusable UI widgets & CameraProctor viewfinder
│   │   ├── pages/           # Route views (MockInterview, CompanyExplorer, ResumeScanner, etc.)
│   │   ├── supabaseClient.js# Supabase Auth client initialization
│   │   ├── App.jsx          # Router & global auth state
│   │   ├── main.jsx         # Vite entrypoint
│   │   └── index.css        # Tailwind styling & paper-design themes
│   ├── package.json
│   ├── vite.config.js       # Vite dev server proxy configuration
│   └── .env.example         # Frontend environment blueprint
│
├── vercel.json              # Production SPA routing & /api/* proxy rewrites
└── README.md                # Project documentation
```

---

## 💻 Getting Started (Local Setup)

Follow these steps to run the complete platform on your local machine.

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **MongoDB Atlas** account (or local MongoDB v6.0+)
- **API Keys**: Groq API Key, Google Gemini API Key, Supabase Project credentials

---

### 1. Clone Repository

```bash
git clone https://github.com/Sumitmathur12/THE_PLACEMENTGRID.git
cd THE_PLACEMENTGRID
```

---

### 2. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your `.env` configuration file:
   ```bash
   cp .env.example .env
   ```

4. Populate `backend/.env` with your credentials:
   ```env
   NODE_ENV=development
   PORT=5500
   CLIENT_URL=http://localhost:3000

   # Database
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.yourcluster.mongodb.net/placementgrid?retryWrites=true&w=majority

   # AI / LLMs
   GROQ_API_KEY=gsk_...
   GEMINI_API_KEY=AIzaSy...

   # Search
   TAVILY_API_KEY=tvly-...

   # Supabase Auth
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=eyJ...
   SUPABASE_JWT_SECRET=your-jwt-secret
   ```

---

### 3. Frontend Setup

1. Open a new terminal tab and navigate to `frontend`:
   ```bash
   cd ../frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your frontend `.env` configuration file:
   ```bash
   cp .env.example .env
   ```

4. Populate `frontend/.env`:
   ```env
   # Supabase Public Keys
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...

   # Socket.IO Backend URL
   # Leave empty in local dev — Vite proxy forwards /socket.io -> http://localhost:5500
   VITE_SOCKET_URL=
   ```

---

### 4. Run in Development Mode

1. **Start Backend Server**:
   ```bash
   # Inside /backend
   npm run dev
   ```
   *Expected Output:*
   ```text
   ==================================================
   THE_PlacementGRID Backend Running on Port 5500
   Mode: development
   Socket.io: live interviewer reaction enabled
   ==================================================
   Attempting connection to MongoDB at: mongodb+srv://user:****@cluster0...
   MongoDB Connected: cluster0-shard-00-01 [Pool: max 50 / min 10]
   ```

2. **Start Frontend Dev Server**:
   ```bash
   # Inside /frontend
   npm run dev
   ```
   *Expected Output:*
   ```text
   VITE v5.2.11  ready in 450 ms
   ➜  Local:   http://localhost:3000/
   ```

3. Open **`http://localhost:3000`** in your browser to start preparing!

---

## 🔐 Environment Variables Guide

### Frontend (`frontend/.env`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Yes | Supabase project API gateway endpoint |
| `VITE_SUPABASE_ANON_KEY` | Yes | Public Supabase anon key for client authentication |
| `VITE_SOCKET_URL` | Prod Only | Direct backend URL (`https://your-backend.onrender.com`) for WebSockets |

### Backend (`backend/.env`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (Default: `5500`, dynamic on cloud providers) |
| `NODE_ENV` | Yes | `development` or `production` |
| `CLIENT_URL` | Yes | Allowed frontend origin for CORS |
| `MONGODB_URI` | Yes | MongoDB connection string (passwords automatically masked in logs) |
| `GROQ_API_KEY` | Yes | Fast inference API key (`qwen/qwen3.8-27b`) |
| `GEMINI_API_KEY` | Yes | Google GenAI API key for LLM queries & embeddings (`gemini-embedding-001`) |
| `TAVILY_API_KEY` | Yes | Real-time web search key for company hiring insights |
| `SUPABASE_URL` | Yes | Supabase authentication domain |
| `SUPABASE_ANON_KEY` | Yes | Supabase public API key |
| `SUPABASE_JWT_SECRET` | Yes | Secret to decode and verify candidate user sessions |
| `IMAGEKIT_PUBLIC_KEY` | Optional| Cloud file hosting for resume documents |
| `IMAGEKIT_PRIVATE_KEY`| Optional| Cloud file hosting secret |
| `IMAGEKIT_URL_ENDPOINT`| Optional| ImageKit endpoint URL |

---

## 🧪 Testing & Quality Assurance

- **Build Check**:
  ```bash
  cd frontend
  npm run build
  ```
  Generates production static chunks with 0 errors.

- **Security Smoke Test**:
  Simulate rate limit exhaustion or NoSQL injection payload (`{"$gt": ""}`) — verified that requests are sanitized or rejected with HTTP 429 / 400.

- **Proctor Integrity Test**:
  Use the built-in demo buttons in `CameraProctor` (`Simulate No Face`, `Simulate Multi-Face`) to verify immediate score deduction and alert telemetry.

---

## 🌐 Deployment Architecture

- **Frontend**: Hosted on **Vercel** with single-page application fallback rules configured in `vercel.json`.
- **Backend**: Hosted on **Render** (Node.js web service).
- **REST Routing**: Handled seamlessly via Vercel proxy rewrite:
  ```json
  { "src": "/api/(.*)", "dest": "https://the-placementgrid.onrender.com/api/$1" }
  ```
- **Socket.IO Real-Time Stream**: Connects directly from the browser to the Render backend, bypassing serverless HTTP timeout and WebSocket upgrade limitations.

---

## 📜 Contributing & License

Contributions are welcome! Please feel free to submit a pull request or open an issue if you encounter bugs or want to propose new features.

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<p align="center">
  Built with ❤️ for students, candidates, and job seekers aiming for top-tier software engineering roles.
</p>
