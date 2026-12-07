from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Timetable, TimetableSlot
from app.schemas import TimetableOut, TimetableSlotOut
from app.services.export_service import export_timetable_csv, export_timetable_excel, export_timetable_pdf

router = APIRouter(prefix="/api/timetables", tags=["Timetables"])

def format_slot(s: TimetableSlot) -> TimetableSlotOut:
    return TimetableSlotOut(
        id=s.id,
        timetable_id=s.timetable_id,
        course_id=s.course_id,
        course_code=s.course.code if s.course else "N/A",
        course_name=s.course.name if s.course else "N/A",
        faculty_id=s.faculty_id,
        faculty_name=s.faculty.name if s.faculty else "N/A",
        room_id=s.room_id,
        room_name=s.room.name if s.room else "N/A",
        student_group_id=s.student_group_id,
        student_group_name=s.student_group.name if s.student_group else "N/A",
        day_of_week=s.day_of_week,
        slot_index=s.slot_index,
        session_number=s.session_number,
        is_pinned=s.is_pinned or False
    )

def format_timetable(tt: Timetable) -> TimetableOut:
    return TimetableOut(
        id=tt.id,
        name=tt.name,
        semester_id=tt.semester_id,
        status=tt.status,
        conflict_count=tt.conflict_count,
        constraint_satisfaction_pct=tt.constraint_satisfaction_pct,
        room_utilization_pct=tt.room_utilization_pct,
        workload_score=tt.workload_score,
        optimization_score=tt.optimization_score,
        ga_generations=tt.ga_generations,
        created_at=tt.created_at,
        slots=[format_slot(s) for s in tt.slots]
    )

@router.get("", response_model=List[TimetableOut])
def list_timetables(db: Session = Depends(get_db)):
    timetables = db.query(Timetable).order_by(Timetable.created_at.desc()).all()
    return [format_timetable(tt) for tt in timetables]

@router.get("/{id}", response_model=TimetableOut)
def get_timetable(id: int, db: Session = Depends(get_db)):
    tt = db.query(Timetable).filter(Timetable.id == id).first()
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found")
    return format_timetable(tt)

@router.get("/{id}/export/csv")
def export_csv(id: int, db: Session = Depends(get_db)):
    tt = db.query(Timetable).filter(Timetable.id == id).first()
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found")
    content = export_timetable_csv(tt)
    return Response(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=timetable_{id}.csv"}
    )

@router.get("/{id}/export/excel")
def export_excel(id: int, db: Session = Depends(get_db)):
    tt = db.query(Timetable).filter(Timetable.id == id).first()
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found")
    content = export_timetable_excel(tt)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=timetable_{id}.xlsx"}
    )

@router.get("/{id}/export/pdf")
def export_pdf(id: int, db: Session = Depends(get_db)):
    tt = db.query(Timetable).filter(Timetable.id == id).first()
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found")
    content = export_timetable_pdf(tt)
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=timetable_{id}.pdf"}
    )
