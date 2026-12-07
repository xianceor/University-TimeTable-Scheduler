# AI-Based University Timetable Management System for Conflict-Free Scheduling

> **Final Year B.Tech Computer Science & Engineering Project**  
> **Authors**: Mayank, Aishwarya Shelke, Rakshit Bisht, Dr. Ramneet, Mamta Narwaria (Sharda University)

---

## Project Overview

The **AI-Based University Timetable Management System** is a complete, web-based application built to solve the **University Course Timetabling Problem (UCTP)**—a known **NP-hard** combinatorial search problem. 

Manual timetabling often results in room double-bookings, instructor schedule clashes, student course overlaps, and uneven workload distribution. This project implements the exact **4-Layer Hybrid CSP + Genetic Algorithm (GA)** architecture described in our research paper:

1. **Layer 1: Data & Constraint Analysis** — Construct an enrollment-based conflict graph $G=(V,E)$ using NetworkX to identify course clashes prior to search.
2. **Layer 2: CSP Feasibility Engine** — Apply **AC-3 Arc Consistency**, **Minimum Remaining Values (MRV)** variable ordering, **Forward Checking**, and **Backtracking Search** to guarantee a 100% hard-constraint-feasible base timetable.
3. **Layer 3: Adaptive GA Optimization** — Refine the feasible base timetable using **Tournament Selection**, **Adaptive Crossover & Mutation**, and **Elitism** to maximize soft-constraint satisfaction (instructor preferences, even weekly session spread, idle gap minimization, room fit ratio).
4. **Layer 4: Web-Based Management System** — Interactive dashboard built with Next.js (App Router), TypeScript, TailwindCSS, Shadcn-style components, Recharts analytics, and PDF/Excel exports.

---

## Key Features

- **100% Local Execution**: Zero external cloud APIs (No OpenAI, No Gemini, No paid solvers).
- **Hard-Constraint Guarantee**: Zero room clashes, faculty double-bookings, or student group overlaps.
- **Dynamic File Validation**: Upload CSV/Excel files for Courses, Faculty, Rooms, and Enrollments with real-time error logging.
- **Interactive Graph Visualizer**: Network topology graph rendering degree distribution and chromatic bounds.
- **Multi-View Timetable Grid**: Toggle between Weekly, Faculty, Room, and Department schedules with print-friendly layout.
- **Institutional Exports**: One-click downloads for PDF grid, Excel (.xlsx), and CSV files.
- **Beginner-Friendly Terms Guide**: Complete glossary explaining every algorithm and AI concept in simple language.

---

## Tech Stack

| Component | Technology |
|---|---|
| **Frontend Framework** | Next.js (App Router), TypeScript |
| **Styling & UI** | TailwindCSS, Shadcn UI style, Framer Motion |
| **Charts & Visualization** | Recharts, SVG Canvas |
| **Backend API** | Python 3.14 FastAPI, Uvicorn |
| **Data & Graph Engines** | NetworkX, Pandas, OpenPyXL, ReportLab |
| **Database & ORM** | SQLite / PostgreSQL via SQLAlchemy |

---

## Quick Start Summary

For complete step-by-step setup instructions, please consult [`INSTALL.md`](./INSTALL.md).

```bash
# 1. Start Python FastAPI Backend (Port 8000)
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --port 8000

# 2. Start Next.js Frontend (Port 3000)
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your web browser. Default Admin Login: `admin` / `admin123`.
