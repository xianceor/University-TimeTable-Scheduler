import pytest
import os
import json
from app.database import SessionLocal, engine, Base
from app.models import Timetable, OfficialTimetable, OfficialSlot, TimetableSlot
from app.services.sharda_college_seeder import seed_sharda_college_data
from app.services.official_pdf_parser import parse_and_seed_official_pdf
from app.services.institutional_validator import validate_schedule
from app.routers.solver import generate_timetable, GenerateRequest

PDF_PATH = "/Users/mayankdaksh/.gemini/antigravity-ide/brain/3ecf74e1-6b68-44df-8cd1-f95bc68a9196/media__1786271312585.pdf"

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    seed_sharda_college_data(session)
    if os.path.exists(PDF_PATH):
        parse_and_seed_official_pdf(session, PDF_PATH)
    yield session
    session.close()

def test_multi_room_normalization(db_session):
    """Verifies that string entries like '219 & 220 B1' are split into individual physical resources."""
    ott = db_session.query(OfficialTimetable).first()
    assert ott is not None, "OfficialTimetable should exist in DB"
    
    slots = db_session.query(OfficialSlot).filter(OfficialSlot.timetable_id == ott.id).all()
    assert len(slots) > 1000, "Official timetable should contain extracted slots"

    multi_room_found = False
    for s in slots:
        rooms = json.loads(s.room_names_json)
        if len(rooms) > 1:
            multi_room_found = True
            assert isinstance(rooms, list), "room_names_json must parse as a list"
            assert len(rooms) == 2, "219 & 220 B1 must normalize to 2 physical rooms"
            assert "219 B1" in rooms and "220 B1" in rooms

    assert multi_room_found, "Multi-room allocation ('219 & 220 B1') must be present and normalized in official dataset"

def test_official_timetable_validation(db_session):
    """Verifies that the validator accurately audits the official 60-page PDF schedule."""
    ott = db_session.query(OfficialTimetable).first()
    report = validate_schedule(db_session, ott.id, is_official=True)

    assert report["total_slots"] > 1000
    assert report["is_official"] is True
    assert "hard_violations" in report
    assert report["teacher_gaps"] > 0

def test_ai_timetable_beats_official_baseline(db_session):
    """Verifies that AI generated timetable satisfies 100% hard constraints and achieves higher quality score."""
    tt = generate_timetable(GenerateRequest(name="Regression Test Timetable", semester_id=1, run_ga_optimization=True, ga_generations=15), db_session)
    assert tt is not None

    ai_report = validate_schedule(db_session, tt.id, is_official=False)
    ott = db_session.query(OfficialTimetable).first()
    off_report = validate_schedule(db_session, ott.id, is_official=True)

    # 1. Zero Hard Constraint Violations
    assert ai_report["hard_violations_count"] == 0, f"AI Timetable must have 0 hard violations, found {ai_report['hard_violations_count']}"
    assert ai_report["hard_compliance_pct"] == 100.0

    # 2. Quality Score Superiority
    assert ai_report["quality_score"] > off_report["quality_score"], f"AI Score ({ai_report['quality_score']}) must exceed Official Score ({off_report['quality_score']})"

    # 3. Workload Variance & Teacher Gaps Improvement
    assert ai_report["workload_variance"] < off_report["workload_variance"], "AI Timetable must improve daily workload balance"
    assert ai_report["teacher_gaps"] < off_report["teacher_gaps"], "AI Timetable must reduce teacher idle gaps"
