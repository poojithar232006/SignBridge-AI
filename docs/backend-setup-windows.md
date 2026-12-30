# Stage 2: Running the Django REST Backend Locally (Windows PowerShell + VS Code)

Google AI Studio's preview environment runs the React + Vite frontend in a Node.js container and cannot start a Python/MySQL server inside the preview sandbox. Follow these steps in VS Code on Windows 10/11 to run the real Django REST Framework backend locally.

## 1. Prerequisites
- Python 3.10 or 3.11 (added to `PATH`)
- MySQL Server 8.0 (primary) or PostgreSQL 15+ (optional alternative)
- Node.js 20+ LTS (for the React frontend)

## 2. Create & Activate Python Virtual Environment
Open a PowerShell terminal in the project root (`signbridge-ai`):
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
*(If PowerShell blocks script activation, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` first.)*

## 3. Install Backend Dependencies
```powershell
pip install --upgrade pip
pip install -r backend\requirements.txt
```

## 4. Create the MySQL Database (Primary)
In MySQL Command Line Client or MySQL Workbench:
```sql
CREATE DATABASE signbridge_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'signbridge_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON signbridge_ai.* TO 'signbridge_user'@'localhost';
FLUSH PRIVILEGES;
```
*(If using PostgreSQL instead, create database `signbridge_ai` and user `signbridge_user`, then set `DB_ENGINE="postgresql"` and `DB_PORT="5432"` in `.env`.)*

## 5. Configure `.env`
Copy `.env.example` to `.env` in the project root:
```powershell
Copy-Item .env.example .env
```
Update these values in `.env`:
- `VITE_API_BASE_URL="http://127.0.0.1:8000/api"`
- `DJANGO_SECRET_KEY="<generate a long random key>"`
- `DB_ENGINE="mysql"` (or `"postgresql"`)
- `DB_NAME="signbridge_ai"`, `DB_USER="signbridge_user"`, `DB_PASSWORD="<your_db_password>"`

## 6. Run Migrations, Seed Verified ISL Metadata, and Create Admin Account
```powershell
cd backend
python manage.py migrate
python manage.py seed_verified_isl
python manage.py createsuperuser
```
*(Note: To promote a user created via `createsuperuser` to the `admin` API role if needed, verify `role = "admin"` or `is_staff = True` in Django Admin at `http://127.0.0.1:8000/django-admin/`.)*

## 7. Run Backend Tests
```powershell
# Isolated SQLite test runner (or omit DB_ENGINE override to test against MySQL with CREATE DATABASE permission)
$env:DB_ENGINE="sqlite3"; python manage.py test
```

## 8. Start Django and React Together
- **Terminal 1 (Django REST API):**
  ```powershell
  cd backend
  python manage.py runserver 127.0.0.1:8000
  ```
- **Terminal 2 (React Frontend):**
  ```powershell
  npm install
  npm run dev
  ```
Open `http://localhost:3000` in your browser. `/api/health/` will show Django + MySQL connected, while `/api/model/status/` will honestly report `"ISL Model Not Configured — Please Complete Dataset Training."` until Stage 3/4 dataset preprocessing and training are run.
