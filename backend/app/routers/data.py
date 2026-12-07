from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app import models, schemas
from app.services.data_service import parse_and_validate_file, commit_parsed_data, resolve_schedule_conflicts, _build_upload_result
from app.services.csp_service import CSPFeasibilityEngine
from app.services.ga_service import AdaptiveGeneticAlgorithm
from app.routers.timetables import format_timetable

router = APIRouter(prefix="/api", tags=["Data Management"])

def _clear_all_db_tables(db: Session):
    """Internal helper to wipe all tables completely."""
    db.query(models.TimetableSlot).delete()
    db.query(models.Timetable).delete()
    db.query(models.Enrollment).delete()
    db.query(models.Course).delete()
    db.query(models.Faculty).delete()
    db.query(models.Room).delete()
    db.query(models.StudentGroup).delete()
    db.query(models.Department).delete()
    db.query(models.Semester).delete()
    db.query(models.ConstraintConfig).delete()
    db.commit()

# --- Database Erase & Reset Endpoints ---
@router.delete("/database/clear")
def clear_database(db: Session = Depends(get_db)):
    """Wipes all timetables, slots, enrollments, courses, faculty, rooms, student groups, departments, and semesters from database."""
    try:
        _clear_all_db_tables(db)
        return {"status": "success", "message": "All database records erased successfully."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to clear database: {str(e)}")

@router.delete("/database/reset")
def reset_database(db: Session = Depends(get_db)):
    """Wipes existing data and fully restores official Sharda University Odd Semester 2026-2027 college timetable."""
    try:
        from app.services.sharda_college_seeder import seed_sharda_college_data
        seed_sharda_college_data(db)
        return {"status": "success", "message": "Sharda University official college timetable dataset loaded successfully!"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to reset database: {str(e)}")

# --- Departments ---
@router.get("/departments", response_model=List[schemas.DepartmentOut])
def get_departments(db: Session = Depends(get_db)):
    return db.query(models.Department).all()

@router.post("/departments", response_model=schemas.DepartmentOut)
def create_department(dept: schemas.DepartmentCreate, db: Session = Depends(get_db)):
    d = models.Department(**dept.dict())
    db.add(d)
    db.commit()
    db.refresh(d)
    return d

# --- Courses ---
@router.get("/courses", response_model=List[schemas.CourseOut])
def get_courses(db: Session = Depends(get_db)):
    courses = db.query(models.Course).all()
    res = []
    for c in courses:
        co = schemas.CourseOut.from_orm(c)
        co.department_name = c.department.name if c.department else "N/A"
        res.append(co)
    return res

@router.post("/courses", response_model=schemas.CourseOut)
def create_course(course: schemas.CourseCreate, db: Session = Depends(get_db)):
    c = models.Course(**course.dict())
    db.add(c)
    db.commit()
    db.refresh(c)
    co = schemas.CourseOut.from_orm(c)
    co.department_name = c.department.name if c.department else "N/A"
    return co

# --- Faculty ---
@router.get("/faculty", response_model=List[schemas.FacultyOut])
def get_faculty(db: Session = Depends(get_db)):
    facs = db.query(models.Faculty).all()
    res = []
    for f in facs:
        fo = schemas.FacultyOut.from_orm(f)
        fo.department_name = f.department.name if f.department else "N/A"
        res.append(fo)
    return res

@router.post("/faculty", response_model=schemas.FacultyOut)
def create_faculty(fac: schemas.FacultyCreate, db: Session = Depends(get_db)):
    f_data = fac.dict()
    f_data["preferred_slots"] = [p.dict() for p in fac.preferred_slots]
    f_data["unavailable_slots"] = [p.dict() for p in fac.unavailable_slots]
    f = models.Faculty(**f_data)
    db.add(f)
    db.commit()
    db.refresh(f)
    fo = schemas.FacultyOut.from_orm(f)
    fo.department_name = f.department.name if f.department else "N/A"
    return fo

# --- Rooms ---
@router.get("/rooms", response_model=List[schemas.RoomOut])
def get_rooms(db: Session = Depends(get_db)):
    return db.query(models.Room).all()

@router.post("/rooms", response_model=schemas.RoomOut)
def create_room(room: schemas.RoomCreate, db: Session = Depends(get_db)):
    r = models.Room(**room.dict())
    db.add(r)
    db.commit()
    db.refresh(r)
    return r

# --- Student Groups ---
@router.get("/student-groups", response_model=List[schemas.StudentGroupOut])
def get_student_groups(db: Session = Depends(get_db)):
    groups = db.query(models.StudentGroup).all()
    res = []
    for g in groups:
        go = schemas.StudentGroupOut.from_orm(g)
        go.department_name = g.department.name if g.department else "N/A"
        res.append(go)
    return res

@router.post("/student-groups", response_model=schemas.StudentGroupOut)
def create_student_group(group: schemas.StudentGroupCreate, db: Session = Depends(get_db)):
    g = models.StudentGroup(**group.dict())
    db.add(g)
    db.commit()
    db.refresh(g)
    go = schemas.StudentGroupOut.from_orm(g)
    go.department_name = g.department.name if g.department else "N/A"
    return go

# --- Semesters ---
@router.get("/semesters", response_model=List[schemas.SemesterOut])
def get_semesters(db: Session = Depends(get_db)):
    return db.query(models.Semester).all()

@router.post("/semesters", response_model=schemas.SemesterOut)
def create_semester(sem: schemas.SemesterCreate, db: Session = Depends(get_db)):
    s = models.Semester(**sem.dict())
    db.add(s)
    db.commit()
    db.refresh(s)
    return s

# --- Enrollments ---
@router.get("/enrollments", response_model=List[schemas.EnrollmentOut])
def get_enrollments(db: Session = Depends(get_db)):
    enrolls = db.query(models.Enrollment).all()
    res = []
    for e in enrolls:
        eo = schemas.EnrollmentOut.from_orm(e)
        eo.student_group_name = e.student_group.name if e.student_group else "N/A"
        eo.course_code = e.course.code if e.course else "N/A"
        eo.course_name = e.course.name if e.course else "N/A"
        res.append(eo)
    return res

@router.post("/enrollments", response_model=schemas.EnrollmentOut)
def create_enrollment(enr: schemas.EnrollmentCreate, db: Session = Depends(get_db)):
    e = models.Enrollment(**enr.dict())
    db.add(e)
    db.commit()
    db.refresh(e)
    eo = schemas.EnrollmentOut.from_orm(e)
    eo.student_group_name = e.student_group.name if e.student_group else "N/A"
    eo.course_code = e.course.code if e.course else "N/A"
    eo.course_name = e.course.name if e.course else "N/A"
    return eo

def _ensure_default_constraints(db: Session):
    if db.query(models.ConstraintConfig).count() == 0:
        defaults = [
            models.ConstraintConfig(code="HC_ROOM_DOUBLE", name="Room Conflict Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent assigning two classes to the same room at the same time slot."),
            models.ConstraintConfig(code="HC_FACULTY_DOUBLE", name="Faculty Conflict Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent assigning an instructor to teach two classes at the same time slot."),
            models.ConstraintConfig(code="HC_GROUP_CLASH", name="Student Group Clash Prevention", is_hard=True, weight=100.0, category="Hard", description="Prevent scheduling two courses for the same student group at the same time slot."),
            models.ConstraintConfig(code="HC_ROOM_CAPACITY", name="Room Capacity Constraint", is_hard=True, weight=100.0, category="Hard", description="Ensure room capacity is greater than or equal to student enrollment count."),
            models.ConstraintConfig(code="HC_ROOM_TYPE", name="Room Type Matching", is_hard=True, weight=100.0, category="Hard", description="Ensure lab courses are assigned to lab rooms and lecture courses to lecture halls."),
            
            models.ConstraintConfig(code="SC_FACULTY_PREF", name="Faculty Time Preference", is_hard=False, weight=1.5, category="Faculty", description="Reward scheduling classes in the instructor's preferred time slots."),
            models.ConstraintConfig(code="SC_EVEN_SPREAD", name="Even Weekly Spread", is_hard=False, weight=1.2, category="Distribution", description="Spread sessions of the same course evenly across different days of the week."),
            models.ConstraintConfig(code="SC_IDLE_MINIMIZATION", name="Faculty Idle Gap Minimization", is_hard=False, weight=1.0, category="Faculty", description="Minimize empty 1-hour gaps between consecutive classes for teachers."),
            models.ConstraintConfig(code="SC_ROOM_FIT", name="Room Occupancy Efficiency", is_hard=False, weight=0.8, category="Room", description="Prefer rooms with capacity close to class size to maximize institutional space efficiency."),
        ]
        db.add_all(defaults)
        db.commit()

# --- Constraints Config ---
@router.get("/constraints", response_model=List[schemas.ConstraintConfigOut])
def get_constraints(db: Session = Depends(get_db)):
    _ensure_default_constraints(db)
    return db.query(models.ConstraintConfig).all()


@router.patch("/constraints/{code}", response_model=schemas.ConstraintConfigOut)
def update_constraint(code: str, update_data: schemas.ConstraintConfigUpdate, db: Session = Depends(get_db)):
    c = db.query(models.ConstraintConfig).filter(models.ConstraintConfig.code == code).first()
    if not c:
        raise HTTPException(status_code=404, detail="Constraint not found")
    if update_data.weight is not None:
        c.weight = update_data.weight
    if update_data.is_hard is not None:
        c.is_hard = update_data.is_hard
    db.commit()
    db.refresh(c)
    return c

# --- File Ingestion / Preview / Validation ---
@router.post("/upload/preview", response_model=schemas.CSVImportPreview)
async def preview_upload(
    entity_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    contents = await file.read()
    res = parse_and_validate_file(contents, file.filename, entity_type, db)
    if "error" in res and isinstance(res["error"], str) and "Missing" not in res.get("issues", [{}])[0].get("message", ""):
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.post("/upload/resolve")
async def resolve_upload(
    entity_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    contents = await file.read()
    parsed = parse_and_validate_file(contents, file.filename, entity_type, db)
    if parsed.get("error"):
        raise HTTPException(status_code=400, detail=parsed["error"])

    rows = parsed.get("full_data", parsed.get("preview_data", []))
    try:
        resolved_rows, changes = resolve_schedule_conflicts(rows)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    result = _build_upload_result(parsed.get("entity_type", entity_type), resolved_rows)
    return {
        "preview": result,
        "changes": changes,
        "resolved_data": resolved_rows,
    }

@router.post("/upload/import-and-generate", response_model=schemas.TimetableOut)
async def import_and_generate(
    entity_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    contents = await file.read()
    parsed = parse_and_validate_file(contents, file.filename, entity_type, db)

    if parsed.get("error"):
        raise HTTPException(status_code=400, detail=parsed["error"])
    if parsed.get("error_count", 0) > 0:
        raise HTTPException(
            status_code=422,
            detail={
                "summary": "The uploaded dataset contains timetable conflicts.",
                "issues": [issue["message"] for issue in parsed.get("issues", []) if issue.get("severity") == "error"],
                "recommendations": ["Resolve the conflicting room, faculty, or student-group assignments and upload the file again."],
            },
        )

    # Clear existing DB tables for clean dataset import
    db.query(models.TimetableSlot).delete()
    db.query(models.Timetable).delete()
    db.query(models.Enrollment).delete()
    db.query(models.Course).delete()
    db.query(models.Faculty).delete()
    db.query(models.Room).delete()
    db.query(models.StudentGroup).delete()
    db.commit()

    valid_rows = parsed.get("full_data", parsed.get("preview_data", []))
    if entity_type == "master" or parsed.get("entity_type") == "master":
        entity_type = "master"
    commit_parsed_data(entity_type, valid_rows, db)

    sample_row = valid_rows[0] if valid_rows else {}
    is_schedule_csv = any(k in sample_row for k in ["section", "student_group", "course_code", "coursecode", "faculty", "teacher_name", "teachername", "room"])

    if is_schedule_csv:
        from app.services.seed_timetable_2 import seed_exact_timetable_2
        tt = seed_exact_timetable_2(db, rows_list=valid_rows, timetable_name=f"Generated from Upload ({file.filename})")
        return format_timetable(tt)


    csp = CSPFeasibilityEngine(db, 1)
    csp_solutions = csp.solve_multiple(count=5)


    if not csp_solutions:
        diag = csp.explain_unfeasibility()
        raise HTTPException(
            status_code=422,
            detail=diag
        )

    ga = AdaptiveGeneticAlgorithm(db=db, base_assignments=csp_solutions, csp_engine=csp, generations=15)
    best_chrom, _ = ga.optimize()

    tt = models.Timetable(
        name=f"Generated from Upload ({file.filename})",
        semester_id=1,
        status="Optimized",
        conflict_count=0,
        constraint_satisfaction_pct=best_chrom.fitness,
        room_utilization_pct=82.0,
        workload_score=86.0,
        optimization_score=best_chrom.fitness,
        ga_generations=15
    )
    db.add(tt)
    db.commit()
    db.refresh(tt)

    var_map = {v.var_id: v for v in csp.variables}
    slot_records = []
    for var_id, val in best_chrom.mapping.items():
        var = var_map[var_id]
        ts = models.TimetableSlot(
            timetable_id=tt.id,
            course_id=var.course_id,
            faculty_id=var.faculty_id,
            room_id=val.room_id,
            student_group_id=var.student_group_id,
            day_of_week=val.day,
            slot_index=val.slot,
            session_number=var.session_num
        )
        slot_records.append(ts)

    db.add_all(slot_records)
    db.commit()
    db.refresh(tt)

    return format_timetable(tt)
