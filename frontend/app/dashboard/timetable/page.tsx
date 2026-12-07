"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Timetable, TimetableSlot, Faculty, Room, Department, StudentGroup, Semester } from "@/lib/types";
import { Table, Printer, User, DoorOpen, GraduationCap, AlertTriangle, RefreshCw, Cpu, Play, ShieldCheck, CheckCircle2, XCircle, Info, FileText, FileSpreadsheet } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const SLOTS = [
  { index: 0, time: "1 (9:00 - 9:50)" },
  { index: 1, time: "2 (9:55 - 10:45)" },
  { index: 2, time: "3 (10:50 - 11:40)" },
  { index: 3, time: "4 (11:45 - 12:35)" },
  { index: 4, time: "5 (12:35 - 13:25)" },
  { index: 5, time: "6 (13:25 - 14:15)" },
  { index: 6, time: "7 (14:20 - 15:10)" },
  { index: 7, time: "8 (15:15 - 16:05)" },
  { index: 8, time: "9 (16:05 - 16:55)" },
];

function TimetableGridContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryId = searchParams.get("id");

  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [viewMode, setViewMode] = useState<"weekly" | "section" | "faculty" | "room">("section");
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>([]);

  const [selectedSemesterId, setSelectedSemesterId] = useState<number | "all">("all");
  const [selectedGroupId, setSelectedGroupId] = useState<number | "all">("all");
  const [selectedFacultyId, setSelectedFacultyId] = useState<number | "all">("all");
  const [selectedRoomId, setSelectedRoomId] = useState<number | "all">("all");
  const [selectedSlot, setSelectedSlot] = useState<TimetableSlot | null>(null);

  const [reoptimizing, setReoptimizing] = useState(false);

  // Constraint Verification Report State
  const [verificationReport, setVerificationReport] = useState<any | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getTimetables(),
      api.getFaculty(),
      api.getRooms(),
      api.getDepartments(),
      api.getStudentGroups(),
      api.getSemesters()
    ])
      .then(([tList, fList, rList, dList, gList, sList]) => {
        setTimetables(tList);
        setFaculties(fList);
        setRooms(rList);
        setDepartments(dList);
        setStudentGroups(gList);
        setSemesters(sList);

        if (gList.length > 0) {
          setSelectedGroupId(gList[0].id);
        }

        if (queryId) {

          const found = tList.find((t) => t.id === Number(queryId));
          if (found) setTimetable(found);
          else if (tList.length > 0) setTimetable(tList[0]);
        } else if (tList.length > 0) {
          setTimetable(tList[0]);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [queryId]);

  const handleVerifyConstraints = async () => {
    setVerifying(true);
    try {
      const report = await api.verifyConstraints(timetable?.id);
      setVerificationReport(report);
      setShowVerificationModal(true);
    } catch (err: any) {
      alert(err.message || "Failed to verify constraints");
    } finally {
      setVerifying(false);
    }
  };

  const handleGenerateFresh = async () => {
    setGenerating(true);
    try {
      const activeSemId = typeof selectedSemesterId === "number" ? selectedSemesterId : 1;
      const res = await api.generateTimetable({
        name: `Automated Conflict-Free Schedule (${new Date().toLocaleTimeString()})`,
        semester_id: activeSemId,
        run_ga_optimization: true,
        ga_generations: 40,
        pop_size: 30
      });
      setTimetable(res);
      await loadData();
      alert("Fresh 100% conflict-free timetable generated and verified successfully!");
    } catch (err: any) {
      alert(err.message || "Failed to generate timetable");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-xs font-semibold">
        Loading Conflict-Free Timetable Grid...
      </div>
    );
  }

  if (!timetable && timetables.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-xl p-8 text-center space-y-4">
        <h3 className="text-base font-bold text-slate-800">No Timetables Generated Yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Click below to run the Layer 2 CSP Feasibility Engine & Layer 3 Genetic Algorithm to build your first timetable.
        </p>
        <button
          onClick={handleGenerateFresh}
          disabled={generating}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md inline-flex items-center gap-2"
        >
          {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
          <span>Generate First Timetable</span>
        </button>
      </div>
    );
  }

  const currentSlots = timetable?.slots || [];

  // Filter slots based on active mode & semester
  let filteredSlots = currentSlots;
  if (viewMode === "section" && selectedGroupId !== "all") {
    const targetGroup = studentGroups.find((g) => g.id === Number(selectedGroupId));
    if (targetGroup) {
      const baseName = targetGroup.name.replace(/\s*\(G[12]\)\s*/g, "").trim();
      const matchedGroupIds = new Set(
        studentGroups
          .filter((g) => g.name.replace(/\s*\(G[12]\)\s*/g, "").trim() === baseName)
          .map((g) => g.id)
      );
      filteredSlots = filteredSlots.filter((s) => matchedGroupIds.has(s.student_group_id));
    } else {
      filteredSlots = filteredSlots.filter((s) => s.student_group_id === Number(selectedGroupId));
    }
  } else if (viewMode === "faculty" && selectedFacultyId !== "all") {
    filteredSlots = filteredSlots.filter((s) => s.faculty_id === Number(selectedFacultyId));
  } else if (viewMode === "room" && selectedRoomId !== "all") {
    filteredSlots = filteredSlots.filter((s) => s.room_id === Number(selectedRoomId));
  }

  // Primary groups for Section dropdown
  const primaryGroups = studentGroups;


  // Map (day, slot) -> list of slots
  const slotGrid: Record<string, TimetableSlot[]> = {};
  filteredSlots.forEach((s) => {
    const key = `${s.day_of_week}_${s.slot_index}`;
    if (!slotGrid[key]) slotGrid[key] = [];
    slotGrid[key].push(s);
  });

  const handlePrint = () => {
    window.print();
  };

  const handleReoptimizeDisruption = async () => {
    if (!timetable || !selectedSlot) return;
    setReoptimizing(true);
    try {
      const res = await fetch(`http://localhost:8000/api/solver/reoptimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timetable_id: timetable.id,
          unavailable_faculty_ids: [selectedSlot.faculty_id],
          ga_generations: 20
        })
      }).then((r) => r.json());

      setTimetable(res);
      setSelectedSlot(null);
      alert("Timetable incrementally re-optimized after instructor disruption!");
    } catch (err: any) {
      alert(err.message || "Failed to re-optimize schedule");
    } finally {
      setReoptimizing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        {/* Left: View Mode Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          {[
            { id: "section", label: "Section / Cohort View", icon: GraduationCap },
            { id: "weekly", label: "All Weekly", icon: Table },
            { id: "faculty", label: "Faculty View", icon: User },
            { id: "room", label: "Room View", icon: DoorOpen },
          ].map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                onClick={() => setViewMode(mode.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  viewMode === mode.id
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Dynamic Dropdowns & Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Section Filter */}
          {viewMode === "section" && (
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
            >
              <option value="all">All Student Sections / Cohorts</option>
              {primaryGroups.map((g) => {
                const baseName = g.name.replace(/\s*\(G[12]\)\s*/g, "").trim();
                const matchedIds = new Set(
                  studentGroups
                    .filter((sg) => sg.name.replace(/\s*\(G[12]\)\s*/g, "").trim() === baseName)
                    .map((sg) => sg.id)
                );
                const groupSlotCount = currentSlots.filter((s) => matchedIds.has(s.student_group_id)).length;
                return (
                  <option key={g.id} value={g.id}>
                    {g.name} ({groupSlotCount > 0 ? `${groupSlotCount} Classes/Wk` : `${g.student_count} Students`})
                  </option>
                );
              })}
            </select>
          )}

          {/* Faculty Filter */}
          {viewMode === "faculty" && (
            <select
              value={selectedFacultyId}
              onChange={(e) => setSelectedFacultyId(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
            >
              <option value="all">All Instructors</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} (ID: {f.id})
                </option>
              ))}
            </select>
          )}

          {/* Room Filter */}
          {viewMode === "room" && (
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
            >
              <option value="all">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.room_type})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleVerifyConstraints}
            disabled={verifying}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            {verifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>Verify Constraints</span>
          </button>

          <button
            onClick={handleGenerateFresh}
            disabled={generating}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
            <span>Run AI CSP+GA Solver</span>
          </button>

          <button
            onClick={() => {
              if (!timetable) return;
              const url = api.getExportUrl(timetable.id, "pdf");
              const link = document.createElement("a");
              link.href = url;
              link.target = "_blank";
              link.download = `timetable_${timetable.id}.pdf`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={() => {
              if (!timetable) return;
              const url = api.getExportUrl(timetable.id, "excel");
              const link = document.createElement("a");
              link.href = url;
              link.target = "_blank";
              link.download = `timetable_${timetable.id}.xlsx`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Friendly</span>
          </button>
        </div>
      </div>

      {/* Printable Schedule Title Header */}
      <div className="hidden print:block text-center mb-6">
        <h1 className="text-xl font-bold text-slate-900">SCHOOL OF COMPUTING SCIENCE & ENGINEERING</h1>
        <p className="text-sm font-semibold text-slate-700">Department of Computer Science & Engineering</p>
        <p className="text-xs text-slate-600 mt-1">TIME TABLE ODD SEMESTER 2026 - 2027</p>
      </div>

      {/* Main Timetable Schedule Grid */}
      <div className="bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-sm">
              SU
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider">{timetable?.name}</h3>
              <p className="text-[11px] text-slate-300 font-medium">Department of Computer Science & Engineering • Odd Semester 2026 - 2027</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
              {timetable?.status || "Published"} ({timetable?.slots?.length || 0} Sessions)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-3 w-28 border-r border-slate-200">Day / Period</th>
                {SLOTS.map((s) => (
                  <th key={s.index} className="py-2.5 px-2 border-r border-slate-200 last:border-r-0 text-[11px]">
                    <div>Period {s.index + 1}</div>
                    <div className="text-[9px] font-medium text-slate-500">{s.time.split(" ")[1] + " " + s.time.split(" ")[2] + " " + s.time.split(" ")[3]}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {DAYS.map((dayName, dayIdx) => (
                <tr key={dayName} className="h-28">
                  <td className="bg-slate-800 text-white font-extrabold text-sm py-2 px-3 border-r border-slate-700">
                    {dayName.substring(0, 2)}
                  </td>

                  {SLOTS.map((slot) => {
                    const cellSlots = slotGrid[`${dayIdx}_${slot.index}`] || [];

                    return (
                      <td key={slot.index} className="p-1 border-r border-slate-200 last:border-r-0 align-top">
                        {cellSlots.length === 0 ? (
                          <div className="h-full rounded-lg bg-slate-50/40 border border-dashed border-slate-100 flex items-center justify-center text-[10px] text-slate-300 font-medium">
                            —
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {cellSlots.map((s) => (
                              <div
                                key={s.id}
                                onClick={() => setSelectedSlot(s)}
                                className="p-2 rounded-md bg-blue-50/90 border border-blue-200 text-left shadow-2xs hover:border-blue-500 cursor-pointer transition-all hover:bg-blue-100"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-[11px] text-blue-900 truncate">{s.course_code}</span>
                                  <div className="flex items-center gap-1">
                                    {s.student_group_name && (s.student_group_name.includes("(G1)") || s.student_group_name.includes("(G2)")) && (
                                      <span className="text-[9px] font-extrabold px-1 rounded bg-purple-100 text-purple-800">
                                        {s.student_group_name.includes("(G1)") ? "G1" : "G2"}
                                      </span>
                                    )}
                                    <span className="text-[9px] font-bold px-1 rounded bg-blue-100 text-blue-800 truncate">
                                      {s.room_name}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[10px] font-semibold text-slate-800 truncate">{s.course_name}</p>
                                <div className="flex items-center justify-between text-[9px] text-slate-500 pt-0.5 border-t border-blue-100/60">
                                  <span className="font-medium text-slate-700 truncate">{s.faculty_name}</span>
                                  <span className="font-bold text-slate-900 truncate">{s.faculty_id || ''}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Constraint Verification Report Modal */}
      {showVerificationModal && verificationReport && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                  verificationReport.hard_violations_count === 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                }`}>
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Constraint Verification Report</h3>
                  <p className="text-xs text-slate-500">{verificationReport.timetable_name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowVerificationModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm px-2 py-1"
              >
                ✕
              </button>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Sessions</span>
                <span className="text-base font-extrabold text-slate-800 block">{verificationReport.total_slots}</span>
              </div>
              <div className={`p-3 border rounded-xl ${verificationReport.hard_violations_count === 0 ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-red-50 border-red-200 text-red-900"}`}>
                <span className="text-[10px] font-bold uppercase block opacity-80">Hard Violations</span>
                <span className="text-base font-extrabold block">{verificationReport.hard_violations_count}</span>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
                <span className="text-[10px] font-bold uppercase text-blue-500 block">Hard Compliance</span>
                <span className="text-base font-extrabold block">{verificationReport.hard_compliance_pct}%</span>
              </div>
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-purple-900">
                <span className="text-[10px] font-bold uppercase text-purple-500 block">Soft Satisfaction</span>
                <span className="text-base font-extrabold block">{verificationReport.soft_satisfaction_pct}%</span>
              </div>
            </div>

            {/* Checks Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Individual Constraint Evaluation Results:</h4>
              <div className="space-y-2">
                {verificationReport.checks.map((chk: any) => (
                  <div key={chk.code} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {chk.status === "PASSED" || chk.status === "OPTIMAL" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500" />
                        )}
                        <span className="font-bold text-xs text-slate-800">{chk.name}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${chk.is_hard ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-800"}`}>
                          {chk.is_hard ? "Hard Constraint" : "Soft Preference"}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        chk.status === "PASSED" || chk.status === "OPTIMAL" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                      }`}>
                        {chk.status} ({chk.violations_count} issues)
                      </span>
                    </div>

                    {chk.details && chk.details.length > 0 && (
                      <div className="pl-6 text-[11px] text-slate-600 space-y-0.5">
                        {chk.details.map((d: string, idx: number) => (
                          <div key={idx} className="flex items-center gap-1.5 text-slate-500">
                            <span>•</span>
                            <span>{d}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* AI Repair CTA */}
            {verificationReport.hard_violations_count > 0 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-blue-900">Resolve Violations with AI Solver?</h4>
                  <p className="text-[11px] text-blue-700">Run the 2-stage hybrid CSP + GA algorithm to achieve 100% hard constraint feasibility.</p>
                </div>
                <button
                  onClick={() => {
                    setShowVerificationModal(false);
                    handleGenerateFresh();
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs whitespace-nowrap"
                >
                  Run AI Constraint Repair
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected Slot Inspector Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  {selectedSlot.course_code}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1">{selectedSlot.course_name}</h3>
              </div>
              <button
                onClick={() => setSelectedSlot(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Assigned Instructor:</span>
                <span className="font-bold text-slate-800">{selectedSlot.faculty_name} (ID: {selectedSlot.faculty_id})</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Classroom / Lab:</span>
                <span className="font-bold text-slate-800">{selectedSlot.room_name}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Student Section / Cohort:</span>
                <span className="font-bold text-slate-800">{selectedSlot.student_group_name}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Schedule Slot:</span>
                <span className="font-bold text-blue-700">
                  {DAYS[selectedSlot.day_of_week]}, Period {selectedSlot.slot_index + 1} ({SLOTS[selectedSlot.slot_index]?.time.split(" ")[1] + " " + SLOTS[selectedSlot.slot_index]?.time.split(" ")[2] + " " + SLOTS[selectedSlot.slot_index]?.time.split(" ")[3]})
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="text-[11px] font-bold text-slate-700 block">Disruption & Repair Action:</span>
              <button
                onClick={handleReoptimizeDisruption}
                disabled={reoptimizing}
                className="w-full py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all"
              >
                {reoptimizing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-700" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                )}
                <span>Report Instructor Absence & Re-Optimize</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TimetableGridPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64 text-slate-500 text-xs font-semibold">Loading Grid...</div>}>
      <TimetableGridContent />
    </Suspense>
  );
}
