from sqlalchemy.orm import Session
from app.models import Department, Course, Faculty, Room, StudentGroup, Semester, Enrollment, ConstraintConfig

def seed_initial_data(db: Session):
    # Check if already seeded
    if db.query(Department).first():
        return

    # 1. Departments
    cse = Department(code="CSE", name="Computer Science & Engineering", description="Department of CSE, SET")
    it = Department(code="IT", name="Information Technology", description="Department of IT, SET")
    ece = Department(code="ECE", name="Electronics & Communication", description="Department of ECE, SET")
    db.add_all([cse, it, ece])
    db.commit()

    # 2. Semesters
    sem1 = Semester(name="Semester 1 (Fall 2026)", academic_year="2026-2027", is_active=True, days_per_week=5, slots_per_day=6, slot_duration_mins=60)
    sem3 = Semester(name="Semester 3 (Fall 2026)", academic_year="2026-2027", is_active=True, days_per_week=5, slots_per_day=6, slot_duration_mins=60)
    sem5 = Semester(name="Semester 5 (Fall 2026)", academic_year="2026-2027", is_active=True, days_per_week=5, slots_per_day=6, slot_duration_mins=60)
    sem7 = Semester(name="Semester 7 (Fall 2026)", academic_year="2026-2027", is_active=True, days_per_week=5, slots_per_day=6, slot_duration_mins=60)
    db.add_all([sem1, sem3, sem5, sem7])
    db.commit()

    # 3. Student Groups
    cse_1a = StudentGroup(name="CSE-1A", department_id=cse.id, semester_num=1, student_count=60)
    cse_1b = StudentGroup(name="CSE-1B", department_id=cse.id, semester_num=1, student_count=60)
    cse_3a = StudentGroup(name="CSE-3A", department_id=cse.id, semester_num=3, student_count=60)
    cse_5a = StudentGroup(name="CSE-5A", department_id=cse.id, semester_num=5, student_count=60)
    cse_5b = StudentGroup(name="CSE-5B", department_id=cse.id, semester_num=5, student_count=55)
    cse_7a = StudentGroup(name="CSE-7A", department_id=cse.id, semester_num=7, student_count=50)
    it_5a = StudentGroup(name="IT-5A", department_id=it.id, semester_num=5, student_count=50)
    ece_5a = StudentGroup(name="ECE-5A", department_id=ece.id, semester_num=5, student_count=45)
    db.add_all([cse_1a, cse_1b, cse_3a, cse_5a, cse_5b, cse_7a, it_5a, ece_5a])
    db.commit()

    # 4. Faculty
    f1 = Faculty(
        name="Dr. Ramneet", email="ramneet@sharda.ac.in", department_id=cse.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 0, "slot": 0}, {"day": 0, "slot": 1}, {"day": 1, "slot": 0}, {"day": 2, "slot": 1}],
        unavailable_slots=[{"day": 4, "slot": 5}]
    )
    f2 = Faculty(
        name="Prof. Mamta Narwaria", email="mamta.narwaria@sharda.ac.in", department_id=cse.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 1, "slot": 1}, {"day": 1, "slot": 2}, {"day": 3, "slot": 0}],
        unavailable_slots=[]
    )
    f3 = Faculty(
        name="Dr. Aishwarya Shelke", email="ashelke1911@gmail.com", department_id=cse.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 0, "slot": 2}, {"day": 2, "slot": 0}, {"day": 4, "slot": 1}],
        unavailable_slots=[]
    )
    f4 = Faculty(
        name="Prof. Rakshit Bisht", email="rakshitbisht56@gmail.com", department_id=cse.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 1, "slot": 3}, {"day": 3, "slot": 2}],
        unavailable_slots=[]
    )
    f5 = Faculty(
        name="Dr. Mayank", email="mayanksensie@gmail.com", department_id=it.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 0, "slot": 1}, {"day": 2, "slot": 2}, {"day": 4, "slot": 0}],
        unavailable_slots=[]
    )
    f6 = Faculty(
        name="Prof. S. K. Sharma", email="sk.sharma@sharda.ac.in", department_id=ece.id,
        max_hours_per_week=12, max_hours_per_day=3,
        preferred_slots=[{"day": 0, "slot": 3}, {"day": 2, "slot": 3}],
        unavailable_slots=[]
    )
    db.add_all([f1, f2, f3, f4, f5, f6])
    db.commit()

    # 5. Courses
    c1 = Course(code="CSE-301", name="Data Structures & Algorithms", department_id=cse.id, credits=4, sessions_per_week=3, required_room_type="Lecture", max_students=60)
    c2 = Course(code="CSE-302", name="Database Management Systems", department_id=cse.id, credits=4, sessions_per_week=3, required_room_type="Lecture", max_students=60)
    c3 = Course(code="CSE-303", name="Operating Systems", department_id=cse.id, credits=3, sessions_per_week=3, required_room_type="Lecture", max_students=60)
    c4 = Course(code="CSE-304", name="Software Engineering", department_id=cse.id, credits=3, sessions_per_week=2, required_room_type="Lecture", max_students=60)
    c5 = Course(code="CSE-305", name="AI & Constraint Programming", department_id=cse.id, credits=4, sessions_per_week=3, required_room_type="Lecture", max_students=60)
    c6 = Course(code="CSE-306", name="Network Security & Cryptography", department_id=cse.id, credits=3, sessions_per_week=3, required_room_type="Lecture", max_students=60)
    c7 = Course(code="IT-301", name="Web Development Frameworks", department_id=it.id, credits=4, sessions_per_week=3, required_room_type="Lab", max_students=50)
    c8 = Course(code="IT-302", name="Cloud Architecture & DevOps", department_id=it.id, credits=3, sessions_per_week=2, required_room_type="Lecture", max_students=50)
    c9 = Course(code="ECE-201", name="Digital Signal Processing", department_id=ece.id, credits=4, sessions_per_week=3, required_room_type="Lecture", max_students=50)
    db.add_all([c1, c2, c3, c4, c5, c6, c7, c8, c9])
    db.commit()

    # 6. Rooms
    r1 = Room(name="LH-101", building="Block 3", capacity=80, room_type="Lecture", is_available=True)
    r2 = Room(name="LH-102", building="Block 3", capacity=80, room_type="Lecture", is_available=True)
    r3 = Room(name="LH-103", building="Block 3", capacity=60, room_type="Lecture", is_available=True)
    r4 = Room(name="Audi-201", building="Block 3", capacity=120, room_type="Lecture", is_available=True)
    r5 = Room(name="Lab-301", building="Block 4", capacity=55, room_type="Lab", is_available=True)
    r6 = Room(name="Lab-302", building="Block 4", capacity=55, room_type="Lab", is_available=True)
    db.add_all([r1, r2, r3, r4, r5, r6])
    db.commit()

    # 7. Enrollments (Mapping Courses to Groups)
    enrollments = [
        # CSE-1A takes c1, c2, c3, c4
        Enrollment(student_group_id=cse_1a.id, course_id=c1.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1a.id, course_id=c2.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1a.id, course_id=c3.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1a.id, course_id=c4.id, enrolled_count=60),

        # CSE-1B takes c1, c2, c3, c6
        Enrollment(student_group_id=cse_1b.id, course_id=c1.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1b.id, course_id=c2.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1b.id, course_id=c3.id, enrolled_count=60),
        Enrollment(student_group_id=cse_1b.id, course_id=c6.id, enrolled_count=60),

        # CSE-3A takes c1, c2, c4, c5
        Enrollment(student_group_id=cse_3a.id, course_id=c1.id, enrolled_count=60),
        Enrollment(student_group_id=cse_3a.id, course_id=c2.id, enrolled_count=60),
        Enrollment(student_group_id=cse_3a.id, course_id=c4.id, enrolled_count=60),
        Enrollment(student_group_id=cse_3a.id, course_id=c5.id, enrolled_count=60),

        # CSE-5A takes c1, c2, c3, c4, c5
        Enrollment(student_group_id=cse_5a.id, course_id=c1.id, enrolled_count=60),
        Enrollment(student_group_id=cse_5a.id, course_id=c2.id, enrolled_count=60),
        Enrollment(student_group_id=cse_5a.id, course_id=c3.id, enrolled_count=60),
        Enrollment(student_group_id=cse_5a.id, course_id=c4.id, enrolled_count=60),
        Enrollment(student_group_id=cse_5a.id, course_id=c5.id, enrolled_count=60),

        # CSE-5B takes c1, c2, c3, c6
        Enrollment(student_group_id=cse_5b.id, course_id=c1.id, enrolled_count=55),
        Enrollment(student_group_id=cse_5b.id, course_id=c2.id, enrolled_count=55),
        Enrollment(student_group_id=cse_5b.id, course_id=c3.id, enrolled_count=55),
        Enrollment(student_group_id=cse_5b.id, course_id=c6.id, enrolled_count=55),

        # CSE-7A takes c5, c6, c8
        Enrollment(student_group_id=cse_7a.id, course_id=c5.id, enrolled_count=50),
        Enrollment(student_group_id=cse_7a.id, course_id=c6.id, enrolled_count=50),
        Enrollment(student_group_id=cse_7a.id, course_id=c8.id, enrolled_count=50),

        # IT-5A takes c2, c5, c7, c8
        Enrollment(student_group_id=it_5a.id, course_id=c2.id, enrolled_count=50),
        Enrollment(student_group_id=it_5a.id, course_id=c5.id, enrolled_count=50),
        Enrollment(student_group_id=it_5a.id, course_id=c7.id, enrolled_count=50),
        Enrollment(student_group_id=it_5a.id, course_id=c8.id, enrolled_count=50),

        # ECE-5A takes c3, c9
        Enrollment(student_group_id=ece_5a.id, course_id=c3.id, enrolled_count=45),
        Enrollment(student_group_id=ece_5a.id, course_id=c9.id, enrolled_count=45),
    ]
    db.add_all(enrollments)
    db.commit()

    # 8. Constraint Configurations
    constraints = [
        ConstraintConfig(code="HC_ROOM_DOUBLE", name="Room Conflict Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent assigning two classes to the same room at the same time slot."),
        ConstraintConfig(code="HC_FACULTY_DOUBLE", name="Faculty Conflict Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent assigning an instructor to teach two classes at the same time slot."),
        ConstraintConfig(code="HC_GROUP_CLASH", name="Student Group Clash Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent scheduling two courses for the same student group at the same time slot."),
        ConstraintConfig(code="HC_ROOM_CAPACITY", name="Room Capacity Constraint", is_hard=True, weight=100.0, category="Hard", description="Ensure room capacity is greater than or equal to student enrollment count."),
        ConstraintConfig(code="HC_ROOM_TYPE", name="Room Type Matching", is_hard=True, weight=100.0, category="Hard", description="Ensure lab courses are assigned to lab rooms and lecture courses to lecture halls."),
        
        ConstraintConfig(code="SC_FACULTY_PREF", name="Faculty Time Preference", is_hard=False, weight=1.5, category="Faculty", description="Reward scheduling classes in the instructor's preferred time slots."),
        ConstraintConfig(code="SC_EVEN_SPREAD", name="Even Weekly Spread", is_hard=False, weight=1.2, category="Distribution", description="Spread sessions of the same course evenly across different days of the week."),
        ConstraintConfig(code="SC_IDLE_MINIMIZATION", name="Faculty Idle Gap Minimization", is_hard=False, weight=1.0, category="Faculty", description="Minimize empty 1-hour gaps between consecutive classes for teachers."),
        ConstraintConfig(code="SC_ROOM_FIT", name="Room Occupancy Efficiency", is_hard=False, weight=0.8, category="Room", description="Prefer rooms with capacity close to class size to maximize institutional space efficiency."),
    ]
    db.add_all(constraints)
    db.commit()
    print("Initial seed data populated successfully.")
