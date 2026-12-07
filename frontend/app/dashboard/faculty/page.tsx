"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Faculty, Department } from "@/lib/types";
import { Users, Plus, Mail, Calendar, Clock } from "lucide-react";

export default function FacultyPage() {
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState<number>(1);
  const [maxHoursWeek, setMaxHoursWeek] = useState(12);
  const [maxHoursDay, setMaxHoursDay] = useState(3);

  const loadData = () => {
    setLoading(true);
    Promise.all([api.getFaculty(), api.getDepartments()])
      .then(([fList, dList]) => {
        setFacultyList(fList);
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
      await api.createFaculty({
        name,
        email,
        department_id: Number(departmentId),
        max_hours_per_week: Number(maxHoursWeek),
        max_hours_per_day: Number(maxHoursDay),
        preferred_slots: [{ day: 0, slot: 0 }, { day: 1, slot: 1 }],
        unavailable_slots: [{ day: 4, slot: 5 }]
      });
      setShowModal(false);
      setName("");
      setEmail("");
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to add faculty member");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Faculty Members & Instructors</h3>
          <p className="text-xs text-slate-500">Manage instructor profiles, department affiliations, and time preferences.</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Instructor</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-8 text-center text-xs text-slate-400">Loading faculty members...</div>
        ) : (
          facultyList.map((f) => (
            <div key={f.id} className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{f.name}</h4>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{f.email}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {f.department_name || "CSE"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block">Max Wkly Hours</span>
                  <span className="font-bold text-slate-800">{f.max_hours_per_week} hrs</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block">Max Daily Hours</span>
                  <span className="font-bold text-slate-800">{f.max_hours_per_day} hrs</span>
                </div>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="font-semibold text-slate-700">Preferred Slots:</span>
                  <span className="text-emerald-600 font-bold">{f.preferred_slots?.length || 0} Slots</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span className="font-semibold text-slate-700">Unavailable Slots:</span>
                  <span className="text-amber-600 font-bold">{f.unavailable_slots?.length || 0} Slots</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-800">Add Faculty Member</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name & Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Ramneet"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">University Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. ramneet@sharda.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                />
              </div>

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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Max Wkly Hours</label>
                  <input
                    type="number"
                    value={maxHoursWeek}
                    onChange={(e) => setMaxHoursWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Max Daily Hours</label>
                  <input
                    type="number"
                    value={maxHoursDay}
                    onChange={(e) => setMaxHoursDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>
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
                  Save Instructor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
