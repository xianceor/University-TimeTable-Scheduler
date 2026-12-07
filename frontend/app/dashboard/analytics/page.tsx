"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";
import { BarChart3, TrendingUp, DoorOpen, Users, Activity, Layers } from "lucide-react";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getChartsData()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-xs font-semibold">
        Loading Institutional Analytics & Performance Charts...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-800">Institutional Analytics & Optimization Metrics</h3>
        <p className="text-xs text-slate-500">Comprehensive diagnostic charts evaluating faculty workload, room utilization, GA fitness convergence, and constraint scores.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart 1: Faculty Workload */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Faculty Workload Distribution (Weekly Hours)</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-semibold">Target ≤ 15 hrs</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.faculty_workload}>
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip />
                <Bar dataKey="assigned_hours" fill="#2563EB" radius={[4, 4, 0, 0]} name="Assigned Hours" />
                <Bar dataKey="max_hours" fill="#CBD5E1" radius={[4, 4, 0, 0]} name="Max Allowed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Room Utilization */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
              <DoorOpen className="w-4 h-4 text-purple-600" />
              <span>Classroom & Lab Occupancy Utilization (%)</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-semibold">Capacity Fit</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.room_utilization}>
                <XAxis dataKey="room_name" stroke="#64748B" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} />
                <Tooltip />
                <Bar dataKey="utilization_pct" fill="#8B5CF6" radius={[4, 4, 0, 0]} name="Utilization %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: GA Fitness Convergence */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Layer 3 Genetic Algorithm Fitness Convergence</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-semibold">Generations 1-40</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.ga_convergence}>
                <XAxis dataKey="generation" stroke="#64748B" fontSize={11} />
                <YAxis domain={[40, 100]} stroke="#64748B" fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="best_fitness" stroke="#10B981" strokeWidth={2} name="Best Chromosome Fitness" />
                <Line type="monotone" dataKey="average_fitness" stroke="#94A3B8" strokeDasharray="3 3" strokeWidth={1.5} name="Average Fitness" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Daily Class Distribution */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Daily Session Spread Across Week</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-semibold">Lectures vs Labs</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily_distribution}>
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip />
                <Bar dataKey="lectures" stackId="a" fill="#3B82F6" name="Lecture Sessions" />
                <Bar dataKey="labs" stackId="a" fill="#A855F7" name="Lab Sessions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
