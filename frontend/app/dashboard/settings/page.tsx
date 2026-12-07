"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Settings, ShieldCheck, Database, Server, Trash2, RotateCcw, AlertTriangle, RefreshCw } from "lucide-react";

export default function SettingsPage() {
  const [institution, setInstitution] = useState("Sharda University");
  const [department, setDepartment] = useState("Computer Science & Engineering");
  const [dbType, setDbType] = useState("SQLite (Local File DB)");

  const [clearing, setClearing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleClearDatabase = async () => {
    if (!confirm("Are you sure you want to ERASE ALL database records? This will delete all courses, faculty, rooms, enrollments, and timetables.")) return;
    setClearing(true);
    setStatusMsg("");
    try {
      const res = await api.clearDatabase();
      setStatusMsg(res.message);
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setClearing(false);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm("Reset database to default Sharda University sample dataset?")) return;
    setResetting(true);
    setStatusMsg("");
    try {
      const res = await api.resetDatabase();
      setStatusMsg(res.message);
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-800">System Settings & Data Management</h3>
        <p className="text-xs text-slate-500">Local environment parameters, database connections, and data erase/reset options.</p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs max-w-xl space-y-6">
        {/* Institutional Profile */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider text-slate-400">Institutional Profile</h4>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">University Name</label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Active Department Scope</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Database Management & Erase Options */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-red-500" />
            <span>Database Data Erase & Reset Controls</span>
          </h4>
          <p className="text-[11px] text-slate-500">Use these options to wipe all custom uploaded data or reset back to default sample records for testing.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              onClick={handleResetDatabase}
              disabled={resetting || clearing}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-200 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {resetting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-600" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
              )}
              <span>Reset to Sample Data</span>
            </button>

            <button
              onClick={handleClearDatabase}
              disabled={resetting || clearing}
              className="py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-lg border border-red-200 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {clearing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
              )}
              <span>Erase / Wipe All Data</span>
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 bg-slate-900 text-slate-200 text-xs font-mono rounded-lg border border-slate-800">
              {statusMsg}
            </div>
          )}
        </div>

        {/* Local Engine Architecture */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider text-slate-400">
            Local Engine Architecture
          </h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Backend Server:</span>
              <span className="font-mono text-blue-600 font-bold">Python FastAPI (http://localhost:8000)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Database Engine:</span>
              <span className="font-mono text-slate-800 font-bold">{dbType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Conflict Graph Engine:</span>
              <span className="font-mono text-emerald-600 font-bold">NetworkX 3.2</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">External AI APIs:</span>
              <span className="font-bold text-red-600">None (100% Local Algorithms)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
