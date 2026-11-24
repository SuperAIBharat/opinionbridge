import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Cpu,
  Trash2,
  HelpCircle,
  Bookmark,
  Stethoscope,
  FlaskConical,
  LogIn,
  LogOut,
  Activity,
} from 'lucide-react';
import { LocalAIStatus } from '../ai/schemas';
import { ExecutionMode } from '../ai/modelFactory';
import { subscribeToAuthState, signOutUser, AppUserProfile } from '../firebase/auth';

export type ActiveModule = 'opinion_compare' | 'demo_lab' | 'rural_diagnostics' | 'emergency_coordination';

interface HeaderProps {
  activeModule: ActiveModule;
  onSelectModule: (module: ActiveModule) => void;
  currentStep: 'welcome' | 'input' | 'review' | 'compare' | 'questions' | 'sheet';
  localStatus: LocalAIStatus;
  localProgress: number | null;
  onPrepareLocalAI: () => void;
  executionMode: ExecutionMode;
  onSelectExecutionMode: (mode: ExecutionMode) => void;
  onClearData: () => void;
  cloudConsentGranted: boolean;
  onOpenCloudConsentModal: () => void;
  onOpenSavedDemosModal: () => void;
  onOpenAuthModal?: () => void;
  onOpenActivityModal?: () => void;

  // Remote config flags
  opinionCompareEnabled?: boolean;
  ruralDiagnosticsEnabled?: boolean;
  emergencySimulationEnabled?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  onSelectModule,
  currentStep,
  localStatus,
  localProgress,
  onPrepareLocalAI,
  executionMode,
  onSelectExecutionMode,
  onClearData,
  cloudConsentGranted,
  onOpenCloudConsentModal,
  onOpenSavedDemosModal,
  onOpenAuthModal,
  onOpenActivityModal,
  opinionCompareEnabled = true,
  ruralDiagnosticsEnabled = true,
  emergencySimulationEnabled = true,
}) => {
  const isDev = import.meta.env.DEV;
  const [profile, setProfile] = useState<AppUserProfile | null>(null);

  useEffect(() => {
    const unsub = subscribeToAuthState((p) => {
      setProfile(p);
    });
    return () => unsub();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  };

  const compareSteps = [
    { id: 'welcome', label: 'Start' },
    { id: 'input', label: '1. Add Notes' },
    { id: 'review', label: '2. Review Evidence' },
    { id: 'compare', label: '3. Comparison' },
    { id: 'questions', label: '4. Questions' },
    { id: 'sheet', label: '5. Discussion Sheet' },
  ];

  const user = profile?.user;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Navbar Row */}
        <div className="flex items-center justify-between h-16">
          {/* Logo & Product Title */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-primary-600 to-brand-500 flex items-center justify-center text-white font-bold text-lg shadow-xs">
              OB
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-slate-900 tracking-tight text-lg">
                  OpinionBridge
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium hidden sm:inline">
                  Clinical Care Facilitation
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden md:block">
                Evidence review, diagnostics coordination & clinician-supervised operational workflows
              </p>
            </div>
          </div>

          {/* Module Selector Pill: Compare Notes vs Demo Lab */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs shrink-0">
            {opinionCompareEnabled && (
              <button
                type="button"
                onClick={() => onSelectModule('opinion_compare')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  activeModule === 'opinion_compare'
                    ? 'bg-white shadow-xs text-indigo-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden xs:inline">Compare Notes</span>
                <span className="xs:hidden">Compare</span>
              </button>
            )}

            {(ruralDiagnosticsEnabled || emergencySimulationEnabled) && (
              <button
                type="button"
                onClick={() => onSelectModule('demo_lab')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  activeModule === 'demo_lab' || activeModule === 'rural_diagnostics' || activeModule === 'emergency_coordination'
                    ? 'bg-white shadow-xs text-purple-700 font-bold border border-purple-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Demo Lab: Rural Diagnostics & Emergency Simulation Sandbox"
              >
                <FlaskConical className="w-3.5 h-3.5 text-purple-600" />
                <span>Demo Lab</span>
              </button>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center space-x-2">
            {activeModule === 'opinion_compare' && (
              <>
                {/* Local AI status button */}
                <button
                  onClick={onPrepareLocalAI}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    localStatus === 'ready'
                      ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                      : localStatus === 'downloading'
                      ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                      : localStatus === 'checking'
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                  title="Click to check or prepare Chrome Built-in On-Device AI (Gemini Nano)"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {localStatus === 'ready'
                      ? 'Local AI: Ready'
                      : localStatus === 'downloading'
                      ? `Downloading (${localProgress ?? 0}%)`
                      : localStatus === 'checking'
                      ? 'Checking Local AI...'
                      : 'Prepare Local AI'}
                  </span>
                </button>

                {/* Session Activity View Button */}
                {onOpenActivityModal && (
                  <button
                    type="button"
                    onClick={onOpenActivityModal}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-50 text-slate-700 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="View session activity and actual inference routes"
                  >
                    <Activity className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="hidden sm:inline">Activity Log</span>
                  </button>
                )}

                {/* Execution Mode selector */}
                <div className="hidden xl:flex items-center space-x-1 border border-slate-200 rounded-md p-0.5 bg-slate-50 text-xs">
                  <button
                    type="button"
                    onClick={() => onSelectExecutionMode('ONLY_ON_DEVICE')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      executionMode === 'ONLY_ON_DEVICE'
                        ? 'bg-white shadow-xs text-teal-700 font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    On-Device
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!cloudConsentGranted) {
                        onOpenCloudConsentModal();
                      } else {
                        onSelectExecutionMode('PREFER_ON_DEVICE');
                      }
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      executionMode === 'PREFER_ON_DEVICE'
                        ? 'bg-white shadow-xs text-indigo-700 font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hybrid
                  </button>
                  {isDev && (
                    <button
                      type="button"
                      onClick={() => onSelectExecutionMode('SIMULATED_DEV_MOCK')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        executionMode === 'SIMULATED_DEV_MOCK'
                          ? 'bg-amber-100 shadow-xs text-amber-900 font-semibold'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Mock
                    </button>
                  )}
                </div>
                <button
                  onClick={onOpenCloudConsentModal}
                  className={`p-1.5 rounded-md border text-xs flex items-center gap-1 cursor-pointer ${
                    cloudConsentGranted
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                  }`}
                  title="Cloud Inference Consent Status"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium hidden lg:inline">
                    {cloudConsentGranted ? 'Cloud Approved' : 'No Cloud Consent'}
                  </span>
                </button>
              </>
            )}

            {/* Saved Demos Workspace Button */}
            <button
              onClick={onOpenSavedDemosModal}
              className="inline-flex items-center space-x-1 p-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs transition-colors cursor-pointer"
              title="Open Saved Demos Workspace"
            >
              <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-[11px] font-medium hidden sm:inline">Saved Demos</span>
            </button>

            {/* User Account / Auth Section */}
            {user ? (
              <div className="flex items-center space-x-1.5 pl-1.5 border-l border-slate-200">
                <div
                  className="flex items-center space-x-1.5 px-2 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs"
                  title={`Signed in as ${user.email} (${profile?.role})`}
                >
                  <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                    {profile?.displayName?.charAt(0).toUpperCase() ||
                      user.email?.charAt(0).toUpperCase() ||
                      'U'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-[11px] font-medium text-slate-800 truncate max-w-[110px]">
                      {profile?.displayName || user.email?.split('@')[0]}
                    </div>
                    <div className="text-[9px] text-indigo-600 font-semibold uppercase tracking-wider">
                      {profile?.role?.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
                title="Sign In with Email or Create Account"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            {/* Clear Session Action */}
            {activeModule === 'opinion_compare' && currentStep !== 'welcome' && (
              <button
                onClick={onClearData}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                title="Clear session: wipe in-memory notes and reset"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden xs:inline">Clear session</span>
                <span className="xs:hidden">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Workflow Steps Indicator (Active only in Opinion Compare module) */}
        {activeModule === 'opinion_compare' && (
          <div className="py-2 border-t border-slate-100 flex items-center justify-between text-xs">
            {/* Mobile Compact Step Indicator (No horizontal overflow at 390px) */}
            <div className="flex sm:hidden items-center justify-between w-full">
              <span className="px-2.5 py-1 rounded font-semibold text-xs bg-indigo-50 text-indigo-700 border border-indigo-200">
                {currentStep === 'welcome'
                  ? 'Start'
                  : currentStep === 'input'
                  ? 'Step 1 of 5: Add Notes'
                  : currentStep === 'review'
                  ? 'Step 2 of 5: Review Evidence'
                  : currentStep === 'compare'
                  ? 'Step 3 of 5: Comparison'
                  : currentStep === 'questions'
                  ? 'Step 4 of 5: Questions'
                  : 'Step 5 of 5: Discussion Sheet'}
              </span>
              <span className="text-[10px] text-slate-500 font-medium">Memory-only</span>
            </div>

            {/* Desktop Full Breadcrumbs */}
            <div className="hidden sm:flex items-center space-x-2">
              {compareSteps.map((s, idx) => {
                const isCurrent = currentStep === s.id;
                return (
                  <React.Fragment key={s.id}>
                    {idx > 0 && <span className="text-slate-300">/</span>}
                    <span
                      className={`px-2 py-0.5 rounded font-medium whitespace-nowrap ${
                        isCurrent
                          ? 'bg-primary-50 text-primary-700 font-semibold border border-primary-200'
                          : 'text-slate-500'
                      }`}
                    >
                      {s.label}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="text-[11px] text-slate-500 flex items-center gap-1 hidden md:flex">
              <HelpCircle className="w-3 h-3 text-slate-400" />
              <span>Memory-only notes • No cloud transmission without explicit consent</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
