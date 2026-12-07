"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { CSVImportPreview } from "@/lib/types";
import { UploadCloud, FileSpreadsheet, AlertTriangle, Cpu, Play, CheckCircle2, RefreshCw } from "lucide-react";

export default function EnrollmentUploadPage() {
  const router = useRouter();
  const [entityType, setEntityType] = useState<string>("courses");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CSVImportPreview | null>(null);

  const [validating, setValidating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [importingAndGenerating, setImportingAndGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resolutionMsg, setResolutionMsg] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setPreview(null);
      setErrorMsg("");
      setResolutionMsg("");
    }
  };

  const handleResolveConflicts = async () => {
    if (!selectedFile) return;
    setResolving(true);
    setErrorMsg("");
    setResolutionMsg("");
    try {
      const result = await api.resolveUpload(entityType, selectedFile);
      const rows = result.resolved_data;
      if (rows.length === 0) throw new Error("The uploaded file has no data rows to resolve.");
      const columns = Object.keys(rows[0]);
      const escapeCsv = (value: unknown) => {
        const text = value == null ? "" : String(value);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
      };
      const csv = [
        columns.join(","),
        ...rows.map((row) => columns.map((column) => escapeCsv(row[column])).join(",")),
      ].join("\n");
      const resolvedFile = new File([csv], selectedFile.name.replace(/\.[^.]+$/, "") + "_resolved.csv", {
        type: "text/csv",
      });
      setSelectedFile(resolvedFile);
      setPreview(result.preview);
      setResolutionMsg(
        result.changes.length
          ? `Resolved ${result.changes.length} conflict(s). The corrected file is now selected and ready to import.`
          : "No changes were needed; this dataset is already conflict-free."
      );
    } catch (err: any) {
      setErrorMsg(err.message || "Conflict resolution failed");
    } finally {
      setResolving(false);
    }
  };

  const handleValidate = async () => {
    if (!selectedFile) return;
    setValidating(true);
    setErrorMsg("");

    try {
      const res = await api.previewUpload(entityType, selectedFile);
      setPreview(res);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to validate file");
    } finally {
      setValidating(false);
    }
  };

  const handleImportAndGenerate = async () => {
    if (!selectedFile) return;
    setImportingAndGenerating(true);
    setErrorMsg("");

    try {
      await api.importAndGenerate(entityType, selectedFile);
      router.push("/dashboard/timetable");
    } catch (err: any) {
      setErrorMsg(err.message || "Import & generation failed");
      setImportingAndGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-800">1-Click Excel Upload & AI Timetable Generator</h3>
        <p className="text-xs text-slate-500">Upload Courses, Faculty, Rooms, or Enrollments Excel files (.xlsx) to validate schema, import into database, and generate conflict-free timetables in 1 click.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Upload Form Card */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Dataset Module</label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="master">🌟 Master Multi-Sheet Excel Workbook (All Sheets)</option>
              <option value="courses">📚 Courses Dataset (courses.csv)</option>
              <option value="subjects">📖 Subjects Dataset (subjects.csv)</option>
              <option value="faculty">👨‍🏫 Faculty Dataset (faculty.csv)</option>
              <option value="rooms">🏛️ Classroom & Lab Dataset (rooms.csv)</option>
              <option value="departments">🏢 Departments Dataset (departments.csv)</option>
              <option value="sections">🎓 Student Sections / Cohorts (sections.csv)</option>
              <option value="students">👨‍🎓 Enrolled Students Dataset (students.csv)</option>
              <option value="enrollment">🔗 Section Course Mappings (enrollment.csv)</option>
              <option value="time_slots">⏰ Time Slots Dataset (time_slots.csv)</option>
              <option value="faculty_availability">📅 Instructor Availability (faculty_availability.csv)</option>
              <option value="constraints">⚙️ Rules & Constraints Dataset (constraints.csv)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Excel File (.xlsx, .csv)</label>
            <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/50 rounded-xl p-6 text-center cursor-pointer transition-all">
              <input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer space-y-2 block">
                <FileSpreadsheet className="w-8 h-8 text-blue-500 mx-auto" />
                <span className="text-xs font-bold text-slate-700 block">
                  {selectedFile ? selectedFile.name : "Click to Select Excel File"}
                </span>
                <span className="text-[10px] text-slate-400 block">Supports .xlsx, .csv datasets</span>
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleValidate}
              disabled={!selectedFile || validating || resolving || importingAndGenerating}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {validating ? "Validating Schema..." : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Validate & Preview File</span>
                </>
              )}
            </button>

            <button
              onClick={handleImportAndGenerate}
              disabled={!selectedFile || validating || resolving || importingAndGenerating}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {importingAndGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Importing & Generating Timetable...</span>
                </>
              ) : (
                <>
                  <Cpu className="w-4 h-4" />
                  <span>1-Click Import & Generate Timetable</span>
                </>
              )}
            </button>
          </div>

          {errorMsg && (() => {
            let diag: any = null;
            try {
              if (errorMsg.startsWith("{")) diag = JSON.parse(errorMsg);
            } catch (e) {}

            if (diag && diag.summary) {
              return (
                <div className="p-4 bg-red-50 border border-red-200/90 rounded-xl space-y-3 text-xs text-red-900 shadow-xs">
                  <div className="flex items-center gap-2 text-red-700 font-bold border-b border-red-200/80 pb-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>Feasibility Diagnostic Bottleneck Detected</span>
                  </div>
                  
                  <p className="font-semibold text-red-800 text-[11px] leading-relaxed">{diag.summary}</p>

                  {diag.issues && diag.issues.length > 0 && (
                    <div className="space-y-1">
                      <span className="font-bold text-[10px] uppercase tracking-wider text-red-700">Root Causes ({diag.issues.length}):</span>
                      <ul className="list-disc list-inside space-y-1 text-[11px] text-red-800">
                        {diag.issues.map((iss: string, idx: number) => (
                          <li key={idx} className="leading-snug">{iss}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {diag.recommendations && diag.recommendations.length > 0 && (
                    <div className="pt-2 border-t border-red-200/80 space-y-1 bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/60 text-amber-900">
                      <span className="font-bold text-[10px] uppercase tracking-wider text-amber-800 flex items-center gap-1">
                        💡 Recommended Solutions:
                      </span>
                      <ul className="list-disc list-inside space-y-1 text-[11px]">
                        {diag.recommendations.map((rec: string, idx: number) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

              );
            }

            return (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-lg">
                {errorMsg}
              </div>
            );
          })()}
          {resolutionMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              {resolutionMsg}
            </div>
          )}
        </div>

        {/* Validation Results & Preview */}
        {preview && (
          <div className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Rows</span>
                <p className="text-xl font-bold text-slate-800 mt-1">{preview.total_rows}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                <span className="text-[10px] font-bold text-emerald-500 uppercase">Valid Rows</span>
                <p className="text-xl font-bold text-emerald-600 mt-1">{preview.valid_rows}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                <span className="text-[10px] font-bold text-red-500 uppercase">Errors</span>
                <p className="text-xl font-bold text-red-600 mt-1">{preview.error_count}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                <span className="text-[10px] font-bold text-amber-500 uppercase">Warnings</span>
                <p className="text-xl font-bold text-amber-600 mt-1">{preview.warning_count}</p>
              </div>
            </div>

            {/* Validation Issues Alert Box */}
            {preview.issues.length > 0 && (
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs space-y-3 max-h-48 overflow-y-auto">
                <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>Validation Issues Log ({preview.issues.length})</span>
                </h4>
                <div className="space-y-1.5 text-xs">
                  {preview.issues.map((iss, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg border flex items-center justify-between ${
                        iss.severity === "error"
                          ? "bg-red-50 border-red-200 text-red-800"
                          : "bg-amber-50 border-amber-200 text-amber-800"
                      }`}
                    >
                      <span>Row {iss.row}: <b>[{iss.field}]</b> {iss.message}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-white border border-current">
                        {iss.severity}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleResolveConflicts}
                  disabled={resolving || validating || importingAndGenerating}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${resolving ? "animate-spin" : ""}`} />
                  {resolving ? "Resolving Conflicts..." : "Auto-Resolve Conflicts"}
                </button>
              </div>
            )}

            {/* Data Preview Table */}
            <div className="bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200/80 bg-slate-50 flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-800">Parsed Data Sample Preview</h4>
                <span className="text-[10px] text-slate-500 font-medium">Ready for local import</span>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100/70 border-b border-slate-200/80 text-slate-500 font-semibold uppercase text-[9px]">
                    <tr>
                      {preview.preview_data.length > 0 &&
                        Object.keys(preview.preview_data[0]).map((key) => (
                          <th key={key} className="px-4 py-2">{key}</th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.preview_data.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50">
                        {Object.values(row).map((val: any, cIdx) => (
                          <td key={cIdx} className="px-4 py-2 truncate max-w-xs">{String(val)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
