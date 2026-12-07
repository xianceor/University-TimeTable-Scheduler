# System Architecture & Technical Specifications

This document details the software architecture, layer interactions, data flow, and frontend-backend contracts of the **AI-Based University Timetable Management System**.

---

## 4-Layer Architectural Design

```
+-----------------------------------------------------------------------+
|                    Layer 4: Web Management System                     |
|            Next.js (App Router), TypeScript, TailwindCSS              |
|        Interactive Timetable Grid, Analytics Charts, PDF Exports      |
+-----------------------------------------------------------------------+
                                   | HTTP REST APIs / JSON
                                   v
+-----------------------------------------------------------------------+
|                   Layer 3: Adaptive GA Optimization                   |
|        Tournament Selection, Adaptive Crossover/Mutation, Elitism     |
|          Optimizes Soft Constraints: Workload, Preferences, Gaps      |
+-----------------------------------------------------------------------+
                                   ^
                                   | Feasible Base Timetable
+-----------------------------------------------------------------------+
|                    Layer 2: CSP Feasibility Engine                    |
|        AC-3 Arc Consistency, MRV Variable Ordering, Backtracking      |
|           Guarantees 100% Conflict-Free Hard Constraint Matrix        |
+-----------------------------------------------------------------------+
                                   ^
                                   | Conflict Graph Edges
+-----------------------------------------------------------------------+
|                 Layer 1: Data & Constraint Analysis                   |
|       NetworkX Conflict Graph Construction from Enrollment Files      |
+-----------------------------------------------------------------------+
```

---

## Detailed Layer Responsibilities

### Layer 1: Data & Constraint Analysis
- **Data Ingestion**: Parses CSV/Excel files using Pandas and performs type checking, foreign key validation, and duplicate checking.
- **Graph Construction**: Constructs an undirected conflict graph $G=(V, E)$ where nodes $V$ represent course sessions and edges $E$ represent shared student enrollments.
- **Topological Analysis**: Computes course node degrees and chromatic number lower bounds to identify heavily constrained courses.

### Layer 2: CSP Feasibility Engine
- **Constraint Satisfaction Formulation**: Formulates timetabling as a CSP $(X, D, C)$ where $X$ is the set of course sessions, $D$ is the domain of legal (day, slot, room) tuples, and $C$ is the set of hard binary constraints.
- **AC-3 Arc Consistency**: Pre-prunes domain tuples that violate room capacity, room type, or instructor double-bookings before search begins.
- **MRV Heuristic & Backtracking**: Dynamically selects unassigned variables with the Minimum Remaining Values (MRV) and performs Forward Checking during backtracking.

### Layer 3: Adaptive Genetic Algorithm Engine
- **Seeding**: Initializes candidate chromosomes from small feasible perturbations of the base CSP timetable, guaranteeing that all individuals remain in the feasible search space.
- **Multi-Objective Fitness**: Evaluates soft constraints (faculty preferences, session spread across days, idle gap minimization, room fit ratio).
- **Adaptive Rates**: Dynamically increases mutation rates when population variance drops below threshold to avoid local optima.

### Layer 4: Web Management System
- **Next.js Client Engine**: Renders interactive views (Weekly Grid, Faculty View, Room View, Department View).
- **Recharts Analytics Suite**: Visualizes faculty workload distributions, room occupancy percentages, and GA fitness progression.
- **Institutional Exports**: Generates PDF schedules via ReportLab and formatted Excel spreadsheets via OpenPyXL.
