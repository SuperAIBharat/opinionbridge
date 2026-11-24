import React, { useState } from 'react';
import {
  Compass,
  AlertOctagon,
  FlaskConical,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { RuralDiagnosticsModule } from '../rural/RuralDiagnosticsModule';
import { EmergencyCoordinationModule } from '../emergency/EmergencyCoordinationModule';
import { AllowedFixtureId } from '../../firebase/firestore';

interface DemoLabModuleProps {
  onBackToMain: () => void;
  onLoadSyntheticFixture?: (fixtureId?: AllowedFixtureId) => void;
  onInstantWalkthrough?: () => void;
}

export const DemoLabModule: React.FC<DemoLabModuleProps> = ({
  onBackToMain,
  onLoadSyntheticFixture: _onLoadSyntheticFixture,
  onInstantWalkthrough: _onInstantWalkthrough,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'emergency_sim' | 'rural_diagnostics'>('overview');

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Demo Lab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold tracking-wide uppercase border border-purple-200">
            <FlaskConical className="w-3.5 h-3.5 text-purple-700" />
            <span>Research & Simulation Sandbox</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            OpinionBridge Demo Lab
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Exploratory modules, simulated operational scenarios, and clinical coordination engines. Designed for research demonstrations, hackathons, and offline clinical infrastructure testing.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBackToMain}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 hover:bg-slate-100 border border-slate-300 shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Compare Notes</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs">
        <button
          type="button"
          onClick={() => setActiveSubTab('overview')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
            activeSubTab === 'overview'
              ? 'bg-purple-100 text-purple-900 border border-purple-300 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Lab Overview & Synthetic Fixtures
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('emergency_sim')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
            activeSubTab === 'emergency_sim'
              ? 'bg-rose-100 text-rose-900 border border-rose-300 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
          <span>Emergency Simulation (Synthetic Only)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('rural_diagnostics')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
            activeSubTab === 'rural_diagnostics'
              ? 'bg-teal-100 text-teal-900 border border-teal-300 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-teal-700" />
          <span>Rural Diagnostics Directory</span>
        </button>
      </div>

      {/* View 1: Overview */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* Safeguard Banner */}
          <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 flex items-start space-x-3">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-amber-900">Synthetic & Simulation Boundary Policy:</span>
              <p className="leading-relaxed text-amber-900">
                All scenarios in Demo Lab run strictly on synthetic test fixtures. No real patient data or unverified consultation notes are processed in this sandbox. Production patient comparison workflows remain isolated in <strong>Compare Notes</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Card A: Emergency Sim */}
            <div className="bg-white border-2 border-rose-100 hover:border-rose-300 rounded-2xl p-6 shadow-xs flex flex-col justify-between transition-all">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Emergency Coordination Simulation
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-200">
                      Synthetic-Only
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Explore deterministic red-flag intercepts, simulated EMS 112 dispatch coordination, vital signs telemetry, and HL7 FHIR emergency bundle generation with clinician supervisory overrides.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('emergency_sim')}
                className="mt-6 w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
              >
                <span>Launch Emergency Simulation</span>
              </button>
            </div>

            {/* Card B: Rural Diagnostics */}
            <div className="bg-white border-2 border-teal-100 hover:border-teal-300 rounded-2xl p-6 shadow-xs flex flex-col justify-between transition-all">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Rural Diagnostics & Directory
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-teal-100 text-teal-800 border border-teal-200">
                      Low-Bandwidth
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Browse regional district health center facilities, diagnostic capabilities (ECG, X-Ray, Echo), vernacular communication guides, and verified consultation preparation strategies.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('rural_diagnostics')}
                className="mt-6 w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
              >
                <span>Open Rural Directory</span>
              </button>
            </div>
          </div>

          {/* Synthetic Benchmarks & Evaluation Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Lab Fixtures & Verification Standards</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  Concept Matching
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Pairs statements by clinical concept (e.g., heart rate with heart rate) rather than shared headings.
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  Timeline Nuance
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Recognizes change over time between dated visits without inferring diagnostic disagreement or error.
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  Clinician Isolation
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Clinician names, headers, and dates are separated as metadata context; never treated as clinical findings.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View 2: Emergency Simulation */}
      {activeSubTab === 'emergency_sim' && (
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center justify-between">
            <span><strong>Notice:</strong> Emergency Simulation is synthetic-only. No live emergency calls or patient data.</span>
            <button
              onClick={() => setActiveSubTab('overview')}
              className="text-xs font-semibold text-rose-700 hover:underline"
            >
              Back to Lab Overview
            </button>
          </div>
          <EmergencyCoordinationModule onBackToMain={() => setActiveSubTab('overview')} />
        </div>
      )}

      {/* View 3: Rural Diagnostics */}
      {activeSubTab === 'rural_diagnostics' && (
        <div className="space-y-4">
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center justify-between">
            <span><strong>Notice:</strong> Rural Diagnostics Directory provides low-bandwidth community resource listings.</span>
            <button
              onClick={() => setActiveSubTab('overview')}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Back to Lab Overview
            </button>
          </div>
          <RuralDiagnosticsModule onBackToMain={() => setActiveSubTab('overview')} />
        </div>
      )}
    </div>
  );
};
