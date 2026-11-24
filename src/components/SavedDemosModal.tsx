import React, { useState, useEffect } from 'react';
import { X, Bookmark, Trash2, CheckCircle2, User, LogOut, LogIn, ShieldCheck, Loader2, Mail } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  signInGuest,
  signOutGuest,
  subscribeToAuthState,
} from '../firebase/auth';
import {
  listSavedDemos,
  saveSyntheticDemo,
  deleteSavedDemo,
  SavedDemoRecord,
  ALLOWED_SYNTHETIC_FIXTURE_IDS,
  AllowedFixtureId,
} from '../firebase/firestore';

interface SavedDemosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadFixture: (fixtureId: AllowedFixtureId) => void;
  currentFixtureId?: AllowedFixtureId | null;
  onOpenAuthModal?: () => void;
}

export const SavedDemosModal: React.FC<SavedDemosModalProps> = ({
  isOpen,
  onClose,
  onLoadFixture,
  currentFixtureId = 'cardiology-demo-v1',
  onOpenAuthModal,
}) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [demos, setDemos] = useState<SavedDemoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((profile) => {
      const u = profile.user;
      setUser(u);
      if (u) {
        refreshDemos(u.uid);
      } else {
        setDemos([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const refreshDemos = async (uid: string) => {
    try {
      setLoading(true);
      const list = await listSavedDemos(uid);
      setDemos(list);
    } catch (err) {
      console.warn('Could not list saved demos:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    setActionError(null);
    try {
      setLoading(true);
      const u = await signInGuest();
      if (u) {
        setUser(u);
        await refreshDemos(u.uid);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setActionError(null);
    try {
      await signOutGuest();
      setUser(null);
      setDemos([]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSaveCurrent = async () => {
    if (!user) return;
    setActionError(null);
    setSuccessMessage(null);
    try {
      setLoading(true);
      const targetFixture: AllowedFixtureId = currentFixtureId && ALLOWED_SYNTHETIC_FIXTURE_IDS.includes(currentFixtureId)
        ? currentFixtureId
        : 'cardiology-demo-v1';

      const title =
        targetFixture === 'cardiology-demo-v1'
          ? 'Cardiology Evaluation (Metoprolol vs Amlodipine)'
          : 'Cardiology Synthetic Demo 2';

      await saveSyntheticDemo(user.uid, targetFixture, title);
      setSuccessMessage('Synthetic demo saved to your owner-scoped Firestore workspace.');
      await refreshDemos(user.uid);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (demoId: string) => {
    if (!user) return;
    try {
      await deleteSavedDemo(user.uid, demoId);
      setDemos((prev) => prev.filter((d) => d.id !== demoId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bookmark className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">
              Saved Demos Workspace
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs text-slate-600 max-h-[75vh] overflow-y-auto">
          {/* Privacy Invariant Banner */}
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 flex items-start space-x-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <p className="text-[11px] text-teal-900 leading-relaxed">
              <strong>Strict Privacy Invariant:</strong> Firestore stores only approved synthetic demo IDs and layout preferences. Real patient notes, prompts, corrections, and questions are <strong>never</strong> transmitted or stored.
            </p>
          </div>

          {/* User Sign-In Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                {user ? (user.email ? user.email.charAt(0).toUpperCase() : 'G') : <User className="w-4 h-4" />}
              </div>
              <div>
                <p className="font-semibold text-slate-900">
                  {user ? (user.email ? user.email : 'Guest Session Active') : 'Sign In Required'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {user ? `User ID: ${user.uid.slice(0, 10)}...` : 'Sign in to sync your saved synthetic demos'}
                </p>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500" />
                <span>Sign Out</span>
              </button>
            ) : (
              <div className="flex items-center space-x-1.5">
                {onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuthModal();
                    }}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer text-xs"
                  >
                    <Mail className="w-3 h-3" />
                    <span>Email Sign In</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={loading}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 transition-colors cursor-pointer text-xs"
                >
                  {loading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <LogIn className="w-3 h-3" />
                  )}
                  <span>Guest</span>
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {actionError}
            </div>
          )}

          {successMessage && (
            <div className="p-2.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Demos List */}
          {user && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-800">Your Saved Synthetic Demos</h4>
                <button
                  type="button"
                  onClick={handleSaveCurrent}
                  disabled={loading}
                  className="px-2.5 py-1 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                >
                  + Bookmark Current Synthetic Demo
                </button>
              </div>

              {loading && demos.length === 0 && (
                <div className="py-6 text-center text-slate-400">Loading saved demos...</div>
              )}

              {!loading && demos.length === 0 && (
                <div className="p-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center text-slate-500">
                  No saved synthetic demos yet. Click above to bookmark your current walkthrough.
                </div>
              )}

              {demos.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 transition-colors flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-slate-900">{d.title}</p>
                    <p className="text-[10px] text-slate-400">
                      Fixture: <code className="font-mono text-slate-600">{d.fixtureId}</code> • Saved{' '}
                      {new Date(d.savedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadFixture(d.fixtureId);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Delete saved demo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
