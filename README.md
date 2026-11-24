# University Timetable Generator (RL model + FastAPI + React)

Full-stack application that generates conflict-free weekly university timetables with the
trained reinforcement-learning package **`timetablegen`** (in [`Model/`](Model/README.md)),
then displays and exports them per cohort.

```
frontend/                  React 19 + Vite + Tailwind (port 3000)
gestion-emplois-backend/   FastAPI + PostgreSQL + Alembic (port 8000)
Model/                     timetablegen wheel + documentation (read-only)
```
> 3ndakom tnsaw setup dyal bd postgres , installation dyal requirements backend et model pkg installation
> env file hta hwa hto fih les vars 
> postgres database name must be : `emploi_db`
> DB Tables will be auto created mn b3d t9dro tdiro inscrition w t3mlo generate dyal timetable
## Quickstart

### 1. PostgreSQL

Needs a running PostgreSQL and a role with `CREATEDB` (per-user databases):

```sql
CREATE ROLE emploi LOGIN PASSWORD 'change-me' CREATEDB;
CREATE DATABASE emploi_db OWNER emploi;
```

### 2. Backend

```bash
cd gestion-emplois-backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
bash scripts/install_model_pkg.sh        # installs Model/timetablegen.whl (torch CPU recommended)
cp .env.example .env                     # set DATABASE_URL + SECRET_KEY
python3 -c "import secrets; print(secrets.token_urlsafe(32))" # generate a SECRET_KEY and paste it in .env

DB IMPORT :
createdb -U user emploi_db
# 2. Restore
psql -U user -d emploi_db  < db.sql

# run the backend server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend

```bash
cd frontend
npm ci
npm run dev                              # http://localhost:3000
```

### 4. Use it

Register → create your data in this order: **Majors → Cohorts → Teachers → Rooms → Modules** →
**Generate Schedule** → review the weekly grids → **Validate & create PDFs** → download from the
Time Table page. The dashboard shows a setup hint while majors/cohorts/modules are still missing.

See the per-part READMEs for details:
[backend](gestion-emplois-backend/README.md) · [frontend](frontend/README.md) · [model package](Model/README.md).
