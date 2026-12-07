from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Any, Dict
from datetime import datetime

# Department
class DepartmentBase(BaseModel):
    code: str
    name: str
    description: Optional[str] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentOut(DepartmentBase):
    id: int
    class Config:
        from_attributes = True

# Course
class CourseBase(BaseModel):
    code: str
    name: str
    department_id: int
    credits: int = 3
    sessions_per_week: int = 3
    duration_hours: int = 1
    required_room_type: str = "Lecture"
    max_students: int = 60

class CourseCreate(CourseBase):
    pass

class CourseOut(CourseBase):
    id: int
    department_name: Optional[str] = None
    class Config:
        from_attributes = True

# Faculty
class SlotPreference(BaseModel):
    day: int
    slot: int

class FacultyBase(BaseModel):
    name: str
    email: str
    department_id: int
    max_hours_per_week: int = 15
    max_hours_per_day: int = 4
    preferred_slots: List[SlotPreference] = []
    unavailable_slots: List[SlotPreference] = []

class FacultyCreate(FacultyBase):
    pass

class FacultyOut(FacultyBase):
    id: int
    department_name: Optional[str] = None
    class Config:
        from_attributes = True

# Room
class RoomBase(BaseModel):
    name: str
    building: str
    capacity: int
    room_type: str = "Lecture"
    is_available: bool = True

class RoomCreate(RoomBase):
    pass

class RoomOut(RoomBase):
    id: int
    class Config:
        from_attributes = True

# Student Group
class StudentGroupBase(BaseModel):
    name: str
    department_id: int
    semester_num: int = 5
    student_count: int

class StudentGroupCreate(StudentGroupBase):
    pass

class StudentGroupOut(StudentGroupBase):
    id: int
    department_name: Optional[str] = None
    class Config:
        from_attributes = True

# Semester
class SemesterBase(BaseModel):
    name: str
    academic_year: str
    is_active: bool = True
    days_per_week: int = 5
    slots_per_day: int = 6
    slot_duration_mins: int = 60

class SemesterCreate(SemesterBase):
    pass

class SemesterOut(SemesterBase):
    id: int
    class Config:
        from_attributes = True

# Enrollment
class EnrollmentBase(BaseModel):
    student_group_id: int
    course_id: int
    faculty_id: Optional[int] = None
    enrolled_count: int

class EnrollmentCreate(EnrollmentBase):
    pass

class EnrollmentOut(EnrollmentBase):
    id: int
    student_group_name: Optional[str] = None
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    faculty_name: Optional[str] = None
    class Config:
        from_attributes = True

# Constraint Config
class ConstraintConfigBase(BaseModel):
    code: str
    name: str
    is_hard: bool = True
    weight: float = 1.0
    category: str = "General"
    description: Optional[str] = None

class ConstraintConfigUpdate(BaseModel):
    weight: Optional[float] = None
    is_hard: Optional[bool] = None

class ConstraintConfigOut(ConstraintConfigBase):
    id: int
    class Config:
        from_attributes = True

# Timetable Slot
class TimetableSlotOut(BaseModel):
    id: int
    timetable_id: int
    course_id: int
    course_code: str
    course_name: str
    faculty_id: int
    faculty_name: str
    room_id: int
    room_name: str
    student_group_id: int
    student_group_name: str
    day_of_week: int
    slot_index: int
    session_number: int
    is_pinned: bool = False
    class Config:
        from_attributes = True

# Timetable
class TimetableOut(BaseModel):
    id: int
    name: str
    semester_id: int
    status: str
    conflict_count: int
    constraint_satisfaction_pct: float
    room_utilization_pct: float
    workload_score: float
    optimization_score: float
    ga_generations: int
    created_at: datetime
    slots: List[TimetableSlotOut] = []
    class Config:
        from_attributes = True

# Data Import Preview & Validation
class ValidationIssue(BaseModel):
    row: int
    field: str
    message: str
    severity: str # "error" or "warning"

class CSVImportPreview(BaseModel):
    entity_type: str
    total_rows: int
    valid_rows: int
    error_count: int
    warning_count: int
    preview_data: List[Dict[str, Any]]
    issues: List[ValidationIssue]

# Conflict Graph Response
class GraphNode(BaseModel):
    id: str
    label: str
    course_code: str
    department: str
    degree: int
    enrolled_students: int

class GraphEdge(BaseModel):
    source: str
    target: str
    weight: int
    shared_groups: List[str]

class ConflictGraphOut(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    total_courses: int
    total_conflicts: int
    max_degree: int
    chromatic_number_lower_bound: int
