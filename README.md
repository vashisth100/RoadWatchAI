# 🛣️ RoadWatch AI — Smart Road Intelligence System

> AI-powered pothole and crack detection with live map visualization, risk scoring, and accountability tracking.

---

## 🏗️ Architecture

```
Browser (React + Vite)
    │  REST /api/*
    ▼
Node.js / Express  ──── MongoDB (reports, stats)
    │  POST /detect
    ▼
Python / FastAPI  ──── YOLOv8 (mock or real)
```

---

## 📁 Project Structure

```
roadwatch/
├── frontend/           # React + Vite + Framer Motion
│   ├── src/
│   │   ├── App.jsx     # Full single-file app (map, upload, dashboard)
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── backend/            # Node.js + Express + Mongoose
│   └── src/
│       ├── server.js   # All routes in one file
│       └── seed.js     # Demo data seeder
│
├── ai-service/         # Python FastAPI detection microservice
│   ├── main.py
│   └── requirements.txt
│
└── .env.example        # All env variables documented
```

---

## ⚡ Quick Start (5 minutes)

### Prerequisites
- Node.js ≥ 18
- Python ≥ 3.9
- MongoDB (local or Atlas free tier)

---

### 1. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

### 2. Backend

```bash
cd backend
npm install

# Create .env file
cp ../.env.example .env
# Edit .env with your MongoDB URI

npm run dev
# → http://localhost:3001

# Optional: seed demo data
node src/seed.js
```

---

### 3. AI Microservice

```bash
cd ai-service
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

pip install -r requirements.txt
python main.py
# → http://localhost:8000
# → Swagger docs at http://localhost:8000/docs
```

---

### Enable Real YOLOv8 (optional)

```bash
pip install ultralytics torch torchvision
```

Then in `ai-service/main.py`, uncomment the `try_real_detection` function body.

You can fine-tune on pothole datasets:
- [Pothole Detection Dataset (Roboflow)](https://universe.roboflow.com/pothole-detection)
- [Road Damage Dataset (CRDDC)](https://github.com/sekilab/RoadDamageDetector)

---

## 🔌 API Reference

| Method | Endpoint                       | Description                      |
|--------|-------------------------------|----------------------------------|
| GET    | `/api/reports`                | List reports (filter by severity/status) |
| POST   | `/api/reports`                | Create report (multipart/form-data) |
| GET    | `/api/reports/:id`            | Get single report                |
| PATCH  | `/api/reports/:id/status`     | Update status                    |
| GET    | `/api/stats`                  | Dashboard stats                  |
| GET    | `/api/top-dangerous`          | Top 10 high-risk spots           |
| POST   | `/detect` *(AI service)*      | Run damage detection on image    |

---

## 📊 Risk Score Formula

```
Risk Score = (severity_weight × 0.6) + (frequency_score × 0.3) + (recency_factor × 0.1)

severity_weight:  low=20, medium=55, high=88
frequency_score:  count of nearby reports (0–100)
recency_factor:   decays over 30 days (newer = higher risk)

0–30  → Low Risk   🟢
31–70 → Medium     🟡
71–100→ High Risk  🔴
```

---

## 🎨 UI Features

| Feature | Description |
|---------|-------------|
| SVG Live Map | Real-time incident map (no API key needed) |
| Drag-and-drop Upload | Image upload with live preview |
| AI Analysis | Mock YOLOv8 with bounding box overlay on canvas |
| Dashboard | Area chart, pie chart, risk leaderboard |
| Status Updates | Click any report → update Reported/In Progress/Resolved |
| Toast Notifications | Confirmation on report submission |

---

## 🧠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, Framer Motion, Recharts |
| Styling | Inline CSS (dark glassmorphism theme) |
| Backend | Node.js, Express 4, Mongoose |
| Database | MongoDB |
| AI Service | Python 3.9+, FastAPI, (YOLOv8 optional) |
| Maps | Custom SVG (no API key) |

---

## 🚀 Deploy

**Render (free tier):**
- Backend: New Web Service → Node → `npm start`
- AI Service: New Web Service → Python → `python main.py`
- Frontend: New Static Site → `npm run build` → `dist/`

**MongoDB:** Use [MongoDB Atlas](https://www.mongodb.com/atlas) free M0 cluster.

---

## 📸 Demo Walkthrough

1. Open http://localhost:5173
2. Click **📍 Map** → see 8 pre-loaded incidents on the SVG map
3. Click any colored dot → see details, update status
4. Click **📸 Report** → drag in any road photo → click "Analyze Damage"
5. Wait 2s → see bounding boxes drawn on canvas by AI
6. Click "Submit Report" → new pin appears on map instantly
7. Click **📊 Analytics** → view trend charts, filters, danger zones

---

*Built for hackathon demo. Production deployment would add auth, real YOLO weights, and Google Maps integration.*
