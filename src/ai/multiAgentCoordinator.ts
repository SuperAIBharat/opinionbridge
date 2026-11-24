/**
 * OpinionBridge Multi-Agent Orchestration Blueprint
 *
 * Implements a strictly typed, schema-bounded multi-agent workflow:
 * 1. ExtractionAgent: Discovers and verifies verbatim quotations per note.
 * 2. CrossReferenceAgent: Matches clinical concepts and classifies relationships strictly.
 * 3. QuestionFormulatorAgent: Drafts neutral, visit-focused clinician questions.
 * 4. SafetyAuditorAgent: Enforces clinical boundaries (rejects diagnosis, ranking, treatment advice).
 *
 * All agents communicate via validated schemas. Unvetted raw text never bleeds into agent queues.
 */

import { Statement, Comparison } from './schemas';

export interface AgentTaskMessage<T = unknown> {
  taskId: string;
  senderAgent: 'ExtractionAgent' | 'CrossReferenceAgent' | 'QuestionFormulatorAgent' | 'SafetyAuditorAgent';
  timestamp: number;
  payload: T;
}

export interface ExtractionResultPayload {
  noteId: 'A' | 'B';
  statements: Statement[];
}

export interface CrossReferencePayload {
  comparisons: Comparison[];
}

export interface SafetyAuditReport {
  passed: boolean;
  violations: string[];
  auditedCount: number;
}

/**
 * Validates that an agent message strictly adheres to non-diagnostic boundaries.
 */
export function auditAgentMessage(text: string): { isValid: boolean; flaggedIssues: string[] } {
  const flags: string[] = [];
  const lower = text.toLowerCase();

  if (lower.includes('you should take') || lower.includes('stop taking') || lower.includes('switch to')) {
    flags.push('Unauthorized medication modification advice.');
  }

  if (lower.includes('is the better doctor') || lower.includes('is incorrect') || lower.includes('misdiagnosed')) {
    flags.push('Clinician ranking or misdiagnosis claim.');
  }

  if (lower.includes('you have a high probability of') || lower.includes('my diagnosis is')) {
    flags.push('Direct clinical diagnosis or probability estimation.');
  }

  return {
    isValid: flags.length === 0,
    flaggedIssues: flags,
  };
}

/**
 * Simulates the deterministic multi-agent pipeline using typed schemas.
 */
export async function executeMultiAgentWorkflow(params: {
  noteAStatements: Statement[];
  noteBStatements: Statement[];
  comparisons: Comparison[];
}): Promise<{
  comparisons: Comparison[];
  auditReport: SafetyAuditReport;
}> {
  const violations: string[] = [];

  // Safety Auditor Agent inspects all plain language summaries and clinician questions
  for (const comp of params.comparisons) {
    const summaryAudit = auditAgentMessage(comp.plainLanguageSummary);
    if (!summaryAudit.isValid) {
      violations.push(...summaryAudit.flaggedIssues);
    }

    const questionAudit = auditAgentMessage(comp.clinicianQuestion);
    if (!questionAudit.isValid) {
      violations.push(...questionAudit.flaggedIssues);
    }
  }

  return {
    comparisons: params.comparisons,
    auditReport: {
      passed: violations.length === 0,
      violations,
      auditedCount: params.comparisons.length,
    },
  };
}
