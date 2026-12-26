import type { AnalyticsEvent, AnalyticsEventType } from '../types/domain';

const EVENTS_KEY = 'alyasamin_yasamin_intel_events_v1';
const SESSION_KEY = 'alyasamin_anon_session_v1';
const MAX_LOCAL_EVENTS = 250;

const FORBIDDEN_KEYS = new Set([
  'phone',
  'customerphone',
  'email',
  'password',
  'address',
  'street',
  'streetdetails',
  'landmark',
  'fullname',
  'customername',
  'token',
  'notes',
]);

const PHONE_LIKE_PATTERN = /(?:\+?218|00218|0)?9[1-5]\d{7}/;

function getOrCreateAnonSessionId(): string {
  if (typeof window === 'undefined') return 'server-test';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = `anon-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return 'anon-memory';
  }
}

/**
 * Strips any PII keys or Libyan phone patterns before saving analytics events.
 * Future foundation for YASAMIN INTELLIGENCE — zero external network calls or model uploads.
 */
export function sanitizeEventPayload(
  raw: Record<string, string | number | boolean | undefined>,
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) continue;
    if (typeof value === 'string' && PHONE_LIKE_PATTERN.test(value.replace(/[\s\-()]/g, ''))) {
      clean[key] = '[redacted]';
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

export function trackEvent(
  type: AnalyticsEventType,
  rawPayload: Record<string, string | number | boolean | undefined> = {},
): AnalyticsEvent {
  const event: AnalyticsEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    timestamp: new Date().toISOString(),
    sessionAnonId: getOrCreateAnonSessionId(),
    payload: sanitizeEventPayload(rawPayload),
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = getRecordedEvents();
      const next = [event, ...existing].slice(0, MAX_LOCAL_EVENTS);
      window.localStorage.setItem(EVENTS_KEY, JSON.stringify(next));
    } catch {
      // Non-fatal: analytics must never disrupt shopping flow.
    }
  }

  return event;
}

export function getRecordedEvents(): AnalyticsEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AnalyticsEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearRecordedEvents(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(EVENTS_KEY);
  } catch {
    // Ignore storage errors
  }
}
