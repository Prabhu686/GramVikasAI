<<<<<<< HEAD
# GramVikas AI — Rural Manufacturing ERP Platform

> **ISAI Innovex 2026 · Problem Statement CS-05 · Company: Kottravai**

An AI-powered ERP platform for rural artisan clusters — managing artisans, materials, production, quality, payments and marketplace across multiple manufacturing industries (Bamboo & Cane, Handloom & Textiles, Pottery & Clay and more).

---

## Architecture

| Layer | Stack |
|-------|-------|
| Frontend | React 18 + Vite + Tailwind CSS + React Router + Recharts |
| Backend | Node.js + Express.js + Mongoose + JWT |
| Database | MongoDB (Atlas in production) |
| AI Engine | Python + FastAPI + Scikit-learn + OpenCV |

---

## Login Accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@gramvikas.ai | Admin@123 |
| Manager – Bamboo | manager@gramvikas.ai | Manager@123 |
| Manager – Handloom | manager2@gramvikas.ai | Manager@123 |
| Manager – Pottery | manager3@gramvikas.ai | Manager@123 |
| Supervisor | supervisor@gramvikas.ai | Super@123 |
| Artisan | artisan@gramvikas.ai | Artisan@123 |
| Customer | customer@gramvikas.ai | Customer@123 |

> **Change all passwords before any real-world use.**

---

## Local Development

### Prerequisites
- Node.js ≥ 18
- Python 3.11+
- MongoDB (local or Atlas)

### 1. Clone
```bash
git clone https://github.com/YOUR_USERNAME/gramvikas-ai.git
cd gramvikas-ai
```

### 2. Backend
```bash
cd backend
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
node utils/seed.js           # loads demo data
npm run dev                  # starts on :5000
```

### 3. AI Engine
```bash
cd ai-engine
cp .env.example .env         # fill in MONGO_URI
pip install -r requirements.txt
uvicorn main:app --port 8000 --reload
```

### 4. Frontend
```bash
cd frontend
cp .env.example .env         # leave VITE_API_URL empty for local proxy
npm install
npm run dev                  # starts on :5173
```

Open **http://localhost:5173** and log in.

---

## Deployment

### Frontend → Vercel

1. Import the `frontend/` folder (or root with `frontend` as the project root).
2. Framework: **Vite**.
3. Build command: `npm run build`
4. Output dir: `dist`
5. Add environment variable:
   ```
   VITE_API_URL = https://your-backend.onrender.com/api
   ```

### Backend → Render (Free Web Service)

1. Connect the repo, root dir = `backend/`.
2. Build command: `npm install`
3. Start command: `node server.js`
4. Add environment variables from `.env.example`.
5. After first deploy, run seed via Render Shell:
   ```
   node utils/seed.js
   ```

### AI Engine → Render (Free Web Service)

1. Root dir = `ai-engine/`
2. Build: `pip install -r requirements.txt`
3. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add `MONGO_URI` environment variable.

### Database → MongoDB Atlas (Free M0)

1. Create cluster at https://cloud.mongodb.com
2. Whitelist `0.0.0.0/0` (or specific IPs)
3. Copy connection string into `MONGO_URI` env vars for backend and AI engine.

---

## Modules

- Authentication & Role-Based Access (5 roles)
- Cluster Management (multi-cluster, data-isolated)
- Artisan Management & Skills
- Attendance Management
- Customer Management
- Order Management (full lifecycle)
- Supplier Management
- Raw Material & Inventory Management
- Procurement (Purchase Orders)
- Bill of Materials (BOM) + Shortage Calculator
- Production Planning & Task Assignment
- Quality Inspection
- Artisan Wage & Payment Management
- Product Marketplace (Customer-facing)
- Analytics Dashboard (role-specific, live data)
- AI Business Assistant (retrieval-based, MongoDB-grounded)
- Notifications
- Audit Logs

---

## Manufacturing Categories Supported

Bamboo & Cane Products · Handloom & Textiles · Pottery & Clay Products ·
Jute & Textile Bags · Wooden Handicrafts · Coir Products ·
Traditional Handicrafts · Custom Categories

Adding a new category requires zero code changes — create a cluster, add products, configure BOM.

---

*ISAI Innovex 2026 | CS-05 | Kottravai | GramVikas AI*
=======
# GramVikasAI
>>>>>>> 383b425831398c9792a70a3e028696331ce9277b
