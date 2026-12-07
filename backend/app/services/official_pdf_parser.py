import re
import json
import os
from typing import List, Dict, Any
import pdfplumber
from sqlalchemy.orm import Session
from app.models import OfficialTimetable, OfficialSlot

DAY_MAP = {
    "Mo": 0, "Monday": 0,
    "Tu": 1, "Tuesday": 1,
    "We": 2, "Wednesday": 2,
    "Th": 3, "Thursday": 3,
    "Fr": 4, "Friday": 4
}

def parse_and_seed_official_pdf(db: Session, pdf_path: str) -> OfficialTimetable:
    """
    Parses the 60-page official university timetable PDF and seeds OfficialTimetable & OfficialSlot in DB.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"Official PDF benchmark file not found at {pdf_path}")

    # Remove existing official timetable records to keep clean benchmark state
    db.query(OfficialSlot).delete()
    db.query(OfficialTimetable).delete()
    db.commit()

    official_tt = OfficialTimetable(name="Official Sharda Timetable (24 July 2026)")
    db.add(official_tt)
    db.commit()
    db.refresh(official_tt)

    all_teachers: Dict[int, str] = {}
    slots_to_create: List[OfficialSlot] = []

    with pdfplumber.open(pdf_path) as pdf:
        for p_idx, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            lines = text.split('\n')
            
            section_name = "Unknown Section"
            for line in lines[:6]:
                if "CSE" in line or "B.Tech" in line or "Specialization" in line:
                    m = re.search(r'(CSE[^\n\(\)]+)', line)
                    if m:
                        section_name = m.group(1).strip()
                    else:
                        section_name = line.strip()
                    break

            tables = page.extract_tables()
            if not tables or len(tables) < 1:
                continue

            t1 = tables[0]
            # Parse Teacher dictionary table if present
            if len(tables) > 1:
                for r in tables[1]:
                    if len(r) >= 2 and r[1]:
                        tm = re.match(r'(\d+)\s+(.+)', str(r[1]).strip())
                        if tm:
                            all_teachers[int(tm.group(1))] = tm.group(2).strip()

            current_day = None
            for row in t1[1:]:
                day_candidate = row[2] or row[0]
                if day_candidate and str(day_candidate).strip() in DAY_MAP:
                    current_day = str(day_candidate).strip()

                if current_day is None or current_day not in DAY_MAP:
                    continue

                day_idx = DAY_MAP[current_day]

                # Period columns 1..9 map to row indices 5..13
                for p_col_idx, cell_val in enumerate(row[5:14]):
                    slot_index = p_col_idx  # 0 to 8
                    if not cell_val:
                        continue

                    cell_str = str(cell_val).strip()
                    if not cell_str or cell_str == "None":
                        continue

                    # Group detection
                    group_val = None
                    if "Group 1" in cell_str or "G1" in cell_str:
                        group_val = "G1"
                    elif "Group 2" in cell_str or "G2" in cell_str:
                        group_val = "G2"

                    # Teacher ID
                    t_match = re.search(r'(\d{3,6})$', cell_str)
                    teacher_id = int(t_match.group(1)) if t_match else None
                    teacher_name = all_teachers.get(teacher_id, "Unknown") if teacher_id else "Unknown"

                    # Course Code
                    c_match = re.search(r'([A-Z]{3,5}\d{3,5}|SKP\d{4}|MENTORING|PC|PHT\d{4}|BRM\d{3}|ARP\d{3}|NV\d{5})', cell_str)
                    course_code = c_match.group(1) if c_match else "GENERAL"

                    # Room Parsing & Multi-Room Normalization
                    r_match = re.search(r'(\d{3}[A-Z]?\s+(?:&\s+\d{3}[A-Z]?\s+)?B\d|\d{3}[A-Z]?\s+B\d|Audi-\d+|LH-\d+|Lab-\d+|010[AB]\s+B1|302C\s+B1|308[CD]\s+B3)', cell_str)
                    room_str = r_match.group(1) if r_match else "204 B1"

                    rooms_list = []
                    if "&" in room_str:
                        parts = room_str.split("&")
                        b_match = re.search(r'(B\d+)$', room_str)
                        b_tag = f" {b_match.group(1)}" if b_match else " B1"
                        for p in parts:
                            clean_r = p.replace("B1","").replace("B2","").replace("B3","").replace("B4","").strip()
                            rooms_list.append(f"{clean_r}{b_tag}")
                    else:
                        rooms_list = [room_str]

                    off_slot = OfficialSlot(
                        timetable_id=official_tt.id,
                        section_name=section_name,
                        course_code=course_code,
                        sub_group=group_val,
                        teacher_id=teacher_id,
                        teacher_name=teacher_name,
                        day_of_week=day_idx,
                        slot_index=slot_index,
                        room_names_json=json.dumps(rooms_list),
                        raw_cell=cell_str.replace('\n', ' | ')
                    )
                    slots_to_create.append(off_slot)

    db.bulk_save_objects(slots_to_create)
    db.commit()
    return official_tt
