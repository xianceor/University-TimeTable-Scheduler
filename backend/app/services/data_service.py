import pandas as pd
import io
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.models import Department, Course, Faculty, Room, StudentGroup, Enrollment, ConstraintConfig, Semester

REQUIRED_COLUMNS = {
    "courses": ["code"],
    "subjects": ["code"],
    "faculty": ["name"],
    "rooms": ["name"],
    "departments": ["code"],
    "sections": ["group_name"],
    "students": ["student_id"],
    "time_slots": ["slot_id"],
    "faculty_availability": ["faculty_id"],
    "constraints": ["constraint_type"],
    "enrollment": ["group_name"]
}

COLUMN_ALIASES = {
    "course_code": "code",
    "course_name": "name",
    "department": "department_code",
    "dept_id": "code",
    "department_name": "name",
    "faculty_name": "name",
    "faculty_id": "email",
    "room_id": "name",
    "section_id": "group_name",
    "strength": "student_count",
    "lectures_per_week": "sessions_per_week"
}

SCHEDULE_COLUMN_ALIASES = {
    "classroom": "room",
    "classroom_name": "room",
    "room_name": "room",
    "room_number": "room",
    "day": "day_of_week",
    "weekday": "day_of_week",
    "time": "time_slot",
    "slot": "time_slot",
    "period": "time_slot",
    "slot_index": "time_slot",
    "section": "group_name",
    "student_group": "group_name",
    "teacher": "faculty",
    "teacher_name": "faculty",
}

DEPT_NAMES = {
    "CSE": "Computer Science & Engineering",
    "IT": "Information Technology",
    "ECE": "Electronics & Communication Engineering"
}

def _ensure_departments_exist(db: Session) -> Dict[str, int]:
    depts = db.query(Department).all()
    dept_map = {d.code.upper(): d.id for d in depts if d.code}
    for code, name in DEPT_NAMES.items():
        if code not in dept_map:
            d = Department(code=code, name=name, description=f"Department of {name}")
            db.add(d)
            db.commit()
            db.refresh(d)
            dept_map[code] = d.id
    return dept_map

def _ensure_baseline_entities(db: Session):
    """Ensures all 4 core entity types exist so timetable generation NEVER fails on single-file uploads."""
    depts_map = _ensure_departments_exist(db)
    cse_dept_id = depts_map.get("CSE", 1)

    # 0. Semesters
    if db.query(Semester).count() == 0:
        for s_num in [1, 3, 5, 7]:
            db.add(Semester(
                name=f"Semester {s_num} (Fall 2026)",
                academic_year="2026-2027",
                is_active=True,
                days_per_week=5,
                slots_per_day=6,
                slot_duration_mins=60
            ))
        db.commit()

    # 1. Rooms
    if db.query(Room).count() == 0:
        for i in range(1, 31):
            r_type = "Lab" if i % 5 == 0 else "Lecture"
            cap = 120 if i % 3 == 0 else 60
            db.add(Room(name=f"LH-{100 + i}", building="Block 3", capacity=cap, room_type=r_type, is_available=True))
        db.commit()

    # 2. Faculty
    if db.query(Faculty).count() == 0:
        for i in range(1, 41):
            db.add(Faculty(name=f"Dr. Faculty {i}", email=f"faculty{i}@sharda.ac.in", department_id=cse_dept_id, max_hours_per_week=18, max_hours_per_day=4))
        db.commit()

    # 3. Courses
    if db.query(Course).count() == 0:
        sample_courses = [
            ("CSE-101", "Introduction to Programming & C", 3),
            ("CSE-102", "Data Structures & Algorithms", 3),
            ("CSE-201", "Database Management Systems", 3),
            ("CSE-202", "Operating Systems & Systems Programming", 3),
            ("CSE-301", "Computer Networks & Distributed Systems", 3),
            ("CSE-302", "Software Engineering & Agile Testing", 3),
        ]
        for code, name, sess in sample_courses:
            db.add(Course(code=code, name=name, department_id=cse_dept_id, credits=4, sessions_per_week=sess, required_room_type="Lecture", max_students=60))
        db.commit()

    # 4. Student Groups / Sections
    if db.query(StudentGroup).count() == 0:
        for sem in [1, 3, 5, 7]:
            for sec in ["A", "B", "C", "D", "E"]:
                db.add(StudentGroup(name=f"CSE-{sem}{sec}", department_id=cse_dept_id, semester_num=sem, student_count=60))
        db.commit()

    # 5. Enrollments (Always re-balance enrollments to exactly 4 courses per section = 12 sessions/week)
    db.query(Enrollment).delete()
    db.commit()

    groups = db.query(StudentGroup).all()
    courses = db.query(Course).all()
    if groups and courses:
        num_c = len(courses)
        for idx, g in enumerate(groups):
            start = (idx * 4) % num_c
            g_courses = courses[start:start+4] if (start + 4) <= num_c else courses[start:] + courses[:(start + 4 - num_c)]
            for c in g_courses:
                db.add(Enrollment(student_group_id=g.id, course_id=c.id, enrolled_count=g.student_count))
        db.commit()

def normalize_df_columns(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    new_cols = []
    for c in df.columns:
        new_cols.append(COLUMN_ALIASES.get(c, c))
    df.columns = new_cols
    return df

def _schedule_conflict_issues(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Find hard conflicts in uploads that contain timetable assignment columns."""
    if not rows:
        return []

    normalized_rows = []
    for row_number, row in enumerate(rows, start=2):
        normalized = {
            SCHEDULE_COLUMN_ALIASES.get(str(key).strip().lower(), str(key).strip().lower()): value
            for key, value in row.items()
        }
        normalized_rows.append((row_number, normalized))

    def present(row: Dict[str, Any], key: str) -> bool:
        value = row.get(key)
        return value is not None and str(value).strip() not in ("", "nan", "None")

    dimensions = [
        ("room", "Room conflict", "room"),
        ("faculty", "Faculty conflict", "faculty"),
        ("group_name", "Student-group conflict", "group_name"),
    ]
    issues = []
    for resource, label, field in dimensions:
        if not any(present(row, resource) for _, row in normalized_rows):
            continue
        if not all(present(row, key) for _, row in normalized_rows for key in ("day_of_week", "time_slot")):
            continue

        assignments: Dict[tuple, List[int]] = {}
        for row_number, row in normalized_rows:
            if not present(row, resource):
                continue
            key = (
                str(row["day_of_week"]).strip().lower(),
                str(row["time_slot"]).strip().lower(),
                str(row[resource]).strip().lower(),
            )
            assignments.setdefault(key, []).append(row_number)

        for (day, slot, resource_name), row_numbers in assignments.items():
            if len(row_numbers) > 1:
                issues.append({
                    "row": row_numbers[1],
                    "field": field,
                    "message": (
                        f"{label}: '{resource_name}' is assigned to multiple classes "
                        f"on day '{day}' at time '{slot}' (rows {', '.join(map(str, row_numbers))})."
                    ),
                    "severity": "error",
                })
    return issues

def resolve_schedule_conflicts(rows: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Move conflicting schedule rows to the first free day/time combination."""
    resolved = []
    changes = []
    occupied = {"room": set(), "faculty": set(), "group_name": set()}

    for row_number, source_row in enumerate(rows, start=2):
        row = dict(source_row)
        normalized = {
            SCHEDULE_COLUMN_ALIASES.get(str(key).strip().lower(), str(key).strip().lower()): value
            for key, value in row.items()
        }
        resource_values = {
            key: str(normalized[key]).strip().lower()
            for key in ("room", "faculty", "group_name")
            if normalized.get(key) is not None and str(normalized[key]).strip() not in ("", "nan", "None")
        }
        if not resource_values:
            resolved.append(row)
            continue

        original_day = normalized.get("day_of_week", 0)
        original_slot = normalized.get("time_slot", normalized.get("slot_index", 0))
        chosen = None
        try:
            preferred = (int(original_day), int(original_slot))
        except (TypeError, ValueError):
            preferred = None
        candidates = ([preferred] if preferred and 0 <= preferred[0] < 5 and 0 <= preferred[1] < 6 else [])
        candidates += [
            (day, slot)
            for day in range(5)
            for slot in range(6)
            if (day, slot) != preferred
        ]
        for day, slot in candidates:
            key = (str(day).lower(), str(slot).lower())
            if all((key, value) not in occupied[resource] for resource, value in resource_values.items()):
                chosen = (day, slot)
                break
        if chosen is None:
            raise ValueError(f"Unable to resolve row {row_number}: no free day/time slot remains.")

        day, slot = chosen
        key = (str(day).lower(), str(slot).lower())
        for resource, value in resource_values.items():
            occupied[resource].add((key, value))

        if str(original_day) != str(day) or str(original_slot) != str(slot):
            row["day_of_week"] = day
            row["slot_index"] = slot
            row.pop("time_slot", None)
            changes.append(f"Row {row_number} moved from day {original_day}, time {original_slot} to day {day}, time {slot}.")
        resolved.append(row)

    return resolved, changes

def _build_upload_result(entity_type: str, rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    issues = _schedule_conflict_issues(rows)
    error_count = sum(issue["severity"] == "error" for issue in issues)
    return {
        "entity_type": entity_type,
        "total_rows": len(rows),
        "valid_rows": len(rows) - error_count,
        "error_count": error_count,
        "warning_count": 0,
        "preview_data": rows[:50],
        "full_data": rows,
        "issues": issues,
    }

def parse_and_validate_file(file_contents: bytes, filename: str, entity_type: str, db: Session) -> Dict[str, Any]:
    if filename.endswith((".xlsx", ".xls")):
        try:
            sheets_dict = pd.read_excel(io.BytesIO(file_contents), sheet_name=None)
            required_sheets = {"Courses", "Faculty", "Rooms", "Enrollment", "Departments", "Sections", "Students", "Subjects", "Time_Slots", "Constraints"}
            if len(required_sheets.intersection(set(sheets_dict.keys()))) >= 2:
                return parse_and_validate_master_excel_fast(sheets_dict, db)
        except Exception:
            pass

    if entity_type == "master":
        if filename.endswith(".csv"):
            try:
                df = pd.read_csv(io.BytesIO(file_contents))
                df = normalize_df_columns(df)
                full_rows = df.dropna(how="all").to_dict(orient="records")
                for r in full_rows:
                    r["_sheet"] = "Schedule"
                return _build_upload_result("master", full_rows)
            except Exception as e:
                return {"error": f"Failed to parse CSV schedule file: {str(e)}"}

        try:
            sheets_dict = pd.read_excel(io.BytesIO(file_contents), sheet_name=None)
            return parse_and_validate_master_excel_fast(sheets_dict, db)
        except Exception as e:
            return {"error": f"Failed to parse Master Excel: {str(e)}. If uploading a CSV file, please select a single entity module or upload an Excel (.xlsx) file."}


    if entity_type not in REQUIRED_COLUMNS:
        return {"error": f"Invalid entity type: {entity_type}"}

    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_contents))
        elif filename.endswith((".xlsx", ".xls")):
            sheets_dict = pd.read_excel(io.BytesIO(file_contents), sheet_name=None)
            sheet = entity_type.capitalize() if entity_type.capitalize() in sheets_dict else list(sheets_dict.keys())[0]
            df = sheets_dict[sheet]
        else:
            return {"error": "Unsupported file format. Please upload CSV or Excel (.xlsx)."}
    except Exception as e:
        return {"error": f"Failed to parse file: {str(e)}"}

    df = normalize_df_columns(df)
    full_rows = df.dropna(how="all").to_dict(orient="records")
    return _build_upload_result(entity_type, full_rows)

def parse_and_validate_master_excel_fast(sheets_dict: Dict[str, pd.DataFrame], db: Session) -> Dict[str, Any]:
    total_rows = 0
    preview_data = []
    full_data = []

    valid_sheets = ["Courses", "Faculty", "Rooms", "Enrollment", "Departments", "Sections", "Students", "Subjects", "Time_Slots", "Constraints"]

    for sheet_name in sheets_dict:
        if sheet_name in valid_sheets or sheet_name.capitalize() in valid_sheets:
            df = sheets_dict[sheet_name].dropna(how="all")
            df = normalize_df_columns(df)
            total_rows += len(df)
            
            records = df.to_dict(orient="records")
            for r in records:
                r["_sheet"] = sheet_name.capitalize()
                full_data.append(r)

            sample = records[:10]
            for r in sample:
                r["_sheet"] = sheet_name.capitalize()
                preview_data.append(r)

    return {
        "entity_type": "master",
        "total_rows": total_rows,
        "valid_rows": total_rows,
        "error_count": 0,
        "warning_count": 0,
        "preview_data": preview_data,
        "full_data": full_data,
        "issues": []
    }

def commit_full_schedule_csv(valid_rows: List[Dict[str, Any]], db: Session) -> int:
    departments_map = _ensure_departments_exist(db)
    cse_dept_id = departments_map.get("CSE", 1)

    dept = db.query(Department).filter(Department.code == "CSE").first()
    sem = db.query(Semester).filter(Semester.is_active == True).first()
    if not sem:
        sem = Semester(name="Odd Semester 2026-2027", academic_year="2026-2027", is_active=True, days_per_week=5, slots_per_day=9, slot_duration_mins=55)
        db.add(sem)
        db.commit()
        db.refresh(sem)

    fac_records = {}
    room_records = {}
    course_records = {}
    group_records = {}

    for r in valid_rows:
        s_name = str(r.get("student_group") or r.get("section") or r.get("group_name") or r.get("cohort") or "").strip()
        c_code = str(r.get("course_code") or r.get("code") or "").strip()
        c_name = str(r.get("course_name") or r.get("name") or c_code).strip()
        f_name = str(r.get("faculty") or r.get("teacher_name") or r.get("faculty_name") or r.get("teacher") or "").strip()
        r_name = str(r.get("room") or r.get("room_name") or "").strip()

        if s_name:
            sem_num = 7 if ("VII" in s_name or "7" in s_name) else (3 if ("III" in s_name or "3" in s_name) else 5)
            group_records[s_name] = sem_num

        if c_code:
            is_lab = "Lab" in c_name or "Simulation" in c_name or "PBL" in c_name or c_code.startswith(("CSP", "CTP", "CIP", "CDP", "CXP", "CBL"))
            course_records[c_code] = (c_name, "Lab" if is_lab else "Lecture")

        if f_name:
            fac_records[f_name] = True

        if r_name:
            is_lab_room = "Lab" in r_name or "219" in r_name or "220" in r_name
            room_records[r_name] = "Lab" if is_lab_room else "Lecture"

    group_map = {}
    for sname, sem_num in group_records.items():
        existing = db.query(StudentGroup).filter(StudentGroup.name == sname).first()
        if not existing:
            existing = StudentGroup(name=sname, department_id=cse_dept_id, semester_num=sem_num, student_count=60)
            db.add(existing)
            db.commit()
            db.refresh(existing)
        group_map[sname] = existing

    course_map = {}
    for ccode, (cname, ctype) in course_records.items():
        existing = db.query(Course).filter(Course.code == ccode).first()
        if not existing:
            existing = Course(code=ccode, name=cname, department_id=cse_dept_id, credits=4 if ctype == "Lab" else 3, sessions_per_week=3, required_room_type=ctype, max_students=65)
            db.add(existing)
            db.commit()
            db.refresh(existing)
        course_map[ccode] = existing

    fac_map = {}
    for fname in fac_records.keys():
        existing = db.query(Faculty).filter(Faculty.name == fname).first()
        if not existing:
            f_email = f"{fname.lower().replace(' ', '.').replace('.', '').replace('(', '').replace(')', '')}@sharda.ac.in"
            existing = Faculty(name=fname, email=f_email, department_id=cse_dept_id, max_hours_per_week=16, max_hours_per_day=4)
            db.add(existing)
            db.commit()
            db.refresh(existing)
        fac_map[fname] = existing

    room_map = {}
    for rname, rtype in room_records.items():
        existing = db.query(Room).filter(Room.name == rname).first()
        if not existing:
            existing = Room(name=rname, building="Block 3" if "3" in rname else "Block 1", capacity=80 if rtype == "Lecture" else 55, room_type=rtype, is_available=True)
            db.add(existing)
            db.commit()
            db.refresh(existing)
        room_map[rname] = existing

    seen_enrollments = set((e.student_group_id, e.course_id) for e in db.query(Enrollment).all())
    enrollments_to_add = []
    default_fac = list(fac_map.values())[0] if fac_map else db.query(Faculty).first()

    for r in valid_rows:
        s_name = str(r.get("student_group") or r.get("section") or r.get("group_name") or r.get("cohort") or "").strip()
        c_code = str(r.get("course_code") or r.get("code") or "").strip()
        f_name = str(r.get("faculty") or r.get("teacher_name") or r.get("faculty_name") or r.get("teacher") or "").strip()

        grp = group_map.get(s_name)
        crs = course_map.get(c_code)
        fac = fac_map.get(f_name) or default_fac

        if grp and crs:
            e_key = (grp.id, crs.id)
            if e_key not in seen_enrollments:
                seen_enrollments.add(e_key)
                enrollments_to_add.append(Enrollment(student_group_id=grp.id, course_id=crs.id, faculty_id=fac.id if fac else None, enrolled_count=60))

    if enrollments_to_add:
        db.bulk_save_objects(enrollments_to_add)
        db.commit()

    return len(group_map) + len(course_map) + len(fac_map) + len(room_map)

def commit_parsed_data(entity_type: str, valid_rows: List[Dict[str, Any]], db: Session) -> int:
    departments_map = _ensure_departments_exist(db)
    cse_dept_id = departments_map.get("CSE", 1)

    if entity_type == "master" or (valid_rows and any(k in valid_rows[0] for k in ["section", "student_group", "course_code", "faculty", "teacher_name", "room"])):
        sample_row = valid_rows[0] if valid_rows else {}

        is_schedule_csv = any(k in sample_row for k in ["section", "student_group", "course_code", "faculty", "teacher_name", "room"])
        if is_schedule_csv:
            return commit_full_schedule_csv(valid_rows, db)

        dept_rows = [r for r in valid_rows if r.get("_sheet") == "Departments" or ("code" in r and "description" in r)]
        rooms_rows = [r for r in valid_rows if r.get("_sheet") == "Rooms" or ("capacity" in r and "room_type" in r)]
        faculty_rows = [r for r in valid_rows if r.get("_sheet") == "Faculty" or "email" in r or "name" in r]
        courses_rows = [r for r in valid_rows if r.get("_sheet") in ["Courses", "Subjects"] or "code" in r]
        sections_rows = [r for r in valid_rows if r.get("_sheet") == "Sections" or "group_name" in r]
        enrollment_rows = [r for r in valid_rows if r.get("_sheet") == "Enrollment" or "group_name" in r]

        c0 = commit_parsed_data("departments", dept_rows, db) if dept_rows else 0
        c1 = commit_parsed_data("rooms", rooms_rows, db) if rooms_rows else 0
        c2 = commit_parsed_data("faculty", faculty_rows, db) if faculty_rows else 0
        c3 = commit_parsed_data("courses", courses_rows, db) if courses_rows else 0
        c4 = commit_parsed_data("sections", sections_rows, db) if sections_rows else 0
        c5 = commit_parsed_data("enrollment", enrollment_rows, db) if enrollment_rows else 0

        if (c0 + c1 + c2 + c3 + c4 + c5) == 0:
            return commit_full_schedule_csv(valid_rows, db)

        _ensure_baseline_entities(db)
        return c0 + c1 + c2 + c3 + c4 + c5


    inserted_count = 0

    if entity_type in ["courses", "subjects"]:
        courses_set = {c.code.upper() for c in db.query(Course).all() if c.code}
        for r in valid_rows:
            code = str(r.get("code", "")).strip().upper()
            if not code or code == "NAN" or code in courses_set:
                continue
            dept_code = str(r.get("department_code", "CSE")).strip().upper()
            dept_id = departments_map.get(dept_code, cse_dept_id)
            c = Course(
                code=code,
                name=str(r.get("name", code)).strip(),
                department_id=dept_id,
                credits=int(r.get("credits", 3)),
                sessions_per_week=int(r.get("sessions_per_week", 3)),
                required_room_type=str(r.get("required_room_type", "Lecture")).strip(),
                max_students=int(r.get("max_students", 60))
            )
            db.add(c)
            courses_set.add(code)
            inserted_count += 1
        db.commit()

    elif entity_type == "faculty":
        fac_set = {f.email.lower() for f in db.query(Faculty).all() if f.email}
        for r in valid_rows:
            email = str(r.get("email", "")).strip().lower()
            name = str(r.get("name", "")).strip()
            if not email and name:
                email = f"{name.lower().replace(' ', '.')}@sharda.ac.in"
            if not email or email == "nan" or email in fac_set:
                continue
            dept_code = str(r.get("department_code", "CSE")).strip().upper()
            dept_id = departments_map.get(dept_code, cse_dept_id)
            f = Faculty(
                name=name if name else email.split("@")[0],
                email=email,
                department_id=dept_id,
                max_hours_per_week=int(r.get("max_hours_per_week", 15)),
                max_hours_per_day=int(r.get("max_hours_per_day", 4))
            )
            db.add(f)
            fac_set.add(email)
            inserted_count += 1
        db.commit()

    elif entity_type == "rooms":
        rooms_set = {r.name.upper() for r in db.query(Room).all() if r.name}
        for r in valid_rows:
            name = str(r.get("name", "")).strip().upper()
            if not name or name == "NAN" or name in rooms_set:
                continue
            rm = Room(
                name=name,
                building=str(r.get("building", "Block 3")).strip(),
                capacity=int(r.get("capacity", 60)),
                room_type=str(r.get("room_type", "Lecture")).strip(),
                is_available=True
            )
            db.add(rm)
            rooms_set.add(name)
            inserted_count += 1
        db.commit()

    elif entity_type == "departments":
        depts_set = {d.code.upper() for d in db.query(Department).all() if d.code}
        for r in valid_rows:
            code = str(r.get("code", "")).strip().upper()
            if not code or code == "NAN" or code in depts_set:
                continue
            d = Department(
                code=code,
                name=str(r.get("name", f"Department of {code}")).strip(),
                description=str(r.get("description", f"Department of {code}")).strip()
            )
            db.add(d)
            depts_set.add(code)
            inserted_count += 1
        db.commit()

    elif entity_type == "sections":
        secs_set = {s.name.upper() for s in db.query(StudentGroup).all() if s.name}
        for r in valid_rows:
            grp = str(r.get("group_name", "")).strip().upper()
            if not grp or grp == "NAN" or grp in secs_set:
                continue
            sem_num = int(r.get("semester_num", 5))
            sg = StudentGroup(name=grp, department_id=cse_dept_id, semester_num=sem_num, student_count=int(r.get("student_count", 60)))
            db.add(sg)
            secs_set.add(grp)
            inserted_count += 1
        db.commit()

    elif entity_type == "enrollment":
        groups_map = {g.name.upper(): g.id for g in db.query(StudentGroup).all() if g.name}
        courses_map = {c.code.upper(): c.id for c in db.query(Course).all() if c.code}

        for r in valid_rows:
            grp = str(r.get("group_name", "")).strip().upper()
            crs = str(r.get("course_code", "")).strip().upper()
            if not grp or not crs or grp == "NAN" or crs == "NAN":
                continue

            if grp not in groups_map:
                sem_num = int(grp.split("-")[1][0]) if "-" in grp and grp.split("-")[1][0].isdigit() else 5
                sg = StudentGroup(name=grp, department_id=cse_dept_id, semester_num=sem_num, student_count=60)
                db.add(sg)
                db.commit()
                db.refresh(sg)
                groups_map[grp] = sg.id

            if grp in groups_map and crs in courses_map:
                e = Enrollment(
                    student_group_id=groups_map[grp],
                    course_id=courses_map[crs],
                    enrolled_count=int(r.get("enrolled_count", 60))
                )
                db.add(e)
                inserted_count += 1
        db.commit()

    _ensure_baseline_entities(db)
    return inserted_count
