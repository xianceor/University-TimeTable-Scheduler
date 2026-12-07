# Master Technical Dictionary & Comprehensive Project Glossary
## AI-Based University Timetable Management System

This document provides an exhaustive, line-by-line technical dictionary explaining **every single term, algorithm, formula, database schema, software architecture pattern, constraint type, frontend view, backend API endpoint, and evaluation metric** implemented in this project.

---

## Table of Contents
1. [Core Problem Definition & AI Concepts](#1-core-problem-definition--ai-concepts)
2. [Layer 1: Data Processing & Graph Theory Terms](#2-layer-1-data-processing--graph-theory-terms)
3. [Layer 2: Constraint Satisfaction Problem (CSP) Engine Terms](#3-layer-2-constraint-satisfaction-problem-csp-engine-terms)
4. [Layer 3: Multi-Start Adaptive Genetic Algorithm (GA) Terms](#4-layer-3-multi-start-adaptive-genetic-algorithm-ga-terms)
5. [Institutional Rules & Constraint Terms](#5-institutional-rules--constraint-terms)
6. [Database Schema & Data Model Terms](#6-database-schema--data-model-terms)
7. [Backend Software Architecture & REST API Terms](#7-backend-software-architecture--rest-api-terms)
8. [Frontend Web Platform & Visualization Terms](#8-frontend-web-platform--visualization-terms)
9. [Performance Metrics & Evaluation Terms](#9-performance-metrics--evaluation-terms)
10. [Complete Directory & File Structure Map](#10-complete-directory--file-structure-map)

---

## 1. Core Problem Definition & AI Concepts

### 1.1 University Course Timetabling Problem (UCTP)
* **Definition**: A complex, real-world operational research problem requiring the assignment of a set of university courses, lectures, tutorials, and laboratory sessions into a fixed weekly grid of time slots and physical classrooms, subject to institutional constraints.
* **In this Project**: The UCTP assigns each course session $x_{i,s}$ to a legal tuple $(d, t, r)$ consisting of a Day $d \in \{0..4\}$ (Mon–Fri), Time Slot $t \in \{0..5\}$ (9 AM – 5 PM), and Room $r \in \text{Rooms}$.

### 1.2 NP-Hard Combinatorial Search Problem
* **Definition**: A class of computational problems in computer science for which no known polynomial-time algorithm exists to find an optimal solution. As the number of courses, student groups, rooms, and faculty increases, the search space grows exponentially ($O(D^V)$).
* **In this Project**: For a modest setup with 50 course sessions, 10 rooms, and 30 time slots, there are $300^{50} \approx 7 \times 10^{123}$ candidate timetable combinations—making exhaustive brute-force search mathematically impossible.

### 1.3 Exploded Search Space & Combinatorial Explosion
* **Definition**: The rapid exponential explosion of candidate states that occurs when compounding multi-variable assignments (courses $\times$ rooms $\times$ time slots $\times$ instructors $\times$ student groups).
* **In this Project**: Solved by using pre-search domain filtering (AC-3) to collapse the domain space prior to execution.

### 1.4 Constraint Satisfaction Problem (CSP)
* **Definition**: A mathematical framework defined by a 3-tuple $(X, D, C)$:
  - $X = \{x_1, x_2, \dots, x_n\}$: A finite set of variables requiring values.
  - $D = \{D_1, D_2, \dots, D_n\}$: A finite set of legal domains for each variable.
  - $C = \{c_1, c_2, \dots, c_m\}$: A set of constraints restricting allowable variable combinations.

### 1.5 Hard vs. Soft Constraints
* **Hard Constraints**: Mandatory, non-negotiable rules that **must be 100% satisfied** for a timetable to be physically valid. A single hard constraint violation makes a timetable impossible in real life (e.g., two classes assigned to the same room simultaneously).
* **Soft Constraints**: Preferred institutional guidelines or human preferences that improve schedule quality, comfort, and fairness (e.g., minimizing idle gaps between classes, respecting instructor morning preferences). Soft constraints are evaluated on a continuous fitness scale (0 to 100%).

### 1.6 Deterministic vs. Heuristic Optimization
* **Deterministic Optimization**: Exact mathematical search (e.g., Backtracking) that systematically tests states and guarantees finding a feasible state if one exists.
* **Heuristic/Stochastic Optimization**: Guided search (e.g., Genetic Algorithms) that uses probabilistic operators (crossover, mutation) to find near-optimal solutions in large search spaces rapidly.

### 1.7 4-Layer Hybrid AI Architecture (CSP + GA)
* **Definition**: A novel sequential pipeline combining deterministic constraint pruning with stochastic evolutionary search:
  - **Layer 1**: Enrollment Conflict Graph Construction ($G=(V,E)$).
  - **Layer 2**: CSP Feasibility Engine (AC-3 + MRV + Forward Checking) to guarantee 100% hard constraint compliance.
  - **Layer 3**: Adaptive Genetic Algorithm (Tournament Selection + Adaptive Operators) to optimize soft preferences.
  - **Layer 4**: Web Application & Analytical Dashboard (Next.js + FastAPI).

---

## 2. Layer 1: Data Processing & Graph Theory Terms

### 2.1 Enrollment Conflict Graph $G=(V, E)$
* **Definition**: An undirected graph built from student enrollment data where:
  - **Vertices $V$**: Represent course sessions needing time slot assignments.
  - **Edges $E$**: Connect any two course sessions $v_i, v_j$ that share at least one enrolled student group ($g_k \in \text{Enrollments}(c_i) \cap \text{Enrollments}(c_j)$).
* **Purpose**: Identifies explicit student schedule clashes prior to running any search algorithm.

### 2.2 Vertex / Node Degree
* **Definition**: The total number of edges connected to a specific vertex in the graph:
  $$\text{Degree}(v_i) = |\{v_j \in V \mid (v_i, v_j) \in E\}|$$
* **In this Project**: High-degree courses share student enrollments with many other courses, marking them as heavily constrained variables that must be scheduled first.

### 2.3 Graph Coloring Problem (GCP)
* **Definition**: The classical algorithmic problem of assigning colors (representing time slots) to graph vertices such that no two adjacent vertices connected by an edge share the same color.

### 2.4 Maximum Clique $\omega(G)$
* **Definition**: The largest subset of vertices in $G$ where every pair of vertices is directly connected by an edge (a fully connected subgraph).
* **In this Project**: If 5 courses form a 5-clique, all 5 courses share mutual students and must be assigned to 5 completely distinct time slots.

### 2.5 Chromatic Number Lower Bound $\chi(G) \ge \omega(G)$
* **Definition**: The minimum number of colors (time slots) $\chi(G)$ required to color graph $G$ is mathematically bounded below by the size of its maximum clique $\omega(G)$.
* **In this Project**: Provides a theoretical minimum limit on the number of daily time slots required to schedule all courses without student clashes.

### 2.6 Data Ingestion & Schema Validation Engine
* **Definition**: Automated backend validation pipelines that parse uploaded CSV and Excel files, validating foreign keys, checking required columns, detecting duplicate records, and verifying data types before database persistence.

---

## 3. Layer 2: Constraint Satisfaction Problem (CSP) Engine Terms

### 3.1 AC-3 (Arc Consistency Algorithm #3)
* **Definition**: A static pre-processing domain filtering algorithm that inspects all binary variable pairs $(X_i, X_j)$ and removes any value $v \in D(X_i)$ that has no valid supporting value $w \in D(X_j)$ satisfying binary constraints.
* **In this Project**: Eliminates room capacity mismatches (e.g., pairing a 100-student class with a 30-seat room) before backtracking begins.

### 3.2 Minimum Remaining Values (MRV) Heuristic
* **Definition**: A variable ordering heuristic (also known as the "Most Constrained Variable" heuristic) that selects the unassigned variable with the smallest remaining legal domain size:
  $$x^* = \arg\min_{x \in X_{\text{unassigned}}} |D(x)|$$
* **Purpose**: Prunes failing branches early in the search tree by handling the most restricted courses first.

### 3.3 Degree Heuristic (Tie-Breaker)
* **Definition**: A secondary variable ordering heuristic used when multiple unassigned variables have identical MRV domain sizes. It selects the variable with the highest degree in the conflict graph $G$.

### 3.4 Forward Checking (FC)
* **Definition**: A dynamic search-time pruning mechanism. Whenever variable $X_i$ is assigned value $v$, Forward Checking immediately inspects all unassigned neighbor variables $X_j$ connected to $X_i$ and removes conflicting values from $D(X_j)$.

### 3.5 Backtracking Search
* **Definition**: A systematic depth-first search strategy that assigns values to variables one by one. If a variable reaches an empty domain (dead end), the algorithm backtracks to the previous variable, undoes the assignment, and tests an alternative domain value.

### 3.6 Multi-Start Random Restarts
* **Definition**: Running the CSP solver multiple times with randomized variable ordering tie-breakers (`csp.solve_multiple(count=5)`).
* **Purpose**: Generates $N$ distinct, valid base timetables across different search basins, seeding the Genetic Algorithm with high population diversity.

---

## 4. Layer 3: Multi-Start Adaptive Genetic Algorithm (GA) Terms

### 4.1 Chromosome / Individual Representation
* **Definition**: A complete candidate timetable represented as a data structure mapping every course session ID to a specific assigned `(Day, TimeSlot, RoomID)` tuple.

### 4.2 Population & Population Size
* **Definition**: A set of candidate chromosomes evaluated together in a generation. In this system, default population size is $N = 50$ chromosomes.

### 4.3 Generation / Iteration Cycle
* **Definition**: One full evolutionary loop consisting of Fitness Evaluation $\rightarrow$ Selection $\rightarrow$ Crossover $\rightarrow$ Mutation $\rightarrow$ Elitism Preservation.

### 4.4 Multi-Objective Soft Constraint Fitness Function $F(S)$
* **Formula**:
  $$F(S) = \frac{w_1 \cdot P_{\text{faculty}} + w_2 \cdot S_{\text{weekly}} + w_3 \cdot I_{\text{idle}} + w_4 \cdot R_{\text{fit}}}{w_1 + w_2 + w_3 + w_4}$$
* **Components**:
  1. $P_{\text{faculty}}$ (**Faculty Preference Score**): Ratio of assigned sessions matching instructor time slot preferences.
  2. $S_{\text{weekly}}$ (**Weekly Session Spread**): Measures how evenly multiple sessions of the same course are spread across distinct days (e.g., Mon-Wed-Fri vs. all on Monday).
  3. $I_{\text{idle}}$ (**Idle Gap Penalty**): Penalizes 1-hour gaps in instructor schedules where an instructor sits idle between classes.
  4. $R_{\text{fit}}$ (**Room Occupancy Match Ratio**): Ratio comparing student enrollment count to assigned room capacity ($\frac{\text{Students}}{\text{Capacity}}$), penalizing room over-allocation.

### 4.5 Tournament Selection
* **Definition**: A selection strategy where $K$ chromosomes are selected at random from the population, their fitness scores are compared, and the fittest individual wins to become a parent for reproduction. (Default tournament size $K = 3$).

### 4.6 Single-Point & Uniform Crossover
* **Definition**: Combining genetic material from two parent timetables. Uniform crossover randomly inherits course session assignments from either Parent A or Parent B to form child offspring.

### 4.7 Mutation Operator & Swap Mutation
* **Definition**: Introduces random variations to preserve diversity. Swap mutation picks a random course session in a child timetable and reassigns it to another legal domain value $(d', t', r')$.

### 4.8 Adaptive Mutation Rates (Diversity-Driven Scaling)
* **Definition**: Dynamically monitors population fitness variance $\text{Var}(F)$. When variance drops below a critical threshold $\sigma_{th}^2$ (signaling stagnation/local minimum risk), the mutation rate $p_m$ automatically increases to boost exploration.

### 4.9 Elitism Preservation
* **Definition**: Directly copies the top $E$ fittest chromosomes (e.g., top 2) unchanged into the next generation, guaranteeing that the best solution discovered is never destroyed by mutation or crossover.

### 4.10 Incremental Disruption Repair Endpoint (`/api/solver/reoptimize`)
* **Definition**: A dynamic endpoint designed for mid-semester adjustments (e.g., room breakdown or faculty sick leave). It **freezes all non-affected timetable assignments** and locally re-solves only affected variables using frozen CSP constraints and fast localized GA search.

---

## 5. Institutional Rules & Constraint Terms

### 5.1 Room Double-Booking Constraint (Hard)
* **Rule**: No classroom $r$ can host two or more course sessions simultaneously at the exact same day $d$ and time slot $t$.

### 5.2 Faculty Double-Booking Constraint (Hard)
* **Rule**: No instructor $f$ can teach two or more course sessions simultaneously at the exact same day $d$ and time slot $t$.

### 5.3 Student Group Double-Booking Constraint (Hard)
* **Rule**: No student group/cohort $g$ can attend two or more course sessions simultaneously at the exact same day $d$ and time slot $t$.

### 5.4 Room Capacity Overbooking Constraint (Hard)
* **Rule**: The total enrolled student count of a course session must not exceed the maximum seating capacity of the assigned classroom ($N_{\text{students}} \le \text{Capacity}(r)$).

### 5.5 Lab Equipment & Specialization Constraint (Hard)
* **Rule**: Practical laboratory courses requiring specialized hardware/software must be assigned strictly to designated Laboratory rooms, not standard Lecture Halls.

### 5.6 Consecutive Teaching Hours Limit (Soft/Hard)
* **Rule**: Prevents scheduling an instructor for more than 3 consecutive teaching hours without a resting break.

### 5.7 Institutional Lunch Break Window (Soft/Hard)
* **Rule**: Reserves designated time slots (e.g., 12:00 PM – 1:00 PM or 1:00 PM – 2:00 PM) for faculty and student meal breaks.

---

## 6. Database Schema & Data Model Terms

### 6.1 Entity Relational Map
* **ORM Engine**: SQLAlchemy over SQLite / PostgreSQL.

```
+----------------+       +-------------------+       +--------------------+
|   Department   | 1---* |      Faculty      | 1---* |  CoursePreference  |
+----------------+       +-------------------+       +--------------------+
        |                         |
        | 1                       | 1
        v                         v
+----------------+       +-------------------+       +--------------------+
|  StudentGroup  | 1---* |      Course       | *---1 |        Room        |
+----------------+       +-------------------+       +--------------------+
        |                         |
        +------------+------------+
                     |
                     v
          +--------------------+
          |   TimetableEntry   |
          +--------------------+
```

### 6.2 Primary Database Tables
1. **`Department`**: Contains institutional departments (e.g., Computer Science, Electrical Engineering).
2. **`Faculty`**: Stores instructor names, IDs, email, department foreign key, and maximum weekly teaching hour limits.
3. **`Room`**: Stores room codes, building names, seating capacity, room type (`Lecture`, `Lab`, `Seminar`), and projector/lab features.
4. **`Course`**: Stores course codes, titles, department ID, credit hours, required weekly sessions, duration per session, and required room type.
5. **`StudentGroup`**: Represents student sections/cohorts (e.g., `CSE-3A`, `ECE-2B`), student enrollment counts, and academic year.
6. **`Enrollment`**: Mapping table linking `StudentGroup` IDs to `Course` IDs.
7. **`TimeSlot`**: Stores valid day index ($0..4$) and hour slot ($0..5$, e.g., 09:00–10:00).
8. **`Timetable`**: Metadata header for generated schedules (name, creation timestamp, fitness score, constraint compliance %).
9. **`TimetableEntry`**: Specific assignment records mapping `TimetableID` $\rightarrow$ `CourseID` $\rightarrow$ `FacultyID` $\rightarrow$ `RoomID` $\rightarrow$ `TimeSlotID`.
10. **`ConstraintConfig`**: Stores configurable weights ($w_1, w_2, w_3, w_4$) and active toggle flags for soft constraints.

---

## 7. Backend Software Architecture & REST API Terms

### 7.1 Python 3.14 FastAPI Engine
* **Definition**: A modern, high-performance web framework for building APIs with Python based on standard Python type hints and asynchronous execution (`async`/`await`).

### 7.2 Uvicorn ASGI Server
* **Definition**: An Asynchronous Server Gateway Interface (ASGI) web server implementation used to run FastAPI applications concurrently.

### 7.3 Service Layer Design Pattern
* **Definition**: Clean architecture pattern separating API endpoint routing handlers (`routers/`) from underlying core business logic and solvers (`services/`):
  - `csp_service.py`: Contains AC-3, MRV, and Backtracking solvers.
  - `ga_service.py`: Contains Genetic Algorithm evolutionary loops.
  - `graph_service.py`: NetworkX graph construction and chromatic calculations.
  - `data_service.py`: Database CRUD operations and CSV ingestors.
  - `export_service.py`: ReportLab PDF and OpenPyXL Excel generators.

### 7.4 REST API Endpoints Overview
* **Data Management (`/api/data`)**:
  - `POST /api/data/upload`: Ingests CSV/Excel data files.
  - `GET /api/data/courses`, `/faculty`, `/rooms`, `/enrollments`: Retrieves database entities.
* **Solver Engine (`/api/solver`)**:
  - `POST /api/solver/generate`: Launches the full Layer 2 CSP + Layer 3 GA generation pipeline.
  - `POST /api/solver/reoptimize`: Triggers localized incremental disruption repair.
* **Graph Analytics (`/api/graph`)**:
  - `GET /api/graph/conflict-graph`: Returns graph nodes, edges, degrees, and clique bounds for frontend SVG rendering.
* **Schedule Analytics (`/api/analytics`)**:
  - `GET /api/analytics/dashboard`: Returns room utilization rates, faculty workload totals, and GA fitness curves.
* **Exports (`/api/exports`)**:
  - `GET /api/exports/pdf/{id}`: Generates print-ready PDF timetable documents.
  - `GET /api/exports/excel/{id}`: Generates multi-sheet Excel workbooks.

---

## 8. Frontend Web Platform & Visualization Terms

### 8.1 Next.js App Router Architecture
* **Definition**: Modern React framework utilizing server components, optimized client-side routing, and file-based dynamic layouts.

### 8.2 TailwindCSS & Shadcn Component Paradigm
* **Definition**: Utility-first CSS styling paired with accessible, customizable UI components (cards, dialogs, tabs, tables, badges).

### 8.3 Interactive Multi-View Timetable Grid
* **Definition**: A responsive dashboard interface rendering weekly timetables in 4 distinct view modes:
  1. **Weekly Master Grid**: Complete institutional timetable view across days and hours.
  2. **Faculty-Centric View**: Filters schedule grid specifically for a selected professor.
  3. **Room-Centric View**: Displays hourly booking schedules for a specific classroom or lab.
  4. **Department View**: Filters timetable entries by academic department.

### 8.4 Recharts Visualization Suite
* **Fitness Convergence Line Chart**: Plots GA fitness score improvement over generations.
* **Room Occupancy Bar Chart**: Visualizes hourly room usage percentages across classrooms.
* **Faculty Workload Gauge**: Displays assigned teaching hours against maximum contractual limits.

---

## 9. Performance Metrics & Evaluation Terms

### 9.1 Hard Constraint Satisfaction Rate (%)
* **Formula**:
  $$\text{Compliance}_{\text{hard}} = \left( 1 - \frac{\text{Total Hard Violations}}{\text{Total Assigned Sessions}} \right) \times 100\%$$
* **Target Value**: **100.0%** (Guaranteed by Layer 2 CSP engine).

### 9.2 Soft Constraint Optimization Score (0 – 100%)
* **Definition**: The final aggregate fitness percentage score calculated by Layer 3 GA reflecting how well faculty preferences, session spread, idle gaps, and room capacities were satisfied.

### 9.3 Room Utilization Rate (%)
* **Formula**:
  $$\text{Utilization}_{\text{room}} = \frac{\text{Total Hours Rooms are Occupied}}{\text{Total Available Weekly Room Hours}} \times 100\%$$

### 9.4 Faculty Workload Balance
* **Definition**: Standard deviation of teaching hour assignments across faculty members within a department. Lower standard deviation indicates fairer workload distribution.

---

## 10. Complete Directory & File Structure Map

```
university-timetable-system/
├── ALGORITHM_EXPLANATION.md       # Mathematical formulations (CSP, GA, Graph theory)
├── API_DOCUMENTATION.md           # OpenAPI / REST endpoint specifications
├── DATABASE.md                    # Database schemas and ORM relationship diagrams
├── INSTALL.md                     # Step-by-step setup and local execution guide
├── PROJECT_TERMS_GUIDE.md         # Beginner-friendly glossary
├── README.md                      # Project overview and academic summary
├── SYSTEM_ARCHITECTURE.md         # 4-layer technical design documentation
│
├── backend/                       # Python FastAPI Backend Application
│   ├── requirements.txt           # Python dependencies (FastAPI, NetworkX, Pandas, etc.)
│   ├── timetable.db               # SQLite database file
│   └── app/
│       ├── main.py                # FastAPI entry point & CORS configuration
│       ├── database.py            # SQLAlchemy database connection setup
│       ├── models.py              # SQLAlchemy database ORM model definitions
│       ├── schemas.py             # Pydantic schema data contracts
│       ├── routers/               # REST API route handlers
│       │   ├── analytics.py       # Dashboard analytics endpoints
│       │   ├── auth.py            # Authentication endpoints
│       │   ├── benchmark.py       # Performance benchmarking endpoints
│       │   ├── data.py            # CRUD & file upload endpoints
│       │   ├── graph.py           # Conflict graph endpoints
│       │   ├── solver.py          # CSP & GA execution endpoints
│       │   └── timetables.py      # Timetable retrieval endpoints
│       └── services/              # Core business logic & solvers
│           ├── constraint_verification_service.py # Independent validator
│           ├── csp_service.py     # Layer 2 AC-3, MRV & Backtracking solver
│           ├── data_service.py    # Database operations & CSV ingestion
│           ├── export_service.py  # ReportLab PDF & OpenPyXL Excel export
│           ├── ga_service.py      # Layer 3 Adaptive Genetic Algorithm
│           ├── graph_service.py   # Layer 1 NetworkX Conflict Graph solver
│           └── institutional_validator.py # Institutional rules checker
│
└── frontend/                      # Next.js TypeScript Frontend Application
    ├── package.json               # Node.js dependencies
    ├── next.config.ts             # Next.js configuration settings
    ├── tsconfig.json              # TypeScript compiler settings
    ├── components/                # Reusable React components
    │   ├── Header.tsx             # Global application top header
    │   └── Sidebar.tsx            # Global navigation sidebar
    └── app/                       # Next.js App Router pages
        ├── layout.tsx             # Root HTML layout wrapper
        ├── page.tsx               # Root landing / redirect page
        ├── login/                 # User login page
        └── dashboard/             # Main application dashboard
            ├── page.tsx           # Main dashboard overview page
            ├── analytics/         # Analytics charts page
            ├── conflict-graph/    # Interactive graph visualization page
            ├── constraints/       # Constraint configuration page
            ├── courses/           # Course management table
            ├── departments/       # Department management page
            ├── enrollment/        # Student enrollment management
            ├── exports/           # PDF / Excel export portal
            ├── faculty/           # Faculty management table
            ├── generator/         # Timetable generation control center
            ├── help/              # Built-in help & terms guide
            ├── rooms/             # Room management table
            ├── semesters/         # Academic term management
            ├── settings/          # Application settings
            ├── student-groups/    # Student group management
            └── timetable/         # Multi-view timetable grid view
```
