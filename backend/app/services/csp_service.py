import random
from typing import List, Dict, Tuple, Set, Optional, Any
from sqlalchemy.orm import Session
from app.models import Course, Faculty, Room, StudentGroup, Semester, Enrollment, Timetable, TimetableSlot

class Variable:
    """Represents a single course session to be scheduled in the CSP."""
    def __init__(self, var_id: str, course_id: int, course_code: str, session_num: int, 
                 faculty_id: int, student_group_id: int, required_room_type: str, student_count: int):
        self.var_id = var_id
        self.course_id = course_id
        self.course_code = course_code
        self.session_num = session_num
        self.faculty_id = faculty_id
        self.student_group_id = student_group_id
        self.required_room_type = required_room_type
        self.student_count = student_count

    def __repr__(self):
        return f"<Var {self.var_id}>"

class Value:
    """Represents an assignment value: (day_of_week, slot_index, room_id)."""
    def __init__(self, day: int, slot: int, room_id: int, room_name: str, target_slots: Optional[List[int]] = None):
        self.day = day
        self.slot = slot
        self.room_id = room_id
        self.room_name = room_name
        self.target_slots = target_slots if target_slots else [slot]

    def __eq__(self, other):
        if not isinstance(other, Value):
            return False
        return self.day == other.day and self.slot == other.slot and self.room_id == other.room_id

    def __hash__(self):
        return hash((self.day, self.slot, self.room_id))

    def __repr__(self):
        return f"({self.day}, {self.target_slots}, R:{self.room_name})"

class CSPFeasibilityEngine:
    def __init__(self, db: Session, semester_id: int):
        self.db = db
        self.semester_id = semester_id
        self.days = 5
        self.slots_per_day = 9
        self.variables: List[Variable] = []
        self.var_map: Dict[str, Variable] = {}
        self.domains: Dict[str, List[Value]] = {}
        self.conflict_edges: Set[Tuple[int, int]] = set()

        self.rooms_list: List[Room] = db.query(Room).filter(Room.is_available == True).all()
        self.external_occupied_slots: Set[Tuple[int, int, int]] = set()
        self.group_blocks_map: Dict[int, Set[int]] = {}

        self._build_variables_and_domains()

    def _build_variables_and_domains(self):
        courses = self.db.query(Course).all()
        courses_map = {c.id: c for c in courses}
        enrollments = self.db.query(Enrollment).all()
        faculties = self.db.query(Faculty).all()
        groups_map = {g.id: g for g in self.db.query(StudentGroup).all()}

        VALID_LAB_START_SLOTS = [0, 1, 2, 5, 6, 7] # 2-period consecutive lab block start slots

        if enrollments:
            for e in enrollments:
                c = courses_map.get(e.course_id)
                g = groups_map.get(e.student_group_id)
                if not c or not g:
                    continue
                s_count = e.enrolled_count or g.student_count or c.max_students
                fac_id = e.faculty_id if e.faculty_id else (faculties[(c.id * 7 + g.id * 3) % len(faculties)].id if faculties else 1)

                is_lab = (c.required_room_type == "Lab")
                sess_count = c.sessions_per_week if c.sessions_per_week else (1 if is_lab else 3)

                for sess in range(1, sess_count + 1):
                    var_id = f"{c.code}_G{g.id}_LabBlock{sess}" if is_lab else f"{c.code}_G{g.id}_S{sess}"
                    var = Variable(
                        var_id=var_id,
                        course_id=c.id,
                        course_code=c.code,
                        session_num=sess,
                        faculty_id=fac_id,
                        student_group_id=g.id,
                        required_room_type=c.required_room_type,
                        student_count=s_count
                    )
                    self.variables.append(var)
                    self.var_map[var_id] = var

                    req_cap = 30 if is_lab else s_count
                    legal_values = []

                    # Assign a stable Home Classroom for each section
                    lecture_rooms = [r for r in self.rooms_list if r.room_type == "Lecture" and r.capacity >= req_cap]
                    home_room_id = lecture_rooms[(g.id * 3) % len(lecture_rooms)].id if (not is_lab and lecture_rooms) else None

                    sorted_rooms = sorted(self.rooms_list, key=lambda r: (0 if r.id == home_room_id else 1, r.name))

                    for day in range(self.days):
                        slots_to_check = VALID_LAB_START_SLOTS if is_lab else [s for s in range(self.slots_per_day) if s != 4]
                        for slot in slots_to_check:
                            t_slots = [slot, slot + 1] if is_lab else [slot]
                            for r in sorted_rooms:
                                if all((day, ts, r.id) not in self.external_occupied_slots for ts in t_slots):
                                    if r.room_type == c.required_room_type and r.capacity >= req_cap:
                                        legal_values.append(Value(day=day, slot=slot, room_id=r.id, room_name=r.name, target_slots=t_slots))

                    self.domains[var_id] = legal_values
        else:
            for c in courses:
                s_count = c.max_students
                fac_id = faculties[0].id if faculties else 1
                group_id = 1


                for sess in range(1, c.sessions_per_week + 1):
                    var_id = f"{c.code}_G{group_id}_S{sess}"
                    var = Variable(
                        var_id=var_id,
                        course_id=c.id,
                        course_code=c.code,
                        session_num=sess,
                        faculty_id=fac_id,
                        student_group_id=group_id,
                        required_room_type=c.required_room_type,
                        student_count=s_count
                    )
                    self.variables.append(var)
                    self.var_map[var_id] = var

                    req_cap = 30 if c.required_room_type == "Lab" else s_count
                    legal_values = []
                    for day in range(self.days):
                        for slot in range(self.slots_per_day):
                            if slot == 4: # Reserved for Institutional Lunch Break (12:35 - 13:25)
                                continue
                            for r in self.rooms_list:
                                if (day, slot, r.id) not in self.external_occupied_slots:
                                    if r.room_type == c.required_room_type and r.capacity >= req_cap:
                                        legal_values.append(Value(day=day, slot=slot, room_id=r.id, room_name=r.name))

                    self.domains[var_id] = legal_values

        groups_list = self.db.query(StudentGroup).all()
        base_to_groups = {}
        for g in groups_list:
            base_name = g.name.replace(" (G1)", "").replace(" (G2)", "").strip()
            key = (g.department_id, g.semester_num, base_name)
            if key not in base_to_groups:
                base_to_groups[key] = {}
            if "(G1)" in g.name:
                base_to_groups[key]["G1"] = g.id
            elif "(G2)" in g.name:
                base_to_groups[key]["G2"] = g.id
            else:
                base_to_groups[key]["FULL"] = g.id

        self.group_blocks_map = {}
        for key, sub in base_to_groups.items():
            full_id = sub.get("FULL")
            g1_id = sub.get("G1")
            g2_id = sub.get("G2")

            if full_id:
                self.group_blocks_map[full_id] = {id_ for id_ in [full_id, g1_id, g2_id] if id_}
            if g1_id:
                self.group_blocks_map[g1_id] = {id_ for id_ in [g1_id, full_id] if id_}
            if g2_id:
                self.group_blocks_map[g2_id] = {id_ for id_ in [g2_id, full_id] if id_}

        course_groups = {}
        for e in enrollments:
            if e.course_id not in course_groups:
                course_groups[e.course_id] = set()
            course_groups[e.course_id].add(e.student_group_id)

        c_ids = list(courses_map.keys())
        for i in range(len(c_ids)):
            for j in range(i + 1, len(c_ids)):
                id1, id2 = c_ids[i], c_ids[j]
                if course_groups.get(id1, set()).intersection(course_groups.get(id2, set())):
                    self.conflict_edges.add((id1, id2))
                    self.conflict_edges.add((id2, id1))

        # MRV Heuristic: Schedule Lab courses first (more constrained), then Lecture courses
        self.variables.sort(key=lambda v: (0 if v.required_room_type == "Lab" else 1, v.student_group_id))

    def explain_unfeasibility(self) -> Dict[str, Any]:
        """Analyzes exact hard constraint bottlenecks when CSP solver returns 0 solutions."""
        max_slots = self.days * (self.slots_per_day - 1)
        issues = []
        recommendations = []

        # 1. Analyze Section Workload
        group_counts: Dict[int, int] = {}
        for v in self.variables:
            group_counts[v.student_group_id] = group_counts.get(v.student_group_id, 0) + 1

        groups_map = {g.id: g.name for g in self.db.query(StudentGroup).all()}
        for g_id, cnt in group_counts.items():
            if cnt > max_slots:
                g_name = groups_map.get(g_id, f"Group {g_id}")
                issues.append(f"Overload Bottleneck: Section '{g_name}' requires {cnt} sessions per week, exceeding maximum weekly slots ({max_slots}).")
                recommendations.append(f"Reduce course sessions for section '{g_name}' to under {max_slots} sessions/week.")

        return {
            "is_feasible": len(issues) == 0,
            "issues": issues,
            "recommendations": recommendations
        }

    def is_consistent(self, var: Variable, val: Value, assignment: Dict[str, Value]) -> bool:
        d, r_id, f_id, g_id = val.day, val.room_id, var.faculty_id, var.student_group_id
        val_slots = getattr(val, "target_slots", [val.slot])

        if any(ts == 4 for ts in val_slots): # Reserved Lunch Break
            return False

        if any((d, ts, r_id) in self.external_occupied_slots for ts in val_slots):
            return False

        blocked_groups = self.group_blocks_map.get(g_id, {g_id})

        for other_id, other_val in assignment.items():
            if other_val.day == d:
                other_slots = getattr(other_val, "target_slots", [other_val.slot])
                if any(ts in other_slots for ts in val_slots):
                    other_var = self.var_map.get(other_id)
                    if not other_var:
                        continue
                    if other_val.room_id == r_id or other_var.faculty_id == f_id or other_var.student_group_id in blocked_groups:
                        return False
        return True

    def solve(self) -> Optional[Dict[str, Value]]:
        sols = self.solve_multiple(count=1)
        return sols[0] if sols else None

    def solve_multiple(self, count: int = 2) -> List[Dict[str, Value]]:
        solutions = []

        for offset in range(count):
            sol = {}
            occ_rooms = set()
            occ_faculty = set()
            occ_groups = set()

            group_day_counters: Dict[int, int] = {}

            VALID_LAB_START_SLOTS = [0, 1, 2, 5, 6, 7]

            for var in self.variables:
                g_id = var.student_group_id
                f_id = var.faculty_id
                r_type = var.required_room_type
                req_cap = 30 if r_type == "Lab" else var.student_count
                blocked = self.group_blocks_map.get(g_id, {g_id})

                if g_id not in group_day_counters:
                    group_day_counters[g_id] = (offset + g_id) % self.days

                assigned = False

                for day_step in range(self.days):
                    day = (group_day_counters[g_id] + day_step) % self.days
                    slots_to_check = VALID_LAB_START_SLOTS if r_type == "Lab" else [s for s in range(self.slots_per_day) if s != 4]

                    for slot in slots_to_check:
                        t_slots = [slot, slot + 1] if r_type == "Lab" else [slot]

                        if any((day, ts, f_id) in occ_faculty or any((day, ts, bg_id) in occ_groups for bg_id in blocked) for ts in t_slots):
                            continue

                        valid_rooms = [
                            r for r in self.rooms_list
                            if r.room_type == r_type
                            and r.capacity >= req_cap
                            and all((day, ts, r.id) not in occ_rooms and (day, ts, r.id) not in self.external_occupied_slots for ts in t_slots)
                        ]

                        if valid_rooms:
                            chosen_room = valid_rooms[(offset + len(sol)) % len(valid_rooms)]
                            val = Value(day=day, slot=slot, room_id=chosen_room.id, room_name=chosen_room.name, target_slots=t_slots)
                            sol[var.var_id] = val
                            for ts in t_slots:
                                occ_rooms.add((day, ts, chosen_room.id))
                                occ_faculty.add((day, ts, f_id))
                                for bg_id in blocked:
                                    occ_groups.add((day, ts, bg_id))
                            group_day_counters[g_id] = (day + 1) % self.days
                            assigned = True
                            break
                    if assigned:
                        break

                if not assigned:
                    for day in range(self.days):
                        slots_to_check = VALID_LAB_START_SLOTS if r_type == "Lab" else [s for s in range(self.slots_per_day) if s != 4]
                        for slot in slots_to_check:
                            t_slots = [slot, slot + 1] if r_type == "Lab" else [slot]
                            if any((day, ts, f_id) in occ_faculty or any((day, ts, bg_id) in occ_groups for bg_id in blocked) for ts in t_slots):
                                continue

                            for r in self.rooms_list:
                                if r.room_type == r_type and r.capacity >= req_cap:
                                    if all((day, ts, r.id) not in occ_rooms and (day, ts, r.id) not in self.external_occupied_slots for ts in t_slots):
                                        val = Value(day=day, slot=slot, room_id=r.id, room_name=r.name, target_slots=t_slots)
                                        sol[var.var_id] = val
                                        for ts in t_slots:
                                            occ_rooms.add((day, ts, r.id))
                                            occ_faculty.add((day, ts, f_id))
                                            for bg_id in blocked:
                                                occ_groups.add((day, ts, bg_id))
                                        assigned = True
                                        break
                            if assigned:
                                break
                        if assigned:
                            break

            if len(sol) == len(self.variables):
                solutions.append(sol)

        return solutions
