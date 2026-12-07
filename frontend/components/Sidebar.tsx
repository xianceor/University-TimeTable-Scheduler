"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Building2,
  DoorOpen,
  GraduationCap,
  Calendar,
  UploadCloud,
  Network,
  Sliders,
  Cpu,
  Table,
  BarChart3,
  Download,
  FileText,
  HelpCircle,
  Settings,
  LogOut,
  Sparkles
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Courses", href: "/dashboard/courses", icon: BookOpen },
  { label: "Faculty", href: "/dashboard/faculty", icon: Users },
  { label: "Departments", href: "/dashboard/departments", icon: Building2 },
  { label: "Rooms", href: "/dashboard/rooms", icon: DoorOpen },
  { label: "Student Groups", href: "/dashboard/student-groups", icon: GraduationCap },
  { label: "Semesters", href: "/dashboard/semesters", icon: Calendar },
  { label: "Enrollment Upload", href: "/dashboard/enrollment", icon: UploadCloud },
  { label: "Conflict Graph (L1)", href: "/dashboard/conflict-graph", icon: Network },
  { label: "Constraint Management", href: "/dashboard/constraints", icon: Sliders },
  { label: "Timetable Generator", href: "/dashboard/generator", icon: Cpu },
  { label: "Timetable Grid", href: "/dashboard/timetable", icon: Table },
  { label: "Journal Paper Results", href: "/dashboard/journal-results", icon: FileText },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Export Center", href: "/dashboard/exports", icon: Download },
  { label: "Terms & Help Guide", href: "/dashboard/help", icon: HelpCircle },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen fixed left-0 top-0 border-r border-slate-800 z-30 font-sans shadow-xl">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-500/20">
          U
        </div>
        <div>
          <h1 className="font-semibold text-slate-100 text-sm tracking-tight leading-none">
            Sharda University
          </h1>
          <p className="text-[11px] text-slate-400 font-medium mt-1">
            Timetable AI System
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 custom-scrollbar">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navigation Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? "bg-blue-600/90 text-white font-semibold shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-xs font-bold text-blue-200">
              AD
            </div>
            <div className="truncate">
              <p className="text-xs font-medium text-slate-200 truncate">Administrator</p>
              <p className="text-[10px] text-slate-400 truncate">Dean Academics</p>
            </div>
          </div>
          <Link href="/login" className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800 transition-colors" title="Logout">
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
