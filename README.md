# OpinionBridge — Privacy-First Clinical Consultation Comparison

OpinionBridge is a privacy-first web application designed to help patients understand and compare two clinical consultation notes concerning the same medical issue.

It extracts key clinical statements, validates all quotations verbatim against the source notes, highlights documented differences without bias, and prepares neutral, respectful questions for discussion with a clinician.

> [!IMPORTANT]
> **Strict Clinical Boundaries**: OpinionBridge does **not** diagnose medical conditions, judge which clinician is "correct", rank doctors, evaluate clinical urgency, or recommend treatment changes. An omission in one note is never treated as clinical disagreement.

---

## Primary Platform & Architecture Stack

- **UI Framework**: React 19 + TypeScript
- **Build Tool & Dev Server**: Vite 6
- **Styling**: Tailwind CSS with custom Indigo/Teal accessible palette and `@media print` worksheet layout
- **Validation**: Zod runtime schema validation
- **Testing**: Vitest + Testing Library + jsdom
- **Inference Engine**:
  - **Primary / Default**: Chrome Built-in AI (`window.ai.languageModel` / Gemini Nano) via `ONLY_ON_DEVICE` policy.
  - **Hybrid Cloud Fallback**: Firebase AI Logic (`@firebase/ai` with `GoogleAIBackend`) using `gemini-2.0-flash` (strictly gated by explicit per-payload consent).
  - **Testing Provider**: `simulated_dev_mock` provider for automated tests and offline demonstrations.
  - **Manual Fallback**: In-browser structured clinical statement extractor (zero network calls).
- **Security & Integrity**: Firebase App Check with localhost debug token workflow and reCAPTCHA Enterprise.

---

## Core 10-Step Experience

1. **Welcome Screen**: Explains product mission, strict clinical boundaries, local AI hardware status, and provides one-click synthetic demonstration.
2. **Two Consultation Note Inputs**: Side-by-side inputs for Note A (first opinion) and Note B (second opinion) with character counters (12,000 max).
3. **Dates & Same-Issue Confirmation**: Optional document dates for timeline context and mandatory patient same-issue confirmation checkbox.
4. **Local AI Preparation & Engine Selection**: "Prepare Local AI" button with hardware readiness detection and on-page engine selection (`On-Device`, `Dev Mock`, `Cloud Fallback`).
5. **Verbatim Quotation Extraction**: Extracts clinical statements verified verbatim against originating note text (handling smart quotes and Unicode normalization).
6. **User Evidence Review**: Confirm/reject controls for each statement and patient clarification fields (clearly labeled as patient notes, never presented as doctor quotes).
7. **Side-by-Side Comparison**: Neutral relationship classifications:
   - `appears_consistent` (cites evidence from *both* notes)
   - `explicit_difference` (cites evidence from *both* notes)
   - `mentioned_in_one_note` (cites only the single note where documented)
   - `insufficient_context`
8. **Neutral Clinician Questions**: Contextual, respectful clarifying questions formulated strictly from confirmed evidence.
9. **Printable Discussion Sheet**: Printable worksheet with timeline context, legal disclosures, incomplete-information notices, and browser print (`window.print()`) styling.
10. **In-Memory Privacy & Clear Data**: Notes stay strictly in RAM. One-click clear data control resets all state.

---

## Reproducible Setup Instructions

### Prerequisites
- Node.js version 20 or higher (`node -v`)
- npm version 10 or higher (`npm -v`)
- Supported browser (Google Chrome 128+ or Chrome Canary for on-device Gemini Nano; any modern browser for Dev Mock and Manual modes).

### 1. Install Dependencies
```bash
npm install
```

*(Note for Windows environments with constrained volume sizes: If your primary drive has restricted space, node modules can be linked via an NTFS directory junction, e.g., `cmd /c "mklink /J e:\antigravity\node_modules D:\antigravity_vendor\node_modules"`).*

### 2. Configure Environment
Copy the example environment configuration:
```bash
cp .env.example .env
```
Fill in your Firebase project configuration if using Firebase Cloud AI Logic. For offline manual or Dev Mock usage, no external keys are required.

### 3. Run Automated Tests
```bash
npm run test
```

### 4. Run Type Checking
```bash
npm run typecheck
```

### 5. Build for Production
```bash
npm run build
```

### 6. Start Development Server
```bash
npm run dev
```
The application will be live at `http://localhost:5173/`.

---

## Honest Runtime Status Report

| Category | Component | Status | Details |
| :--- | :--- | :---: | :--- |
| **Implemented** | 10-Step Workflow UI | **YES** | Welcome, Add Notes, Review Evidence, Comparison, Questions, Printable Discussion Sheet, Clear Data. |
| **Implemented** | Evidence Verification | **YES** | Verbatim quote verification, Unicode normalization, deterministic statement IDs (`stmt-A-1`). |
| **Implemented** | Relationship Contracts | **YES** | `appears_consistent`, `explicit_difference`, `mentioned_in_one_note`, `insufficient_context`. |
| **Implemented** | Privacy Engine | **YES** | Default `ONLY_ON_DEVICE`, payload fingerprinting, automatic consent invalidation on text edits. |
| **Implemented** | Offline Fallback | **YES** | Automatic manual extraction fallback ensures user is never blocked when Gemini Nano is absent. |
| **Tested** | Unit & Integration Tests | **YES** | 22 / 22 tests passing in Vitest across 4 test suites. |
| **Tested** | End-to-End Workflow | **YES** | Verified via browser test agent: Synthetic load → Extract → Review → Compare → Questions → Sheet. |
| **Tested** | Production Build | **YES** | `tsc && vite build` builds cleanly in ~3 seconds. |
| **Not Tested** | Production Deployment | **NO** | Firebase Hosting static deployment requires user authorization per workspace policy. |
| **Hardware Blocked** | Real Gemini Nano | **CONDITIONAL** | Requires Chrome 128+ desktop with experimental flags enabled and compatible GPU/NPU hardware. |
| **Config Blocked** | Real Firebase AI Cloud | **CONDITIONAL** | Requires user-provided Firebase project API keys and `firebase init ailogic` provisioning. |

---

## External Setup Instructions

### A. Enabling Real On-Device Gemini Nano in Chrome
1. Open Google Chrome (v128+ or Chrome Canary).
2. Navigate to `chrome://flags/#prompt-api-for-gemini-nano` → set to **Enabled**.
3. Navigate to `chrome://flags/#optimization-guide-on-device-model` → set to **Enabled BypassPerfRequirement**.
4. Relaunch Chrome.
5. Navigate to `chrome://components` and verify **Optimization Guide On Device Model** status shows "Up-to-date".
6. In OpinionBridge, click **Prepare Local AI** in the top navigation bar.

### B. Enabling Firebase AI Logic (Cloud Inference)
1. In the [Firebase Console](https://console.firebase.google.com/), select or create a project.
2. Register a Web App and copy the config values into `.env`.
3. Provision Firebase AI Logic in your project directory:
   ```bash
   npx -y firebase-tools@latest init ailogic
   ```
4. For App Check in development, check the browser console for the generated debug UUID and register it under **Firebase Console > Security > App Check > Apps > Manage debug tokens**.

---

## Known Limitations

- **Browser On-Device API Scope**: Chrome's Built-in Prompt API (`window.ai.languageModel`) is currently in developer preview and is not available in Mozilla Firefox, Apple Safari, or standard non-flagged Chrome installations.
- **Single-Turn Clinical Task**: Multi-turn conversational chat is intentionally not implemented to prevent the AI from drifting into clinical diagnosing, treatment recommendations, or personalized medical advice.
- **Memory-Only Scope**: In compliance with the privacy-first mission, notes and comparisons are never stored in browser localStorage or transmitted to remote databases. Refreshing or clicking "Clear Data" resets state.
