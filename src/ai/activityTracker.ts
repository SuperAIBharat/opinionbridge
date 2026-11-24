/**
 * Session-Only Activity Tracker
 *
 * Tracks operations, status, actual inference routes, and elapsed time in volatile memory.
 * INVARIANT: Never logs note content, excerpts, quotes, or user queries.
 */

export type ActivityOperation =
  | 'extract_note_a'
  | 'extract_note_b'
  | 'compare_statements'
  | 'device_model_init'
  | 'jarvis_command'
  | 'manual_extraction'
  | 'manual_comparison';

export type ActivityStatus = 'success' | 'failed' | 'in_progress' | 'cancelled';

export type DisplayRoute =
  | 'On-device'
  | 'Cloud'
  | 'Route unavailable'
  | 'Manual'
  | 'Precomputed sample — no live AI';

export interface SessionActivityRecord {
  id: string;
  timestamp: number;
  operation: ActivityOperation;
  operationLabel: string;
  status: ActivityStatus;
  actualRoute: DisplayRoute;
  elapsedMs: number;
  failureCode?: string;
}

type ActivityListener = (activities: SessionActivityRecord[]) => void;

let activities: SessionActivityRecord[] = [];
const listeners = new Set<ActivityListener>();

export function recordActivity(record: Omit<SessionActivityRecord, 'id' | 'timestamp'>): SessionActivityRecord {
  const newRecord: SessionActivityRecord = {
    ...record,
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
  };

  activities = [newRecord, ...activities].slice(0, 50); // Keep last 50 in volatile memory
  listeners.forEach((listener) => {
    try {
      listener([...activities]);
    } catch (err) {
      console.warn('Activity listener error:', err);
    }
  });

  return newRecord;
}

export function getSessionActivities(): SessionActivityRecord[] {
  return [...activities];
}

export function clearSessionActivities(): void {
  activities = [];
  listeners.forEach((listener) => {
    try {
      listener([]);
    } catch (err) {
      console.warn('Activity listener error:', err);
    }
  });
}

export function subscribeSessionActivities(listener: ActivityListener): () => void {
  listeners.add(listener);
  listener([...activities]);
  return () => {
    listeners.delete(listener);
  };
}
