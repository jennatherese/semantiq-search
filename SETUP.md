# 🚀 Setup Guide for Judges & Developers

This guide will help you run SemantiQ locally in under 10 minutes.

---

## ⚡ Quick Start (TL;DR)
```bash
# Clone repo
git clone https://github.com/YOUR_USERNAME/semantiq-search.git
cd semantiq-search

# Install dependencies (3 terminals)
cd backend && npm install
cd ../ai-service && pip install -r requirements.txt
cd ../frontend && npm install

# Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env with your MongoDB URI

# Run (3 terminals)
cd ai-service && python app.py        # Terminal 1
cd backend && node server.js          # Terminal 2
cd frontend && npm run dev            # Terminal 3

# Open http://localhost:5173
```

---

## 📋 Prerequisites

### Required Software

| Software | Version | Download Link |
|----------|---------|---------------|
| Node.js | 18.x or higher | [nodejs.org](https://nodejs.org/) |
| Python | 3.10 or higher | [python.org](https://www.python.org/) |
| npm | 9.x or higher | Comes with Node.js |
| Git | Latest | [git-scm.com](https://git-scm.com/) |

### MongoDB Atlas Account

1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up for free account
3. Create a free M0 cluster (no credit card required)
4. Get your connection string

---

## 📥 Step 1: Clone Repository
```bash
git clone https://github.com/YOUR_USERNAME/semantiq-search.git
cd semantiq-search
```

**Project structure:**
```
semantiq-search/
├── backend/           # Node.js API server
├── ai-service/        # Python embedding service
├── frontend/          # React UI
├── README.md
├── ARCHITECTURE.md
├── API.md
└── SETUP.md
```

---

## 🔧 Step 2: Backend Setup

### 2.1 Install Dependencies
```bash
cd backend
npm install
```

This installs:
- Express.js (API server)
- Mongoose (MongoDB ODM)
- Multer (file uploads)
- Axios (HTTP client)
- Dotenv (environment variables)

### 2.2 Configure Environment

Create `.env` file:
```bash
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster.mongodb.net/semantic_search?retryWrites=true&w=majority
AI_SERVICE_URL=http://localhost:5001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

**Replace `USERNAME:PASSWORD@cluster`** with your MongoDB Atlas credentials!

### 2.3 Test Connection
```bash
node -e "require('dotenv').config(); const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI).then(() => console.log('✅ Connected!')).catch(err => console.error('❌ Error:', err.message));"
```

You should see: `✅ Connected!`

---

## 🤖 Step 3: AI Service Setup

### 3.1 Create Virtual Environment
```bash
cd ../ai-service

# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

You'll see `(venv)` in your terminal prompt.

### 3.2 Install Dependencies
```bash
pip install -r requirements.txt
```

This installs:
- Flask (API server)
- Sentence Transformers (embeddings)
- Transformers + PyTorch (CLIP)
- PyPDF2 (PDF processing)
- Pandas (CSV processing)

**Note:** This takes 5-10 minutes and downloads ~500MB of models.

### 3.3 Configure Environment

Create `.env` file:
```bash
cp .env.example .env
```

Edit `ai-service/.env`:
```env
FLASK_PORT=5001
MODEL_NAME=sentence-transformers/all-MiniLM-L6-v2
```

### 3.4 Test AI Service
```bash
python app.py
```

You should see:
```
Loading model: sentence-transformers/all-MiniLM-L6-v2
Model loaded successfully!
 * Running on http://127.0.0.1:5001
```

**First run downloads 80MB model** - be patient!

---

## ⚛️ Step 4: Frontend Setup

### 4.1 Install Dependencies

Open a new terminal:
```bash
cd frontend
npm install
```

This installs:
- React 18
- Vite (build tool)
- Tailwind CSS (styling)
- Axios (API client)
- Recharts (analytics charts)
- Lucide React (icons)

### 4.2 Configure Environment (Optional)

Frontend uses backend at `http://localhost:5000` by default.

To change, edit `frontend/src/services/api.js`:
```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

### 4.3 Start Development Server
```bash
npm run dev
```

You should see:
```
  VITE v5.0.0  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

## 🚀 Step 5: Run All Services

You need **3 terminal windows**:

### Terminal 1: AI Service
```bash
cd ai-service
venv\Scripts\activate  # Windows
source venv/bin/activate  # macOS/Linux
python app.py
```

**Expected output:**
```
 * Running on http://127.0.0.1:5001
```

### Terminal 2: Backend
```bash
cd backend
node server.js
```

**Expected output:**
```
Server running on port 5000
MongoDB connected successfully
```

### Terminal 3: Frontend
```bash
cd frontend
npm run dev
```

**Expected output:**
```
➜  Local:   http://localhost:5173/
```

---

## ✅ Step 6: Verify Setup

### 6.1 Open Browser

Go to: **http://localhost:5173**

You should see the SemantiQ homepage with search bar.

### 6.2 Test Search

1. Type: **"machine learning"**
2. Click **Search**
3. You should see results (if database has documents)

### 6.3 Upload Test Document

1. Click **Upload** tab
2. Create a text file `test.txt`:
```
   Machine learning is a subset of artificial intelligence that enables 
   systems to learn and improve from experience without being explicitly programmed.
```
3. Drag and drop into upload area
4. Wait for "Upload successful!"
5. Go back to **Search** tab
6. Search: **"artificial intelligence"**
7. Your uploaded document should appear!

---

## 🗄️ Step 7: Seed Database (Optional)

To populate with 97 research papers:
```bash
cd backend
npm install xml2js  # Required for arXiv import
node importArxiv.js
```

**This takes 5-10 minutes** and adds real papers from arXiv!

---

## 🐛 Troubleshooting

### Problem: "MongoDB connection failed"

**Solution:**
1. Check your `.env` file has correct URI
2. Go to MongoDB Atlas → Network Access
3. Click "Add IP Address" → "Allow access from anywhere" (0.0.0.0/0)
4. Wait 2 minutes for changes to apply

### Problem: "AI Service not responding"

**Solution:**
1. Make sure virtual environment is activated: `(venv)` in prompt
2. Check if running on port 5001: `netstat -ano | findstr :5001`
3. Kill any process using port 5001
4. Restart: `python app.py`

### Problem: "Module not found" in Python

**Solution:**
```bash
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

### Problem: "Port already in use"

**Solution:**

**Windows:**
```bash
# Find process on port 5000
netstat -ano | findstr :5000
# Kill process (replace PID)
taskkill /PID <PID> /F
```

**macOS/Linux:**
```bash
# Find and kill process
lsof -ti:5000 | xargs kill -9
```

### Problem: "React app not loading"

**Solution:**
1. Clear browser cache (Ctrl+Shift+R)
2. Delete `frontend/node_modules` and reinstall:
```bash
   rm -rf node_modules package-lock.json
   npm install
```

---

## 🔒 Security Notes for Judges

### Current Security (MVP)

- ✅ Environment variables for secrets
- ✅ CORS enabled for localhost only
- ✅ Basic input validation
- ✅ MongoDB connection encryption

### Not Implemented (Production would need)

- ❌ User authentication
- ❌ Rate limiting
- ❌ API key validation
- ❌ HTTPS enforcement

**This is acceptable for a hackathon demo!**

---

## 🌐 Production Deployment (Optional)

### Quick Deploy Options

**Frontend (Vercel):**
```bash
cd frontend
npm run build
npx vercel --prod
```

**Backend (Heroku):**
```bash
cd backend
heroku create semantiq-api
git push heroku main
```

**AI Service (Google Cloud Run):**
```bash
cd ai-service
gcloud run deploy semantiq-ai --source .
```

See full deployment guide in `DEPLOYMENT.md` (if you create one).

---

## 📞 Support

If you encounter issues:

1. Check [GitHub Issues](https://github.com/YOUR_USERNAME/semantiq-search/issues)
2. Review error logs in terminal
3. Verify all 3 services are running
4. Check MongoDB Atlas connection

---

## ⚙️ Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Example | Description |
|----------|---------|-------------|
| `PORT` | `5000` | API server port |
| `MONGODB_URI` | `mongodb+srv://...` | MongoDB connection string |
| `AI_SERVICE_URL` | `http://localhost:5001` | AI service endpoint |
| `NODE_ENV` | `development` | Environment mode |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | CORS allowed origins |

### AI Service (`ai-service/.env`)

| Variable | Example | Description |
|----------|---------|-------------|
| `FLASK_PORT` | `5001` | Flask server port |
| `MODEL_NAME` | `sentence-transformers/all-MiniLM-L6-v2` | Embedding model |

---

## 🎯 Next Steps

After setup is complete:

1. ✅ Test all features (search, upload, analytics)
2. ✅ Upload some documents
3. ✅ Try different search queries
4. ✅ Adjust semantic/keyword slider
5. ✅ Review code architecture
6. ✅ Check API documentation

**You're ready to evaluate SemantiQ!** 🚀