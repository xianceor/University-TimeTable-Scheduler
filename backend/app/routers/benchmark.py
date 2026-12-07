from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Dict, Any
from app.database import get_db
from app.models import OfficialTimetable, Timetable
from app.services.institutional_validator import validate_schedule
from app.services.official_pdf_parser import parse_and_seed_official_pdf
import os

from app.services.benchmark_service import run_empirical_benchmarks

router = APIRouter(prefix="/api/benchmark", tags=["Benchmark & Comparison"])

DEFAULT_PDF_PATH = "/Users/mayankdaksh/.gemini/antigravity-ide/brain/3ecf74e1-6b68-44df-8cd1-f95bc68a9196/media__1786271312585.pdf"

@router.get("/experiments")
def get_empirical_experiments(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Returns empirical performance metrics, dataset scalability matrix (Table 1),
    and generation-by-generation fitness/violation decay history (Fig 3)
    matching published Elsevier ScienceDirect / IEEE journal standards.
    """
    return run_empirical_benchmarks(db)


@router.get("/compare")
def compare_timetables(
    ai_timetable_id: int = Query(None, description="ID of AI Generated Timetable"),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Compares Official Sharda PDF Timetable against AI Generated Timetable using the exact same validator.
    """
    # 1. Ensure Official Timetable exists
    ott = db.query(OfficialTimetable).first()
    if not ott:
        if os.path.exists(DEFAULT_PDF_PATH):
            ott = parse_and_seed_official_pdf(db, DEFAULT_PDF_PATH)
        else:
            raise HTTPException(status_code=404, detail="Official PDF benchmark file not found.")

    # 2. Get AI Timetable
    if ai_timetable_id:
        tt = db.query(Timetable).filter(Timetable.id == ai_timetable_id).first()
    else:
        tt = db.query(Timetable).order_by(Timetable.created_at.desc()).first()

    if not tt:
        raise HTTPException(status_code=404, detail="No AI generated timetable found. Please generate one first.")

    off_report = validate_schedule(db, ott.id, is_official=True)
    ai_report = validate_schedule(db, tt.id, is_official=False)

    # Calculate improvements
    student_gap_diff = ai_report["student_gaps"] - off_report["student_gaps"]
    student_gap_pct = round((student_gap_diff / max(1, off_report["student_gaps"])) * 100.0, 1)

    teacher_gap_diff = ai_report["teacher_gaps"] - off_report["teacher_gaps"]
    teacher_gap_pct = round((teacher_gap_diff / max(1, off_report["teacher_gaps"])) * 100.0, 1)

    variance_diff = ai_report["workload_variance"] - off_report["workload_variance"]
    variance_pct = round((variance_diff / max(0.1, off_report["workload_variance"])) * 100.0, 1)

    score_diff = round(ai_report["quality_score"] - off_report["quality_score"], 1)

    return {
        "official": off_report,
        "ai_generated": ai_report,
        "improvements": {
            "hard_violations_diff": ai_report["hard_violations_count"] - off_report["hard_violations_count"],
            "quality_score_diff": score_diff,
            "student_gaps_diff": student_gap_diff,
            "student_gaps_pct": student_gap_pct,
            "teacher_gaps_diff": teacher_gap_diff,
            "teacher_gaps_pct": teacher_gap_pct,
            "workload_variance_diff": variance_diff,
            "workload_variance_pct": variance_pct,
            "beats_official": (ai_report["hard_violations_count"] == 0 and ai_report["quality_score"] > off_report["quality_score"])
        }
    }
