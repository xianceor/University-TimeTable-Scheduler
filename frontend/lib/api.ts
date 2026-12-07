import {
  Department, Course, Faculty, Room, StudentGroup, Semester, Enrollment,
  ConstraintConfig, Timetable, ConflictGraph, CSVImportPreview
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errData.detail || "API Request failed");
  }
  return res.json();
}

export const api = {
  // Auth
  login: async (username: string, password: string) => {
    return fetchJSON<{ access_token: string; user: any }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  // Dashboard & Analytics
  getDashboardSummary: () => fetchJSON<any>("/analytics/dashboard-summary"),
  getChartsData: () => fetchJSON<any>("/analytics/charts-data"),
  verifyConstraints: (timetableId?: number) => fetchJSON<any>(`/analytics/verify-constraints${timetableId ? `?timetable_id=${timetableId}` : ''}`),

  // Database Erase & Reset Controls
  clearDatabase: () => fetchJSON<{ status: string; message: string }>("/database/clear", { method: "DELETE" }),
  resetDatabase: () => fetchJSON<{ status: string; message: string }>("/database/reset", { method: "DELETE" }),

  // Departments
  getDepartments: () => fetchJSON<Department[]>("/departments"),
  createDepartment: (data: Partial<Department>) =>
    fetchJSON<Department>("/departments", { method: "POST", body: JSON.stringify(data) }),

  // Courses
  getCourses: () => fetchJSON<Course[]>("/courses"),
  createCourse: (data: Partial<Course>) =>
    fetchJSON<Course>("/courses", { method: "POST", body: JSON.stringify(data) }),

  // Faculty
  getFaculty: () => fetchJSON<Faculty[]>("/faculty"),
  createFaculty: (data: Partial<Faculty>) =>
    fetchJSON<Faculty>("/faculty", { method: "POST", body: JSON.stringify(data) }),

  // Rooms
  getRooms: () => fetchJSON<Room[]>("/rooms"),
  createRoom: (data: Partial<Room>) =>
    fetchJSON<Room>("/rooms", { method: "POST", body: JSON.stringify(data) }),

  // Student Groups
  getStudentGroups: () => fetchJSON<StudentGroup[]>("/student-groups"),
  createStudentGroup: (data: Partial<StudentGroup>) =>
    fetchJSON<StudentGroup>("/student-groups", { method: "POST", body: JSON.stringify(data) }),

  // Semesters
  getSemesters: () => fetchJSON<Semester[]>("/semesters"),
  createSemester: (data: Partial<Semester>) =>
    fetchJSON<Semester>("/semesters", { method: "POST", body: JSON.stringify(data) }),

  // Enrollments
  getEnrollments: () => fetchJSON<Enrollment[]>("/enrollments"),
  createEnrollment: (data: Partial<Enrollment>) =>
    fetchJSON<Enrollment>("/enrollments", { method: "POST", body: JSON.stringify(data) }),

  // Constraints
  getConstraints: () => fetchJSON<ConstraintConfig[]>("/constraints"),
  updateConstraint: (code: string, data: { weight?: number; is_hard?: boolean }) =>
    fetchJSON<ConstraintConfig>(`/constraints/${code}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Conflict Graph (Layer 1)
  getConflictGraph: () => fetchJSON<ConflictGraph>("/graph/conflict-graph"),

  // Solver (Layer 2 & 3)
  generateTimetable: (params: { name?: string; semester_id?: number; run_ga_optimization?: boolean; ga_generations?: number; pop_size?: number }) =>
    fetchJSON<Timetable>("/solver/generate", { method: "POST", body: JSON.stringify(params) }),

  // Timetables
  getTimetables: () => fetchJSON<Timetable[]>("/timetables"),
  getTimetableById: (id: number) => fetchJSON<Timetable>(`/timetables/${id}`),

  // Benchmark & Official Comparison
  getBenchmarkComparison: (timetableId?: number) => fetchJSON<any>(`/benchmark/compare${timetableId ? `?ai_timetable_id=${timetableId}` : ''}`),
  getEmpiricalBenchmarks: () => fetchJSON<any>("/benchmark/experiments"),

  // File Upload Preview & Validation
  previewUpload: async (entityType: string, file: File): Promise<CSVImportPreview> => {
    const formData = new FormData();
    formData.append("entity_type", entityType);
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/upload/preview`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Upload failed" }));
      throw new Error(err.detail || "Upload validation failed");
    }
    return res.json();
  },
  resolveUpload: async (entityType: string, file: File): Promise<{
    preview: CSVImportPreview;
    changes: string[];
    resolved_data: Record<string, any>[];
  }> => {
    const formData = new FormData();
    formData.append("entity_type", entityType);
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/upload/resolve`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Conflict resolution failed" }));
      throw new Error(err.detail || "Conflict resolution failed");
    }
    return res.json();
  },

  // 1-Click Excel Upload & Timetable Generation
  importAndGenerate: async (entityType: string, file: File): Promise<Timetable> => {
    const formData = new FormData();
    formData.append("entity_type", entityType);
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/upload/import-and-generate`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Import & generation failed" }));
      const detailMsg = typeof err.detail === "object" ? JSON.stringify(err.detail) : (err.detail || "Import & generation failed");
      throw new Error(detailMsg);
    }
    return res.json();
  },

  // Export URLs
  getExportUrl: (timetableId: number, format: "pdf" | "excel" | "csv") =>
    `${API_BASE}/timetables/${timetableId}/export/${format}`,
};
