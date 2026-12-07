"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { StudentGroup, Department } from "@/lib/types";
import { GraduationCap, Plus, Users } from "lucide-react";

export default function StudentGroupsPage() {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState<number>(1);
  const [semesterNum, setSemesterNum] = useState(5);
  const [studentCount, setStudentCount] = useState(60);

  const loadData = () => {
    setLoading(true);
    Promise.all([api.getStudentGroups(), api.getDepartments()])
      .then(([gList, dList]) => {
        setGroups(gList);
        setDepartments(dList);
        if (dList.length > 0) setDepartmentId(dList[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createStudentGroup({
        name,
        department_id: Number(departmentId),
        semester_num: Number(semesterNum),
        student_count: Number(studentCount)
      });
      setShowModal(false);
      setName("");
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create student group");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Student Cohorts & Batches</h3>
          <p className="text-xs text-slate-500">Manage student groups, semester cohorts, and enrollment headcounts.</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Cohort Group</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-8 text-center text-xs text-slate-400">Loading student cohorts...</div>
        ) : (
          groups.map((g) => (
            <div key={g.id} className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-slate-900">{g.name}</h4>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Semester {g.semester_num}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                <span>Dept: <b>{g.department_name || "CSE"}</b></span>
                <span className="font-bold text-slate-800">{g.student_count} Students</span>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-800">Add Student Group</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Group Identifier</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSE-5C"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Semester Number</label>
                  <input
                    type="number"
                    value={semesterNum}
                    onChange={(e) => setSemesterNum(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Total Enrolled Headcount</label>
                <input
                  type="number"
                  value={studentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs"
                >
                  Save Student Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
