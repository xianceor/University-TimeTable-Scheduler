from sqlalchemy import Column, Integer, String, Boolean, Float, ForeignKey, DateTime, JSON, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(10), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)

    courses = relationship("Course", back_populates="department")
    faculty = relationship("Faculty", back_populates="department")
    student_groups = relationship("StudentGroup", back_populates="department")

class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    credits = Column(Integer, default=3)
    sessions_per_week = Column(Integer, default=3)  # Number of slots needed per week
    duration_hours = Column(Integer, default=1)      # Consecutive slots per session
    required_room_type = Column(String(50), default="Lecture") # Lecture, Lab, Seminar
    max_students = Column(Integer, default=60)

    department = relationship("Department", back_populates="courses")
    enrollments = relationship("Enrollment", back_populates="course")
    slots = relationship("TimetableSlot", back_populates="course")

class Faculty(Base):
    __tablename__ = "faculty"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    max_hours_per_week = Column(Integer, default=15)
    max_hours_per_day = Column(Integer, default=4)
    preferred_slots = Column(JSON, default=list) # List of dicts e.g. [{"day": 0, "slot": 1}]
    unavailable_slots = Column(JSON, default=list) # List of dicts e.g. [{"day": 4, "slot": 5}]

    department = relationship("Department", back_populates="faculty")
    slots = relationship("TimetableSlot", back_populates="faculty")

class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    building = Column(String(50), nullable=False)
    capacity = Column(Integer, nullable=False)
    room_type = Column(String(50), default="Lecture") # Lecture, Lab, Seminar
    is_available = Column(Boolean, default=True)

    slots = relationship("TimetableSlot", back_populates="room")

class StudentGroup(Base):
    __tablename__ = "student_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False) # e.g. "CSE-3A"
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    semester_num = Column(Integer, default=5)
    student_count = Column(Integer, nullable=False)

    department = relationship("Department", back_populates="student_groups")
    enrollments = relationship("Enrollment", back_populates="student_group")
    slots = relationship("TimetableSlot", back_populates="student_group")

class Semester(Base):
    __tablename__ = "semesters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False) # e.g. "Fall 2026"
    academic_year = Column(String(20), nullable=False) # e.g. "2026-2027"
    is_active = Column(Boolean, default=True)
    days_per_week = Column(Integer, default=5) # 5 days (Mon-Fri)
    slots_per_day = Column(Integer, default=6) # 6 slots per day (9 AM to 3 PM)
    slot_duration_mins = Column(Integer, default=60)

    timetables = relationship("Timetable", back_populates="semester")

class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    student_group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    faculty_id = Column(Integer, ForeignKey("faculty.id"), nullable=True)
    enrolled_count = Column(Integer, nullable=False)

    student_group = relationship("StudentGroup", back_populates="enrollments")
    course = relationship("Course", back_populates="enrollments")
    faculty = relationship("Faculty")

class ConstraintConfig(Base):
    __tablename__ = "constraint_configs"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(150), nullable=False)
    is_hard = Column(Boolean, default=True)
    weight = Column(Float, default=1.0) # Weight multiplier for GA fitness penalty
    category = Column(String(50), default="General") # Hard, Faculty, Room, Workload, Distribution
    description = Column(Text, nullable=True)

class Timetable(Base):
    __tablename__ = "timetables"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    semester_id = Column(Integer, ForeignKey("semesters.id"), nullable=False)
    status = Column(String(50), default="Draft") # Draft, Feasible, Optimized, Published
    conflict_count = Column(Integer, default=0)
    constraint_satisfaction_pct = Column(Float, default=100.0)
    room_utilization_pct = Column(Float, default=0.0)
    workload_score = Column(Float, default=0.0)
    optimization_score = Column(Float, default=0.0)
    ga_generations = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    semester = relationship("Semester", back_populates="timetables")
    slots = relationship("TimetableSlot", back_populates="timetable", cascade="all, delete-orphan")

class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id = Column(Integer, primary_key=True, index=True)
    timetable_id = Column(Integer, ForeignKey("timetables.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    faculty_id = Column(Integer, ForeignKey("faculty.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    student_group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=False)
    day_of_week = Column(Integer, nullable=False) # 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri
    slot_index = Column(Integer, nullable=False)  # 0=9:00, 1=10:00, 2=11:00, 3=12:00, 4=14:00, 5=15:00
    session_number = Column(Integer, default=1)
    is_pinned = Column(Boolean, default=False)

    timetable = relationship("Timetable", back_populates="slots")
    course = relationship("Course", back_populates="slots")
    faculty = relationship("Faculty", back_populates="slots")
    room = relationship("Room", back_populates="slots")
    student_group = relationship("StudentGroup", back_populates="slots")

class OfficialTimetable(Base):
    __tablename__ = "official_timetables"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), default="Official Sharda Timetable (24 July 2026)")
    created_at = Column(DateTime, default=datetime.utcnow)
    slots = relationship("OfficialSlot", back_populates="timetable", cascade="all, delete-orphan")

class OfficialSlot(Base):
    __tablename__ = "official_slots"

    id = Column(Integer, primary_key=True, index=True)
    timetable_id = Column(Integer, ForeignKey("official_timetables.id"), nullable=False)
    section_name = Column(String(100), nullable=False)
    course_code = Column(String(50), nullable=False)
    sub_group = Column(String(20), nullable=True) # G1, G2 or None
    teacher_id = Column(Integer, nullable=True)
    teacher_name = Column(String(100), nullable=True)
    day_of_week = Column(Integer, nullable=False) # 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri
    slot_index = Column(Integer, nullable=False)  # 0 to 8
    room_names_json = Column(Text, nullable=False) # e.g. '["219 B1", "220 B1"]'
    raw_cell = Column(Text, nullable=True)

    timetable = relationship("OfficialTimetable", back_populates="slots")
