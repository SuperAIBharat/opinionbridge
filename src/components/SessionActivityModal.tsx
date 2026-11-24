import React, { useState, useEffect } from 'react';
import { X, Activity, ShieldCheck, Clock, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react';
import {
  SessionActivityRecord,
  subscribeSessionActivities,
  clearSessionActivities,
} from '../ai/activityTracker';

interface SessionActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SessionActivityModal: React.FC<SessionActivityModalProps> = ({ isOpen, onClose }) => {
  const [activities, setActivities] = useState<SessionActivityRecord[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeSessionActivities(setActivities);
    return () => unsub();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Session Activity & Inference Route Log</h2>
              <p className="text-xs text-slate-500">Volatile session log tracking actual inference routes and latency</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close activity log"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Privacy Invariant Banner */}
        <div className="bg-emerald-50 px-6 py-2.5 border-b border-emerald-100 flex items-center space-x-2 text-xs text-emerald-800">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Content-Free Invariant:</strong> No patient notes, extracts, quotes, or queries are ever logged.
          </span>
        </div>

        {/* Content Table */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activities.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium">No inference operations recorded in this session yet.</p>
              <p className="text-xs text-slate-400">Operations will appear here as you run extractions or comparisons.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div className="grid grid-cols-12 bg-slate-50 px-4 py-2.5 font-bold text-slate-700">
                <span className="col-span-4">Operation</span>
                <span className="col-span-4">Actual Route</span>
                <span className="col-span-2 text-center">Status</span>
                <span className="col-span-2 text-right">Elapsed</span>
              </div>
              {activities.map((item) => (
                <div key={item.id} className="grid grid-cols-12 px-4 py-3 items-center hover:bg-slate-50/50 transition-colors">
                  <div className="col-span-4 font-semibold text-slate-900 truncate" title={item.operationLabel}>
                    {item.operationLabel}
                  </div>
                  <div className="col-span-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        item.actualRoute === 'On-device'
                          ? 'bg-teal-50 text-teal-700 border border-teal-200'
                          : item.actualRoute === 'Cloud'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : item.actualRoute === 'Manual'
                          ? 'bg-sky-50 text-sky-800 border border-sky-200'
                          : item.actualRoute === 'Precomputed sample — no live AI'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {item.actualRoute}
                    </span>
                  </div>
                  <div className="col-span-2 flex justify-center">
                    {item.status === 'success' ? (
                      <span className="inline-flex items-center text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Success
                      </span>
                    ) : item.status === 'failed' ? (
                      <span className="inline-flex items-center text-rose-700 font-medium" title={item.failureCode}>
                        <AlertTriangle className="w-3.5 h-3.5 mr-1 text-rose-600" /> Error
                      </span>
                    ) : (
                      <span className="text-slate-500 capitalize">{item.status}</span>
                    )}
                  </div>
                  <div className="col-span-2 text-right font-mono text-slate-600">
                    {item.elapsedMs} ms
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={() => clearSessionActivities()}
            className="inline-flex items-center space-x-1.5 text-xs text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Log</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
