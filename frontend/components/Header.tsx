"use client";

import { usePathname } from "next/navigation";
import { Bell, Search, ShieldCheck, Sparkles } from "lucide-react";

export default function Header() {
  const pathname = usePathname();

  // Compute title from route
  const titleMap: Record<string, string> = {
    "/dashboard": "System Overview Dashboard",
    "/dashboard/courses": "Course Management",
    "/dashboard/faculty": "Faculty & Preference Management",
    "/dashboard/departments": "Department Management",
    "/dashboard/rooms": "Room Capacity & Equipment Management",
    "/dashboard/student-groups": "Student Groups & Semesters",
    "/dashboard/semesters": "Academic Semester Configuration",
    "/dashboard/enrollment": "Student Enrollment & File Import",
    "/dashboard/conflict-graph": "Layer 1: Enrollment Conflict Graph",
    "/dashboard/constraints": "Layer 2/3: Hard & Soft Constraint Rules",
    "/dashboard/generator": "Timetable Generation Engine (CSP + GA)",
    "/dashboard/timetable": "Interactive Timetable Grid & Filter Views",
    "/dashboard/analytics": "Institutional Performance Analytics",
    "/dashboard/exports": "Schedule Export & Publishing Center",
    "/dashboard/help": "Project Glossary & Graph Explanations",
    "/dashboard/settings": "System Settings & Parameters",
  };

  const title = titleMap[pathname] || "Timetable Management System";

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 sticky top-0 z-20 flex items-center justify-between px-8 shadow-xs">
      <div>
        <h2 className="text-base font-bold text-slate-800 tracking-tight">{title}</h2>
        <p className="text-[11px] text-slate-500 font-medium">Final Year B.Tech Project • Hybrid CSP-GA Architecture</p>
      </div>

      <div className="flex items-center gap-4">
        {/* Status Badge */}
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Local Engine Connected</span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2 text-slate-400">
          <button className="p-2 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            <Bell className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
