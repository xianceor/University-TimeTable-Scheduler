"use client";

import { HelpCircle, BookOpen, Network, Cpu, BarChart3, ShieldCheck } from "lucide-react";

export default function HelpPage() {
  const graphsHelp = [
    {
      title: "1. Enrollment Conflict Graph (Layer 1)",
      what: "Displays courses as nodes and shared student enrollments as connecting edges.",
      how: "Calculated by intersecting student group course enrollment sets in SQLite/PostgreSQL. An edge is drawn if at least 1 student group takes both courses.",
      ideal: "Minimal node degrees and low edge density. Max degree indicates the hardest course to schedule.",
      interpret: "Courses connected by an edge MUST NOT be assigned to the same day and time period."
    },
    {
      title: "2. Faculty Workload Distribution Bar Chart",
      what: "Shows the total teaching hours assigned to each instructor compared against their maximum weekly contract hours.",
      how: "Aggregates scheduled timetable slots per faculty ID: Assigned Hours = Count(Slots where faculty_id = X).",
      ideal: "Balanced workload across all instructors where assigned hours <= max contract hours (typically 12-15 hrs/wk).",
      interpret: "Bars exceeding max contract limit signal faculty overload, requiring redistribution."
    },
    {
      title: "3. Classroom & Lab Occupancy Utilization Chart",
      what: "Measures the percentage of total available weekly time slots during which a room is actively hosting a class.",
      how: "Utilization % = (Total Booked Slots / Total Available Weekly Slots [30]) * 100.",
      ideal: "70% to 85% occupancy. 100% leaves zero maintenance buffer, while <50% indicates wasteful room allocation.",
      interpret: "Higher percentages mean efficient space utilization across university campus buildings."
    },
    {
      title: "4. Layer 3 Genetic Algorithm Fitness Convergence Line Chart",
      what: "Tracks fitness progression over 40 generations during soft constraint optimization.",
      how: "Evaluates multi-objective fitness function combining faculty preferences, session spread, idle gap penalties, and room occupancy fit.",
      ideal: "Monotonically increasing curve plateauing near 85-95% fitness.",
      interpret: "Rising curve demonstrates that the adaptive mutation & crossover operators are successfully optimizing schedule quality."
    },
    {
      title: "5. Constraint Satisfaction Breakdown Chart",
      what: "Displays individual satisfaction scores for all 5 Hard Constraints and 4 Soft Constraints.",
      how: "Hard Constraints return binary 100% or 0%. Soft constraints evaluate normalized satisfaction ratios (0-100%).",
      ideal: "Hard Constraints MUST be 100%. Soft Constraints should average >85%.",
      interpret: "Identifies specific institutional preference areas (e.g. instructor idle gaps) that require weight adjustment."
    },
    {
      title: "6. Daily Session Spread Stacked Bar Chart",
      what: "Shows the breakdown of Lecture vs Lab sessions scheduled across Monday to Friday.",
      how: "Groups scheduled slots by day of week and room type attribute.",
      ideal: "Even bell-shaped or uniform distribution across Monday-Friday to prevent student fatigue.",
      interpret: "Prevents heavy clustering of classes on 1-2 days."
    }
  ];

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h3 className="text-sm font-bold text-slate-800">System Documentation & Graph Interpretation Guide</h3>
        <p className="text-xs text-slate-500">Detailed explanations of all analytical charts, algorithmic calculations, and ideal target thresholds.</p>
      </div>

      <div className="space-y-6">
        {graphsHelp.map((g, idx) => (
          <div key={idx} className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs space-y-3">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>{g.title}</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                <span className="font-bold text-slate-700 block text-[11px] text-blue-900">What It Shows</span>
                <p className="text-slate-600 leading-relaxed">{g.what}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                <span className="font-bold text-slate-700 block text-[11px] text-blue-900">How Calculated</span>
                <p className="text-slate-600 leading-relaxed">{g.how}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                <span className="font-bold text-slate-700 block text-[11px] text-emerald-800">Ideal Values</span>
                <p className="text-slate-600 leading-relaxed">{g.ideal}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                <span className="font-bold text-slate-700 block text-[11px] text-purple-800">How to Interpret</span>
                <p className="text-slate-600 leading-relaxed">{g.interpret}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
