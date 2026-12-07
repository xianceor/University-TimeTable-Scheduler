"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Timetable } from "@/lib/types";
import { Download, FileText, FileSpreadsheet, FileCode, CheckCircle2 } from "lucide-react";

export default function ExportsPage() {
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [selectedId, setSelectedId] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTimetables()
      .then((data) => {
        setTimetables(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = (format: "pdf" | "excel" | "csv") => {
    if (!selectedId) return;
    const url = api.getExportUrl(selectedId, format);
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.download = `timetable_${selectedId}.${format === "excel" ? "xlsx" : format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-800">Schedule Export & Institutional Publishing Center</h3>
        <p className="text-xs text-slate-500">Export generated conflict-free timetables in institutional document formats.</p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs space-y-6 max-w-2xl">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Select Generated Timetable</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
          >
            {timetables.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.id} - {t.name} ({t.status} • {t.constraint_satisfaction_pct}% Score)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-2">
          <button
            onClick={() => handleDownload("pdf")}
            className="p-5 border border-slate-200 hover:border-red-400 bg-slate-50 hover:bg-red-50/50 rounded-xl text-center space-y-2 group transition-all"
          >
            <FileText className="w-8 h-8 text-red-500 mx-auto group-hover:scale-110 transition-transform" />
            <span className="font-bold text-xs text-slate-800 block">PDF Format</span>
            <span className="text-[10px] text-slate-400 block">Printable Grid Document</span>
          </button>

          <button
            onClick={() => handleDownload("excel")}
            className="p-5 border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 rounded-xl text-center space-y-2 group transition-all"
          >
            <FileSpreadsheet className="w-8 h-8 text-emerald-600 mx-auto group-hover:scale-110 transition-transform" />
            <span className="font-bold text-xs text-slate-800 block">Excel (.xlsx)</span>
            <span className="text-[10px] text-slate-400 block">Formatted Spreadsheet</span>
          </button>

          <button
            onClick={() => handleDownload("csv")}
            className="p-5 border border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/50 rounded-xl text-center space-y-2 group transition-all"
          >
            <FileCode className="w-8 h-8 text-blue-600 mx-auto group-hover:scale-110 transition-transform" />
            <span className="font-bold text-xs text-slate-800 block">CSV File</span>
            <span className="text-[10px] text-slate-400 block">Raw Data Interchange</span>
          </button>
        </div>
      </div>
    </div>
  );
}
