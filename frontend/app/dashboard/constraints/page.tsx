"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ConstraintConfig } from "@/lib/types";
import { Sliders, ShieldAlert, Sparkles, Check } from "lucide-react";

export default function ConstraintsPage() {
  const [constraints, setConstraints] = useState<ConstraintConfig[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    api.getConstraints()
      .then(setConstraints)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateWeight = async (code: string, newWeight: number) => {
    try {
      await api.updateConstraint(code, { weight: newWeight });
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update weight");
    }
  };

  const hardConstraints = constraints.filter((c) => c.is_hard);
  const softConstraints = constraints.filter((c) => !c.is_hard);

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-bold text-slate-800">Hard & Soft Constraint Configurations</h3>
        <p className="text-xs text-slate-500">Configure strict feasibility rules (CSP Engine) and preference weighting penalties (Adaptive Genetic Algorithm).</p>
      </div>

      {/* Hard Constraints Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4 text-red-500" />
          <span>Layer 2 Hard Constraints (Strict Feasibility Enforced 100%)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-full text-xs text-slate-400 py-4">Loading constraint rules...</div>
          ) : (
            hardConstraints.map((c) => (
              <div key={c.id} className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{c.name}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                    Hard Constraint
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{c.description}</p>
                <div className="pt-2 text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Pruned via AC-3 Arc Consistency & Forward Checking</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Soft Constraints Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <span>Layer 3 Soft Constraints (GA Fitness Penalties & Weights)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {softConstraints.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{c.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Category: {c.category}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{c.description}</p>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Fitness Penalty Weight Multiplier:</span>
                  <span className="font-bold text-blue-600">{(c.weight ?? 1.0).toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="3.0"
                  step="0.1"
                  value={c.weight ?? 1.0}
                  onChange={(e) => handleUpdateWeight(c.code, parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
