"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  BookOpen, Users, Building2, DoorOpen, GraduationCap, Calendar,
  ShieldCheck, AlertTriangle, CheckCircle2, TrendingUp, Cpu, Table, ArrowRight
} from "lucide-react";

export default function DashboardPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboardSummary()
      .then(setSummary)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-xs font-semibold">
        Loading System Dashboard Data...
      </div>
    );
  }

  const statCards = [
    { label: "Total Courses", value: summary?.total_courses || 0, icon: BookOpen, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Faculty Members", value: summary?.total_faculty || 0, icon: Users, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Departments", value: summary?.total_departments || 0, icon: Building2, color: "text-slate-700", bg: "bg-slate-100" },
    { label: "Classrooms & Labs", value: summary?.total_rooms || 0, icon: DoorOpen, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Student Groups", value: summary?.total_student_groups || 0, icon: GraduationCap, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Generated Schedules", value: summary?.total_timetables || 0, icon: Calendar, color: "text-purple-600", bg: "bg-purple-50" },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white rounded-2xl p-6 shadow-md border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-medium mb-2 border border-blue-400/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Guaranteed Conflict-Free CSP Engine</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">University Timetable Management System</h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Hybrid CSP + Genetic Algorithm scheduling framework for Sharda University. Generates hard-constraint feasible base timetables using AC-3 & MRV backtracking, followed by adaptive soft constraint optimization.
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/dashboard/generator"
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2"
          >
            <Cpu className="w-4 h-4" />
            <span>Generate Schedule</span>
          </Link>
          <Link
            href="/dashboard/timetable"
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-all flex items-center gap-2"
          >
            <Table className="w-4 h-4" />
            <span>View Schedule</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((st, idx) => {
          const Icon = st.icon;
          return (
            <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">{st.label}</span>
                <div className={`p-2 rounded-lg ${st.bg} ${st.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-bold text-slate-800 mt-3">{st.value}</p>
            </div>
          );
        })}
      </div>

      {/* Algorithm Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Hard Conflicts</span>
            <AlertTriangle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{summary?.conflict_count || 0}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">100% Conflict-Free Base</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Constraint Satisfaction</span>
            <CheckCircle2 className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{summary?.constraint_satisfaction_pct ?? 0}%</p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Hard & Soft Aggregated</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Room Utilization</span>
            <TrendingUp className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{summary?.room_utilization_pct ?? 0}%</p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Capacity Efficiency Ratio</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Optimization Score</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{summary?.optimization_score ?? 0}</p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Layer 3 Adaptive GA Fitness</p>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            01
          </div>
          <h3 className="font-bold text-sm text-slate-800">Layer 1: Conflict Graph</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Construct network graphs from student enrollment records to detect course clashes before scheduling.
          </p>
          <Link href="/dashboard/conflict-graph" className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 pt-2">
            <span>View Conflict Graph</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            02
          </div>
          <h3 className="font-bold text-sm text-slate-800">Layer 2 & 3: Timetable Engine</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Execute AC-3 arc consistency domain pruning, MRV backtracking, and adaptive genetic algorithm optimization.
          </p>
          <Link href="/dashboard/generator" className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 pt-2">
            <span>Run AI Solver Engine</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            03
          </div>
          <h3 className="font-bold text-sm text-slate-800">Institutional Exports</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Download finalized conflict-free timetables in high-resolution PDF grid, formatted Excel (.xlsx), or CSV.
          </p>
          <Link href="/dashboard/exports" className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 hover:text-purple-700 pt-2">
            <span>Open Export Center</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
