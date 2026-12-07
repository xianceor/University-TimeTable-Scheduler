# Database Schema & Data Models Documentation

The application uses **SQLAlchemy ORM** backed by **SQLite** for zero-configuration local execution, with full compatibility for **PostgreSQL**.

---

## Entity Relationship Summary

```
[Department] 1---* [Course] 1---* [Enrollment] *---1 [StudentGroup]
     1               1                 |                     1
     |               |                 |                     |
     v               v                 v                     v
[Faculty] 1----* [TimetableSlot] *-----*--------------*------*
                     *
                     |
                     1
                  [Room]
```

---

## Database Tables & Column Definitions

### 1. `departments`
- `id` (INTEGER, PK): Unique department identifier.
- `code` (VARCHAR(10), Unique): Short department code (e.g., `CSE`, `IT`, `ECE`).
- `name` (VARCHAR(100)): Full department title.
- `description` (TEXT): Optional department details.

### 2. `courses`
- `id` (INTEGER, PK): Course primary key.
- `code` (VARCHAR(20), Unique): Course code (e.g., `CSE-301`).
- `name` (VARCHAR(150)): Course title.
- `department_id` (INTEGER, FK -> `departments.id`): Parent department.
- `credits` (INTEGER): Credit hours.
- `sessions_per_week` (INTEGER): Number of required weekly sessions.
- `duration_hours` (INTEGER): Duration per session in hours.
- `required_room_type` (VARCHAR(50)): `Lecture`, `Lab`, or `Seminar`.
- `max_students` (INTEGER): Enrolled student capacity.

### 3. `faculty`
- `id` (INTEGER, PK): Instructor primary key.
- `name` (VARCHAR(100)): Full instructor name.
- `email` (VARCHAR(100), Unique): Instructor university email.
- `department_id` (INTEGER, FK -> `departments.id`): Department affiliation.
- `max_hours_per_week` (INTEGER): Maximum contract teaching hours per week.
- `max_hours_per_day` (INTEGER): Maximum allowed teaching hours in a single day.
- `preferred_slots` (JSON): List of preferred time slots `[{"day": 0, "slot": 1}]`.
- `unavailable_slots` (JSON): Blocked time slots.

### 4. `rooms`
- `id` (INTEGER, PK): Room primary key.
- `name` (VARCHAR(50), Unique): Room identifier (e.g., `LH-101`, `Lab-301`).
- `building` (VARCHAR(50)): Campus building block.
- `capacity` (INTEGER): Seating capacity.
- `room_type` (VARCHAR(50)): Room type classification.
- `is_available` (BOOLEAN): Availability toggle flag.

### 5. `student_groups`
- `id` (INTEGER, PK): Cohort primary key.
- `name` (VARCHAR(100)): Cohort name (e.g., `CSE-5A`).
- `department_id` (INTEGER, FK -> `departments.id`).
- `semester_num` (INTEGER): Semester number (e.g., 5).
- `student_count` (INTEGER): Student headcount in cohort.

### 6. `semesters`
- `id` (INTEGER, PK): Semester primary key.
- `name` (VARCHAR(100)): Semester name (e.g., `Fall 2026`).
- `academic_year` (VARCHAR(20)): Academic year (e.g., `2026-2027`).
- `days_per_week` (INTEGER): Days in workweek (Default 5).
- `slots_per_day` (INTEGER): Daily time slots (Default 6).
- `slot_duration_mins` (INTEGER): Duration per slot (Default 60 mins).

### 7. `enrollments`
- `id` (INTEGER, PK).
- `student_group_id` (INTEGER, FK -> `student_groups.id`).
- `course_id` (INTEGER, FK -> `courses.id`).
- `enrolled_count` (INTEGER): Number of students enrolled.

### 8. `constraint_configs`
- `id` (INTEGER, PK).
- `code` (VARCHAR(50), Unique): Unique constraint code (e.g., `HC_ROOM_DOUBLE`).
- `name` (VARCHAR(150)): Human readable title.
- `is_hard` (BOOLEAN): `True` for hard constraints, `False` for soft preferences.
- `weight` (FLOAT): Penalty weight multiplier for Layer 3 GA.
- `category` (VARCHAR(50)): Constraint category.

### 9. `timetables`
- `id` (INTEGER, PK).
- `name` (VARCHAR(150)): Schedule name.
- `semester_id` (INTEGER, FK -> `semesters.id`).
- `status` (VARCHAR(50)): `Draft`, `Feasible`, `Optimized`.
- `conflict_count` (INTEGER): Number of hard constraint violations (Always 0).
- `constraint_satisfaction_pct` (FLOAT): Aggregate satisfaction percentage.
- `room_utilization_pct` (FLOAT): Campus space occupancy efficiency.
- `optimization_score` (FLOAT): Layer 3 GA score.

### 10. `timetable_slots`
- `id` (INTEGER, PK).
- `timetable_id` (INTEGER, FK -> `timetables.id`).
- `course_id` (INTEGER, FK -> `courses.id`).
- `faculty_id` (INTEGER, FK -> `faculty.id`).
- `room_id` (INTEGER, FK -> `rooms.id`).
- `student_group_id` (INTEGER, FK -> `student_groups.id`).
- `day_of_week` (INTEGER): Day index (0=Mon, 4=Fri).
- `slot_index` (INTEGER): Slot index (0=9am, 5=3pm).
- `session_number` (INTEGER): Session sequence number.
