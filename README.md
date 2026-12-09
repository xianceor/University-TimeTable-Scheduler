# AI-Based University Timetable Management System

**Conflict-free university timetabling with a hybrid CSP + Genetic Algorithm engine and a full web dashboard.**

> Final Year B.Tech (Computer Science & Engineering) project, Sharda University
> **Authors:** Mayank, Dr. Ramneet and Dr. Mamta Narwaria

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite%20%7C%20PostgreSQL-SQLAlchemy-003B57?logo=sqlite&logoColor=white)

---

## Overview

Building a university timetable by hand is slow and error-prone. Room double-bookings, instructor clashes, overlapping classes for student groups, and uneven workloads are common. Formally, this is the **University Course Timetabling Problem (UCTP)**, a known **NP-hard** combinatorial problem.

This project solves it with a **4-layer hybrid architecture**:

1. A **conflict graph** is built from student enrollments to expose which courses cannot share a time slot.
2. A **Constraint Satisfaction Problem (CSP) solver** produces a timetable with **zero hard-constraint violations**.
3. An **adaptive Genetic Algorithm (GA)** then improves that timetable against soft preferences (instructor preferences, even weekly spread, fewer idle gaps, better room fit).
4. A **web dashboard** lets administrators manage data, generate timetables, inspect results, and export them.

Everything runs **locally**. No external cloud APIs or paid solvers are used.

---

## Key Features

- **Hard-constraint guarantee:** no room clashes, faculty double-bookings, or student-group overlaps in generated timetables.
- **Hybrid optimization:** CSP for feasibility, then GA for quality.
- **Data import with validation:** upload CSV/Excel files for courses, faculty, rooms, and enrollments with preview, error logging, and conflict resolution before import.
- **Conflict graph visualizer:** view the enrollment conflict graph, node degrees, and chromatic number lower bounds.
- **Multi-view timetable grid:** Weekly, Faculty, Room, and Department views, with a print-friendly layout.
- **Incremental re-optimization:** when a disruption occurs (instructor unavailable, room under maintenance), only the affected sessions are re-solved while the rest of the timetable stays untouched.
- **Analytics dashboard:** faculty workload, room utilization, and GA fitness progression charts (Recharts).
- **Constraint verification:** automatically audits a timetable against all hard and soft constraints.
- **Benchmarking:** compare the AI-generated timetable against an institutional (official) baseline.
- **Exports:** PDF, Excel (`.xlsx`), and CSV downloads.
- **Beginner-friendly help page:** a glossary explaining every algorithm and AI concept used.

---

## How It Works

```
+---------------------------------------------------------------+
|  Layer 4: Web Management System (Next.js, TypeScript)         |
|  Timetable grid, analytics charts, PDF/Excel/CSV exports      |
+---------------------------------------------------------------+
                       |  REST / JSON
                       v
+---------------------------------------------------------------+
|  Layer 3: Adaptive Genetic Algorithm                          |
|  Tournament selection, adaptive crossover/mutation, elitism   |
|  Optimizes soft constraints                                   |
+---------------------------------------------------------------+
                       ^  feasible base timetable(s)
+---------------------------------------------------------------+
|  Layer 2: CSP Feasibility Engine                              |
|  AC-3, MRV ordering, forward checking, backtracking           |
|  Guarantees zero hard-constraint violations                   |
+---------------------------------------------------------------+
                       ^  conflict graph
+---------------------------------------------------------------+
|  Layer 1: Data & Constraint Analysis                          |
|  Data validation, NetworkX conflict graph from enrollments    |
+---------------------------------------------------------------+
```

### Layer 1: Data & Constraint Analysis
Input files are parsed with Pandas and checked for types, foreign keys, and duplicates. An undirected **conflict graph** `G = (V, E)` is built with NetworkX: each course session is a node, and an edge connects two sessions that share at least one student group. Node degrees and the chromatic number lower bound `χ(G) ≥ ω(G)` (maximum clique size) highlight the most heavily constrained courses.

### Layer 2: CSP Feasibility Engine
Timetabling is modeled as a CSP `(X, D, C)`:
- **Variables:** course sessions.
- **Domains:** legal `(day, slot, room)` tuples.
- **Constraints:** hard binary constraints that forbid double-booking.

The solver applies **AC-3 arc consistency** to prune domains, picks variables by **Minimum Remaining Values (MRV)**, and uses **forward checking** inside **backtracking search**. It can run **multiple random restarts** to produce several distinct feasible solutions that seed the GA population.

### Layer 3: Adaptive Genetic Algorithm
The GA starts from small perturbations of the feasible CSP solutions, so every individual stays feasible. It uses:

- **Tournament selection** (k = 3)
- **Crossover and mutation** with adaptive rates: mutation increases (and crossover decreases) when population diversity drops, to escape local optima
- **Elitism:** the best individuals carry over unchanged
- A **weighted multi-objective fitness function**:

```
F(S) = (w1·P_faculty + w2·S_weekly + w3·I_idle + w4·R_fit) / (w1 + w2 + w3 + w4)
```

| Term | Meaning | Default weight |
|------|---------|----------------|
| `P_faculty` | Share of sessions placed in an instructor's preferred slots | 1.5 |
| `S_weekly` | Even spread of a course's sessions across days | 1.2 |
| `I_idle` | Penalty for idle gaps between an instructor's classes | 1.0 |
| `R_fit` | Room fit ratio (students ÷ room capacity) | 0.8 |

Weights are stored in the database (`constraint_configs`) and can be adjusted from the Constraints page.

### Layer 4: Web Management System
A Next.js (App Router) dashboard talks to the FastAPI backend over REST and covers data management, generation, visualization, analytics, and exports.

For the mathematical details, see [`ALGORITHM_EXPLANATION.md`](./ALGORITHM_EXPLANATION.md).

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling & UI | Tailwind CSS 4, Framer Motion, Lucide icons |
| Charts | Recharts |
| Backend API | Python, FastAPI, Uvicorn, Pydantic |
| Algorithms & data | NetworkX, Pandas |
| Exports | ReportLab (PDF), OpenPyXL (Excel) |
| Database / ORM | SQLAlchemy with SQLite (default) or PostgreSQL |
| Testing | Pytest |

---

## Project Structure

```
University-TimeTable-Scheduler/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── models.py               # SQLAlchemy models
│   │   ├── schemas.py              # Pydantic schemas
│   │   ├── database.py             # DB engine/session setup
│   │   ├── routers/                # auth, data, graph, solver, timetables, analytics, benchmark
│   │   └── services/
│   │       ├── graph_service.py                # Layer 1: conflict graph
│   │       ├── csp_service.py                  # Layer 2: CSP solver
│   │       ├── ga_service.py                   # Layer 3: genetic algorithm
│   │       ├── data_service.py                 # Import and validation
│   │       ├── constraint_verification_service.py
│   │       ├── institutional_validator.py      # Official timetable validation
│   │       ├── benchmark_service.py            # AI vs official comparison
│   │       ├── export_service.py               # PDF / Excel / CSV exports
│   │       └── seed_data.py, sharda_college_seeder.py, ...
│   ├── tests/                      # Pytest suites
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── login/                  # Login page
│   │   └── dashboard/              # generator, timetable, courses, faculty, rooms,
│   │                               # departments, student-groups, semesters, enrollment,
│   │                               # constraints, conflict-graph, analytics, exports,
│   │                               # journal-results, settings, help
│   ├── components/                 # Header, Sidebar
│   └── lib/                        # API client and shared types
├── ALGORITHM_EXPLANATION.md
├── COMPLETE_PROJECT_TERMS_AND_EXPLANATIONS.md
├── DATABASE.md
├── INSTALL.md
└── SYSTEM_ARCHITECTURE.md
```

---

## Getting Started

### Prerequisites

- **Python** 3.10 or newer
- **Node.js** 18 or newer, with **npm** 9+
- Git

### 1. Clone the repository

```bash
git clone https://github.com/xianceor/University-TimeTable-Scheduler.git
cd University-TimeTable-Scheduler
```

### 2. Start the backend (FastAPI, port 8000)

```bash
cd backend
python3 -m venv venv

# macOS / Linux
source venv/bin/activate
# Windows (PowerShell)
# .\venv\Scripts\Activate.ps1

pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --port 8000 --reload
```

On Windows PowerShell, set the variable first: `$env:PYTHONPATH="."` and then run the `uvicorn` command.

The API is now at <http://localhost:8000>, with interactive docs at <http://localhost:8000/docs>. Database tables are created automatically on startup.

### 3. Start the frontend (Next.js, port 3000)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>.

### 4. Log in

| Username | Password |
|----------|----------|
| `admin` | `admin123` |

> These are local development credentials. See [Security Notes](#security-notes).

---

## Using the Application

1. **Log in** with the admin account.
2. **Load your data**, either by adding records manually (Departments, Courses, Faculty, Rooms, Student Groups, Semesters, Enrollment) or by uploading CSV/Excel files. Previews show validation errors before anything is imported.
3. **Review constraints** on the Constraints page and adjust soft-constraint weights if needed.
4. **Inspect the conflict graph** to see which courses are the most constrained.
5. Go to **Timetable Generator** and click **Start Timetable Generation**. The CSP and GA layers run in sequence.
6. **View the result** on the Timetable page in Weekly, Faculty, Room, or Department view.
7. **Check quality** under Analytics (workload, room utilization, GA progress) and verify constraints.
8. **Export** to PDF, Excel, or CSV from the Exports page.
9. If something changes mid-semester, use **re-optimization** to repair only the affected sessions.

---

## Input Data

The system works with these entities:

| Entity | Key fields |
|--------|-----------|
| Departments | code, name |
| Courses | code, name, department, credits, sessions per week, session duration, required room type (Lecture / Lab / Seminar), max students |
| Faculty | name, email, department, max hours per week/day, preferred slots, unavailable slots |
| Rooms | name, building, capacity, room type, availability |
| Student groups | name, department, semester number, student count |
| Semesters | name, academic year, days per week (default 5), slots per day (default 6), slot duration (default 60 min) |
| Enrollments | student group, course, enrolled count |

Time slots are indexed: days `0 = Monday … 4 = Friday`, slots `0 = 9 AM … 5 = 3 PM` (with the defaults above).

The full schema is documented in [`DATABASE.md`](./DATABASE.md).

---

## Constraints

**Hard constraints** (must always hold):

| Code | Rule |
|------|------|
| `HC_ROOM_DOUBLE` | A room hosts at most one class per slot |
| `HC_FACULTY_DOUBLE` | An instructor teaches at most one class per slot |
| `HC_GROUP_CLASH` | A student group attends at most one class per slot |
| `HC_ROOM_CAPACITY` | Room capacity ≥ enrolled students |
| `HC_ROOM_TYPE` | Labs go in lab rooms, lectures in lecture halls |
| `HC_LUNCH_BREAK` | Lunch break is respected |
| `HC_REQUIRED_SESSION_COVERAGE` | Every course gets all of its required weekly sessions |

**Soft constraints** (optimized by the GA):

| Code | Rule |
|------|------|
| `SC_FACULTY_PREF` | Favor instructors' preferred time slots |
| `SC_EVEN_SPREAD` | Spread a course's sessions across different days |
| `SC_IDLE_MINIMIZATION` | Minimize idle gaps between an instructor's classes |
| `SC_ROOM_FIT` | Prefer rooms whose capacity closely matches class size |
| `SC_LAB_BLOCK_ONCE` | Keep lab sessions in a single block |
| `SC_MAX_CONSECUTIVE` | Limit consecutive teaching hours |

---

## API Reference

Interactive Swagger docs are available at `/docs` while the backend is running.

| Area | Endpoints |
|------|-----------|
| **Auth** | `POST /api/auth/login` |
| **Data (CRUD)** | `GET/POST /api/departments`, `/courses`, `/faculty`, `/rooms`, `/student-groups`, `/semesters`, `/enrollments`; `GET /api/constraints` |
| **Import** | `POST /api/upload/preview`, `POST /api/upload/resolve`, `POST /api/upload/import-and-generate` |
| **Database** | `DELETE /api/database/clear`, `DELETE /api/database/reset` |
| **Conflict graph** | `GET /api/graph/conflict-graph` |
| **Solver** | `POST /api/solver/generate`, `POST /api/solver/reoptimize` |
| **Timetables** | `GET /api/timetables`, `GET /api/timetables/{id}`, `GET /api/timetables/{id}/export/csv`, `.../export/excel`, `.../export/pdf` |
| **Analytics** | `GET /api/analytics/dashboard-summary`, `/charts-data`, `/verify-constraints` |
| **Benchmark** | `GET /api/benchmark/experiments`, `GET /api/benchmark/compare` |

---

## Database Schema

SQLAlchemy ORM on **SQLite** (zero configuration, stored locally), with PostgreSQL compatibility. Tables:

`departments`, `courses`, `faculty`, `rooms`, `student_groups`, `semesters`, `enrollments`, `constraint_configs`, `timetables`, `timetable_slots`.

Each generated timetable records its status (`Draft`, `Feasible`, `Optimized`), conflict count, constraint satisfaction percentage, room utilization percentage, and GA optimization score. See [`DATABASE.md`](./DATABASE.md) for column-level detail.

---

## Testing

Backend tests use Pytest and cover each algorithm layer and the institutional benchmark:

```bash
cd backend
source venv/bin/activate
PYTHONPATH=. pytest
```

- `tests/test_algorithms.py`: conflict graph (Layer 1), CSP solver (Layer 2), adaptive GA (Layer 3)
- `tests/test_institutional_benchmark.py`: multi-room normalization, official timetable validation, and AI-vs-official baseline comparison

---

## Documentation

| File | Contents |
|------|----------|
| [`INSTALL.md`](./INSTALL.md) | Step-by-step installation guide |
| [`SYSTEM_ARCHITECTURE.md`](./SYSTEM_ARCHITECTURE.md) | Layer responsibilities and data flow |
| [`ALGORITHM_EXPLANATION.md`](./ALGORITHM_EXPLANATION.md) | Mathematical foundations of the CSP and GA |
| [`DATABASE.md`](./DATABASE.md) | Schema and entity relationships |
| [`COMPLETE_PROJECT_TERMS_AND_EXPLANATIONS.md`](./COMPLETE_PROJECT_TERMS_AND_EXPLANATIONS.md) | Plain-language glossary of all terms |

---

## Security Notes

This project is built for local, academic use. Before any real deployment:

- Replace the hard-coded `admin` / `admin123` login with proper authentication.
- Restrict CORS (`allow_origins=["*"]` is currently set in `backend/app/main.py`).
- Do not commit real institutional data; the `.gitignore` already excludes local databases and sample datasets.

---

## Authors

- **Mayank**
- **Dr. Ramneet**
- **Dr. Mamta Narwaria**

Sharda University, Final Year B.Tech Computer Science & Engineering project.
