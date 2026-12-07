export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string;
}

export interface Course {
  id: number;
  code: string;
  name: string;
  department_id: number;
  department_name?: string;
  credits: number;
  sessions_per_week: number;
  duration_hours: number;
  required_room_type: string;
  max_students: number;
}

export interface SlotPreference {
  day: number;
  slot: number;
}

export interface Faculty {
  id: number;
  name: string;
  email: string;
  department_id: number;
  department_name?: string;
  max_hours_per_week: number;
  max_hours_per_day: number;
  preferred_slots: SlotPreference[];
  unavailable_slots: SlotPreference[];
}

export interface Room {
  id: number;
  name: string;
  building: string;
  capacity: number;
  room_type: string;
  is_available: boolean;
}

export interface StudentGroup {
  id: number;
  name: string;
  department_id: number;
  department_name?: string;
  semester_num: number;
  student_count: number;
}

export interface Semester {
  id: number;
  name: string;
  academic_year: string;
  is_active: boolean;
  days_per_week: number;
  slots_per_day: number;
  slot_duration_mins: number;
}

export interface Enrollment {
  id: number;
  student_group_id: number;
  student_group_name?: string;
  course_id: number;
  course_code?: string;
  course_name?: string;
  enrolled_count: number;
}

export interface ConstraintConfig {
  id: number;
  code: string;
  name: string;
  is_hard: boolean;
  weight: number;
  category: string;
  description?: string;
}

export interface TimetableSlot {
  id: number;
  timetable_id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  faculty_id: number;
  faculty_name: string;
  room_id: number;
  room_name: string;
  student_group_id: number;
  student_group_name: string;
  day_of_week: number;
  slot_index: number;
  session_number: number;
  is_pinned?: boolean;
}

export interface Timetable {
  id: number;
  name: string;
  semester_id: number;
  status: string;
  conflict_count: number;
  constraint_satisfaction_pct: number;
  room_utilization_pct: number;
  workload_score: number;
  optimization_score: number;
  ga_generations: number;
  created_at: string;
  slots: TimetableSlot[];
}

export interface GraphNode {
  id: string;
  label: string;
  course_code: string;
  course_name: string;
  department: string;
  degree: number;
  enrolled_students: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
  shared_groups: string[];
}

export interface ConflictGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  total_courses: number;
  total_conflicts: number;
  max_degree: number;
  chromatic_number_lower_bound: number;
}

export interface ValidationIssue {
  row: number;
  field: string;
  message: string;
  severity: "error" | "warning";
}

export interface CSVImportPreview {
  entity_type: string;
  total_rows: number;
  valid_rows: number;
  error_count: number;
  warning_count: number;
  preview_data: Record<string, any>[];
  issues: ValidationIssue[];
}
