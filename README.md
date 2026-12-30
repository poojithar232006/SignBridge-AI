# SignBridge AI

**Breaking Communication Barriers, One Sign at a Time.**

Multilingual Indian Sign Language (ISL) Recognition and Speech Conversion Platform built with React, browser-side MediaPipe, Django REST Framework, JWT authentication, MySQL/PostgreSQL, and TensorFlow/Keras (`BiLSTM` primary model + `CNN-LSTM` and `GRU` comparison models).

---

## Project Structure

- `src/` — React + TypeScript frontend with browser MediaPipe landmark extraction (`@mediapipe/tasks-vision`)
- `backend/` — Separately runnable Django REST Framework API (`accounts`, `vocabulary`, `recognition`, `translation`, `history`)
- `ml/` — TensorFlow/Keras models (`bilstm`, `cnn_lstm`, `gru`), OpenCV/MediaPipe extraction, dataset validator, training, evaluation, and Colab notebook
- `docs/` — Architecture, ISL datasets, training guide, API reference, and deployment guide
- `tests/` — ML and frontend unit tests (plus Django `tests.py` inside `backend/`)

---

## Windows 10/11 & VS Code Step-by-Step Setup (PowerShell)

### 1. Required Software Installation
Install on Windows:
- **Node.js 20+ LTS** (includes `npm`)
- **Python 3.10 or 3.11** (check **"Add Python to PATH"** during installation)
- **MySQL Server 8.0** (or PostgreSQL 15+)
- **Git** and **Visual Studio Code**

### 2. Open the Project in VS Code
```powershell
git clone <your-repo-url> signbridge-ai
cd signbridge-ai
code .
```

### 3. Install Frontend Dependencies (Terminal 1)
```powershell
npm install
```

### 4. Create a Python Virtual Environment (Terminal 2)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
*(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` first.)*

### 5. Install Django & ML Dependencies (Terminal 2)
```powershell
pip install --upgrade pip
pip install -r backend\requirements.txt
pip install -r ml\requirements.txt
```

### 6. Configure MySQL Database
Open MySQL Command Line Client or MySQL Workbench and run:
```sql
CREATE DATABASE signbridge_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'signbridge_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON signbridge_ai.* TO 'signbridge_user'@'localhost';
FLUSH PRIVILEGES;
```

### 7. Set Up Environment Variables
Copy `.env.example` to `.env` and fill in your local values (never commit `.env`):
```powershell
Copy-Item .env.example .env
```
Set:
- `VITE_API_BASE_URL="http://127.0.0.1:8000/api"`
- `DJANGO_SECRET_KEY` (generate a random string)
- `DB_ENGINE="mysql"` (or `"postgresql"`)
- `DB_NAME="signbridge_ai"`, `DB_USER="signbridge_user"`, `DB_PASSWORD="your_strong_password"`

### 8. Run Django Database Migrations & Seed Verified ISL Metadata (Terminal 2)
```powershell
cd backend
python manage.py migrate
python manage.py seed_verified_isl
```

### 9. Create a Django Administrator Account (Terminal 2)
```powershell
python manage.py createsuperuser
```

### 10. Download Authentic ISL Datasets
- **INCLUDE (Open Research):** Download from https://zenodo.org/record/4010759 and extract into `ml\datasets\INCLUDE\` (organized as `<label>\<signer>_<clip>.mp4`).
- **FDMSE-ISL (Restricted):** Request official research access at https://cs.rkmvu.ac.in/~isl/dataset.html.
- **Continuous ISL Fingerspelling:** https://huggingface.co/datasets/kirandevraj/ISL-Fingerspelling.

### 11. Preprocess Videos into 30-Frame Landmark Sequences (Terminal 3)
From the project root with `.venv` active:
```powershell
python -m ml.preprocessing.preprocess --dataset-root ml\datasets\INCLUDE --output-dir ml\artifacts --version include-1.0
```

### 12. Train & Fairly Evaluate BiLSTM, CNN-LSTM, and GRU (Terminal 3)
*(Or upload `ml/notebooks/SignBridge_AI_Colab_Training.ipynb` to Google Colab for GPU training.)*
```powershell
python -m ml.training.train --architecture all --artifacts-dir ml\artifacts --epochs 60
python -m ml.evaluation.evaluate --artifacts-dir ml\artifacts --threshold 0.65
```

### 13. Start the Django Backend Server (Terminal 2)
```powershell
cd backend
python manage.py runserver 127.0.0.1:8000
```

### 14. Start the React Frontend (Terminal 1)
```powershell
npm run dev
```
Open `http://localhost:3000` in Chrome or Edge.

### 15–17. Testing Camera, Speech, and Complete System
- **Camera & MediaPipe:** Open **Sign to Speech**, click **Start Camera**, allow browser camera permission, verify hand landmarks appear, and click **Capture Sign**.
- **Speech Output & Input:** Select any of the 10 Indian languages and test **Play / Pause / Resume / Stop / Replay**, or test microphone dictation on **Speech to Sign**.
- **Automated Tests:**
```powershell
# Django tests (using sqlite3 for isolated test runner or MySQL test DB)
cd backend
$env:DB_ENGINE="sqlite3"; python manage.py test

# ML unit tests
cd ..
python -m unittest discover -s tests -p "test_*.py"
```

---

## Troubleshooting
- **Camera unavailable:** Close other video apps (Zoom/Teams) and use `http://localhost:3000` or HTTPS (browsers block `getUserMedia` on non-localhost HTTP).
- **Missing OS voice for an Indian language:** Install the Windows Speech language pack under *Settings → Time & language → Speech*, or let Django `gTTS` generate audio when the backend is running.
- **"ISL Model Not Configured":** Ensure `ml/artifacts/bilstm_best.keras` and `ml/artifacts/labels.json` exist after running Step 12.

---

## Practical Deployment Overview
- **Frontend:** Host `npm run build` (`dist/`) on Vercel / Netlify / Cloudflare Pages with HTTPS and `VITE_API_BASE_URL` pointing to your backend.
- **Django Backend + Inference:** Host on a container/VM with >= 2 GB RAM (free sleeping tiers with 512 MB RAM cannot reliably hold TensorFlow weights in memory).
- **Database:** Managed MySQL 8.0 or PostgreSQL.
- **Training:** Local GPU or Google Colab (never train models on production web servers).
