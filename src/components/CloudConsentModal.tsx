import React from 'react';
import { X, ShieldAlert, CheckCircle2, Lock, ArrowRight, RefreshCw, Edit3 } from 'lucide-react';
import { CloudOperation, createPayloadExcerpt } from '../privacy/consent';

interface CloudConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  operation: CloudOperation;
  outboundText: string;
  isCurrentOperationApproved: boolean;
  onGrantConsent: (operation: CloudOperation, text: string) => void;
  onRevokeConsent: (operation: CloudOperation) => void;
  onContinueManual?: () => void;
  onRetryLocal?: () => void;
}

export function getOperationLabel(op: CloudOperation): string {
  switch (op) {
    case 'extract_note_a':
      return 'Extract statements from Note A';
    case 'extract_note_b':
      return 'Extract statements from Note B';
    case 'compare_statements':
      return 'Compare reviewed statements';
    case 'jarvis_evidence_query':
      return 'Query reviewed evidence with Jarvis';
    default:
      return 'Cloud operation';
  }
}

export const CloudConsentModal: React.FC<CloudConsentModalProps> = ({
  isOpen,
  onClose,
  operation,
  outboundText,
  isCurrentOperationApproved,
  onGrantConsent,
  onRevokeConsent,
  onContinueManual,
  onRetryLocal,
}) => {
  if (!isOpen) return null;

  const purpose = getOperationLabel(operation);
  const destination = 'Firebase AI Logic cloud service (Gemini 2.0 Flash)';
  const preview = createPayloadExcerpt(outboundText, 400);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Lock className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">
              Payload-Bound Cloud Consent
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-sm text-slate-600 max-h-[75vh] overflow-y-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex items-start space-x-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-900 text-xs">
                Explicit Cloud Consent Required
              </p>
              <p className="text-amber-800 text-xs mt-0.5">
                OpinionBridge defaults to strictly <strong>ONLY_ON_DEVICE</strong> processing. Cloud inference is never called automatically. Permission is bound strictly to this specific operation and payload.
              </p>
            </div>
          </div>

          {/* Details Table */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-2">
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500 font-medium">Specific Purpose:</span>
              <span className="text-slate-900 font-semibold">{purpose}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500 font-medium">Cloud Destination:</span>
              <span className="text-indigo-700 font-semibold">{destination}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500 font-medium">Payload Size:</span>
              <span className="text-slate-700 font-medium">{outboundText.length} characters</span>
            </div>
          </div>

          {/* Outbound Text Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exact Outbound Text / Excerpt:
            </label>
            <pre className="p-3 bg-slate-100 border border-slate-300 rounded-md text-[11px] font-mono text-slate-800 whitespace-pre-wrap max-h-36 overflow-y-auto">
              {preview || '(Empty payload)'}
            </pre>
            <p className="text-[11px] text-slate-500 mt-1">
              * Note: Editing this text will immediately invalidate this consent. Authorizing this operation does not authorize other notes or comparisons.
            </p>
          </div>

          {/* Alternative options if on-device failed */}
          {(onRetryLocal || onContinueManual) && (
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Prefer to stay on-device only?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {onRetryLocal && (
                  <button
                    type="button"
                    onClick={() => {
                      onRetryLocal();
                      onClose();
                    }}
                    className="inline-flex items-center justify-center space-x-1 px-3 py-2 border border-slate-300 rounded-md text-xs font-medium text-slate-700 bg-white hover:bg-slate-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Local Preparation</span>
                  </button>
                )}
                {onContinueManual && (
                  <button
                    type="button"
                    onClick={() => {
                      onContinueManual();
                      onClose();
                    }}
                    className="inline-flex items-center justify-center space-x-1 px-3 py-2 border border-slate-300 rounded-md text-xs font-medium text-slate-700 bg-white hover:bg-slate-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Continue Manually</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center space-x-2">
            {isCurrentOperationApproved ? (
              <button
                onClick={() => {
                  onRevokeConsent(operation);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
              >
                Revoke Permission for this Payload
              </button>
            ) : (
              <button
                onClick={() => {
                  onGrantConsent(operation, outboundText);
                  onClose();
                }}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Cloud Fallback for this Payload</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
