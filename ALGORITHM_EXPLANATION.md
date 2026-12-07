# Algorithmic Deep Dive & Mathematical Foundations

This document provides a mathematical breakdown of the algorithms driving the **AI-Based University Timetable Management System**.

---

## Layer 1: Enrollment Conflict Graph $G=(V, E)$

Let $C = \{c_1, c_2, \dots, c_n\}$ be the set of courses.  
Each course session is represented as a node $v_i \in V$.

An undirected edge $(v_i, v_j) \in E$ exists if and only if there exists a student group $g_k$ such that:
$$g_k \in \text{Enrollments}(c_i) \cap \text{Enrollments}(c_j)$$

### Chromatic Number Lower Bound
The minimum number of time slots $k$ required to color the graph such that no two adjacent nodes share the same color (time slot) satisfies:
$$\chi(G) \ge \omega(G)$$
where $\omega(G)$ is the size of the maximum clique in $G$.

---

## Layer 2: CSP Feasibility Engine

The University Course Timetabling Problem is defined as a Constraint Satisfaction Problem tuple $(X, D, C)$:
- **Variables $X$**: Course sessions $X = \{x_{i, s}\}$ where $i$ is course ID and $s$ is session number.
- **Domains $D$**: Set of legal values $(d, t, r) \in D(x_{i, s})$ where $d \in \{0..4\}$ (day), $t \in \{0..5\}$ (slot), $r \in \text{Rooms}$.
- **Constraints $C$**: Binary hard constraints enforcing zero double-bookings.

### AC-3 Arc Consistency Algorithm
```python
def AC-3(csp):
    queue = all binary arcs (Xi, Xj) in csp
    while queue is not empty:
        (Xi, Xj) = queue.pop()
        if Revise(csp, Xi, Xj):
            if domain(Xi) is empty:
                return False
            for Xk in neighbors(Xi) - {Xj}:
                queue.append((Xk, Xi))
    return True
```

### Minimum Remaining Values (MRV) & Multi-Start Restarts
At each step of backtracking, the variable $x^*$ selected for assignment is the one with the smallest legal domain size:
$$x^* = \arg\min_{x \in X_{\text{unassigned}}} |D(x)|$$

To prevent local optima in GA soft constraint search, Layer 2 executes **Multi-Start Random Restarts** (`csp.solve_multiple(count=5)`), generating $N$ distinct hard-constraint-feasible base solutions to seed the GA population across diverse basins.

---

## Layer 3: Multi-Start Adaptive Genetic Algorithm (GA)

### Multi-Objective Soft Constraint Fitness Function
The fitness score $F(S)$ of candidate chromosome $S$ is calculated as a weighted aggregate:

$$F(S) = \frac{w_1 \cdot P_{\text{faculty}} + w_2 \cdot S_{\text{weekly}} + w_3 \cdot I_{\text{idle}} + w_4 \cdot R_{\text{fit}}}{w_1 + w_2 + w_3 + w_4}$$

where:
1. $P_{\text{faculty}}$: Percentage of assigned sessions in preferred instructor slots.
2. $S_{\text{weekly}}$: Ratio of distinct teaching days per course.
3. $I_{\text{idle}}$: Penalty for 1-hour empty gaps between instructor classes.
4. $R_{\text{fit}}$: Average room occupancy capacity match ratio $\frac{\text{students}}{\text{capacity}}$.

### Incremental Disruption Repair Endpoint
When a mid-semester disruption occurs (e.g. instructor illness or room maintenance), `/api/solver/reoptimize` preserves all non-disrupted assignments and locally re-solves only affected variables using frozen CSP constraints and fast local GA search.
