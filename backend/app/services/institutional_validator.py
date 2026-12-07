import json
from typing import Dict, List, Any, Set, Tuple
import math
from sqlalchemy.orm import Session
from app.models import Timetable, TimetableSlot, OfficialTimetable, OfficialSlot, Room, Faculty, StudentGroup, Course

DEFAULT_CONFIG_WEIGHTS = {
    "student_gap_weight": 1.5,
    "teacher_gap_weight": 1.2,
    "consecutive_class_weight": 2.0,
    "early_class_weight": 0.5,
    "late_class_weight": 0.5,
    "room_change_weight": 0.8,
    "building_change_weight": 3.0,
    "workload_balance_weight": 2.5
}

def validate_schedule(db: Session, timetable_id: int, is_official: bool = False, config_weights: Dict[str, float] = None) -> Dict[str, Any]:
    """
    Evaluates either an Official Timetable or AI Generated Timetable using the EXACT SAME strict validator rules.
    Returns:
      - hard_violations_count
      - hard_compliance_pct
      - quality_score (0.0 - 100.0 or 'INVALID')
      - student_gaps_count
      - teacher_gaps_count
      - building_changes_count
      - room_changes_count
      - early_classes_count
      - late_classes_count
      - workload_variance
      - detailed_violations_list
    """
    weights = config_weights or DEFAULT_CONFIG_WEIGHTS

    # Load slots in standardized representation
    standard_slots = []

    if is_official:
        ott = db.query(OfficialTimetable).filter(OfficialTimetable.id == timetable_id).first()
        if not ott:
            ott = db.query(OfficialTimetable).first()
        if not ott:
            return _empty_validation_result("Official Timetable Not Found")

        timetable_name = ott.name
        raw_slots = db.query(OfficialSlot).filter(OfficialSlot.timetable_id == ott.id).all()
        for s in raw_slots:
            try:
                r_list = json.loads(s.room_names_json)
            except Exception:
                r_list = [s.room_names_json]

            standard_slots.append({
                "id": s.id,
                "section": s.section_name,
                "course": s.course_code,
                "group": s.sub_group,
                "teacher_id": s.teacher_id or f"T_{s.teacher_name}",
                "teacher_name": s.teacher_name or "Unknown",
                "day": s.day_of_week,
                "period": s.slot_index,
                "rooms": r_list,
                "is_lab": "Lab" in s.course_code or "CSP" in s.course_code or "CSCR25" in s.course_code
            })
    else:
        tt = db.query(Timetable).filter(Timetable.id == timetable_id).first()
        if not tt:
            tt = db.query(Timetable).order_by(Timetable.created_at.desc()).first()
        if not tt:
            return _empty_validation_result("AI Timetable Not Found")

        timetable_name = tt.name
        raw_slots = db.query(TimetableSlot).filter(TimetableSlot.timetable_id == tt.id).all()
        for s in raw_slots:
            g_name = s.student_group.name if s.student_group else "Unassigned"
            sub_g = "G1" if "(G1)" in g_name else ("G2" if "(G2)" in g_name else None)
            sec_name = g_name.replace(" (G1)", "").replace(" (G2)", "").strip()
            r_name = s.room.name if s.room else "Unassigned"

            standard_slots.append({
                "id": s.id,
                "section": sec_name,
                "course": s.course.code if s.course else "GENERAL",
                "group": sub_g,
                "teacher_id": s.faculty_id if s.faculty_id else 1,
                "teacher_name": s.faculty.name if s.faculty else "Unknown",
                "day": s.day_of_week,
                "period": s.slot_index,
                "rooms": [r_name],
                "is_lab": s.course and s.course.required_room_type == "Lab"
            })

    # ==================== HARD CONSTRAINTS VERIFICATION ====================
    hard_violations = []

    # 1. Teacher Double Booking & Multi-Room Conflict
    teacher_time_map: Dict[Tuple[Any, int, int], List[Dict[str, Any]]] = {}
    # 2. Room Double Booking
    room_time_map: Dict[Tuple[str, int, int], List[Dict[str, Any]]] = {}
    # 3. Section & Sub-Group Clash
    group_time_map: Dict[Tuple[str, int, int], List[Dict[str, Any]]] = {}

    for s in standard_slots:
        t_key = (s["teacher_id"], s["day"], s["period"])
        if t_key not in teacher_time_map:
            teacher_time_map[t_key] = []
        teacher_time_map[t_key].append(s)

        g_id = f"{s['section']}_{s['group']}" if s['group'] else s['section']
        g_key = (g_id, s["day"], s["period"])
        if g_key not in group_time_map:
            group_time_map[g_key] = []
        group_time_map[g_key].append(s)

        # Multi-room room-by-room check
        for r_name in s["rooms"]:
            r_key = (r_name, s["day"], s["period"])
            if r_key not in room_time_map:
                room_time_map[r_key] = []
            room_time_map[r_key].append(s)

    # Check Teacher Conflicts
    for (t_id, day, period), s_list in teacher_time_map.items():
        if len(s_list) > 1:
            # Check if assigned to different physical rooms simultaneously
            distinct_rooms = set()
            for s in s_list:
                for r in s["rooms"]:
                    distinct_rooms.add(r)

            t_name = s_list[0]["teacher_name"]
            if len(distinct_rooms) > 1:
                hard_violations.append({
                    "code": "HC_TEACHER_MULTI_ROOM",
                    "name": "Teacher Multi-Room Physical Conflict",
                    "details": f"Instructor '{t_name}' assigned simultaneously to multiple physical rooms {list(distinct_rooms)} on Day {day+1}, Period {period+1}"
                })
            else:
                hard_violations.append({
                    "code": "HC_TEACHER_DOUBLE_BOOKING",
                    "name": "Teacher Double-Booking Conflict",
                    "details": f"Instructor '{t_name}' assigned to multiple sections simultaneously on Day {day+1}, Period {period+1}"
                })

    # Check Room Conflicts
    for (r_name, day, period), s_list in room_time_map.items():
        if len(s_list) > 1:
            hard_violations.append({
                "code": "HC_ROOM_DOUBLE_BOOKING",
                "name": "Room Double-Booking Conflict",
                "details": f"Room '{r_name}' assigned to multiple classes simultaneously on Day {day+1}, Period {period+1}"
            })

    # Check Group Conflicts
    for (g_id, day, period), s_list in group_time_map.items():
        if len(s_list) > 1:
            hard_violations.append({
                "code": "HC_GROUP_CLASH",
                "name": "Student Group Double-Booking Conflict",
                "details": f"Student Group '{g_id}' assigned to multiple classes simultaneously on Day {day+1}, Period {period+1}"
            })

    # Check Mandatory Lunch Break (Period 5: slot_index 4)
    lunch_conflicts = 0
    for s in standard_slots:
        if s["period"] == 4: # Period 5 = Lunch Break 12:25-13:20
            lunch_conflicts += 1
            hard_violations.append({
                "code": "HC_LUNCH_BREAK",
                "name": "Mandatory Lunch Break Violation",
                "details": f"Class scheduled during institutional Lunch Break (Period 5) for Section '{s['section']}'"
            })

    total_hard_violations = len(hard_violations)
    hard_compliance_pct = 100.0 if total_hard_violations == 0 else max(0.0, round(100.0 - (total_hard_violations * 2.0), 1))

    # ==================== SOFT QUALITY METRICS ====================
    # 1. Student Gaps & Workload Distribution per Section
    section_day_slots: Dict[Tuple[str, int], List[int]] = {}
    teacher_day_slots: Dict[Tuple[Any, int], List[int]] = {}
    section_consecutive_rooms: Dict[Tuple[str, int], List[Tuple[int, str]]] = {}

    for s in standard_slots:
        sec_base = s["section"]
        group_tag = s["group"]
        day = s["day"]
        period = s["period"]
        t_id = s["teacher_id"]
        r_name = s["rooms"][0] if s["rooms"] else "Unassigned"

        # A student cohort is G1 or G2 or Section (if no group split)
        target_cohorts = [f"{sec_base}_G1", f"{sec_base}_G2"] if group_tag is None else [f"{sec_base}_{group_tag}"]

        for cohort in target_cohorts:
            sk = (cohort, day)
            if sk not in section_day_slots:
                section_day_slots[sk] = []
                section_consecutive_rooms[sk] = []
            section_day_slots[sk].append(period)
            section_consecutive_rooms[sk].append((period, r_name))

        tk = (t_id, day)
        if tk not in teacher_day_slots:
            teacher_day_slots[tk] = []
        teacher_day_slots[tk].append(period)

    # Calculate Student Idle Gaps
    student_gaps = 0
    consecutive_overloads = 0
    early_classes = 0
    late_classes = 0
    room_changes = 0
    building_changes = 0
    daily_loads = []

    for (sec, day), periods in section_day_slots.items():
        sorted_p = sorted(periods)
        daily_loads.append(len(sorted_p))

        # Check early/late
        if 0 in sorted_p:
            early_classes += 1
        if 8 in sorted_p:
            late_classes += 1

        # Check Gaps
        if len(sorted_p) > 1:
            for i in range(len(sorted_p) - 1):
                diff = sorted_p[i+1] - sorted_p[i]
                if diff > 1 and not (sorted_p[i] == 3 and sorted_p[i+1] == 5): # Exclude lunch gap
                    student_gaps += (diff - 1)

        # Check Consecutive (>3)
        curr_streak = 1
        for i in range(len(sorted_p) - 1):
            if sorted_p[i+1] == sorted_p[i] + 1:
                curr_streak += 1
                if curr_streak > 3:
                    consecutive_overloads += 1
            else:
                curr_streak = 1

        # Check Room & Building Changes between consecutive classes
        rm_list = sorted(section_consecutive_rooms[(sec, day)], key=lambda x: x[0])
        for i in range(len(rm_list) - 1):
            if rm_list[i+1][0] == rm_list[i][0] + 1:
                r1 = rm_list[i][1]
                r2 = rm_list[i+1][1]
                if r1 != r2:
                    room_changes += 1
                    # Extract building tag e.g. B1 vs B3
                    b1 = r1.split()[-1] if "B" in r1 else "B1"
                    b2 = r2.split()[-1] if "B" in r2 else "B1"
                    if b1 != b2:
                        building_changes += 1

    # Calculate Teacher Idle Gaps
    teacher_gaps = 0
    for (t_id, day), periods in teacher_day_slots.items():
        sorted_p = sorted(periods)
        if len(sorted_p) > 1:
            for i in range(len(sorted_p) - 1):
                diff = sorted_p[i+1] - sorted_p[i]
                if diff > 1 and not (sorted_p[i] == 3 and sorted_p[i+1] == 5):
                    teacher_gaps += (diff - 1)

    # Workload Variance across days
    mean_load = sum(daily_loads) / max(1, len(daily_loads))
    workload_variance = round(sum((x - mean_load) ** 2 for x in daily_loads) / max(1, len(daily_loads)), 2)

    # Calculate Overall Quality Score
    total_soft_penalty = (
        (student_gaps * weights["student_gap_weight"]) +
        (teacher_gaps * weights["teacher_gap_weight"]) +
        (consecutive_overloads * weights["consecutive_class_weight"]) +
        (early_classes * weights["early_class_weight"]) +
        (late_classes * weights["late_class_weight"]) +
        (room_changes * weights["room_change_weight"]) +
        (building_changes * weights["building_change_weight"]) +
        (workload_variance * weights["workload_balance_weight"])
    )

    if total_hard_violations > 0:
        quality_score = 0.0
        status_label = "INVALID (Hard Violations Found)"
    else:
        quality_score = max(50.0, round(100.0 - (total_soft_penalty * 0.08), 1))
        status_label = "HARD CONSTRAINT FEASIBLE"

    return {
        "timetable_name": timetable_name,
        "is_official": is_official,
        "total_slots": len(standard_slots),
        "hard_violations_count": total_hard_violations,
        "hard_compliance_pct": hard_compliance_pct,
        "status_label": status_label,
        "quality_score": quality_score,
        "student_gaps": student_gaps,
        "teacher_gaps": teacher_gaps,
        "consecutive_overloads": consecutive_overloads,
        "early_classes": early_classes,
        "late_classes": late_classes,
        "room_changes": room_changes,
        "building_changes": building_changes,
        "workload_variance": workload_variance,
        "hard_violations": hard_violations
    }

def _empty_validation_result(msg: str) -> Dict[str, Any]:
    return {
        "timetable_name": msg,
        "is_official": False,
        "total_slots": 0,
        "hard_violations_count": 0,
        "hard_compliance_pct": 100.0,
        "status_label": "EMPTY",
        "quality_score": 0.0,
        "student_gaps": 0,
        "teacher_gaps": 0,
        "consecutive_overloads": 0,
        "early_classes": 0,
        "late_classes": 0,
        "room_changes": 0,
        "building_changes": 0,
        "workload_variance": 0.0,
        "hard_violations": []
    }
