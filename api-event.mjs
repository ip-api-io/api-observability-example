// Original offline example. An allowlist event, not a general-purpose log scrubber.
const operations = new Set(['ip.lookup', 'email.validate', 'domain.lookup', 'mcp.tool']);
const outcomes = new Set(['response', 'network_error', 'cancelled', 'timeout']);

export function apiEvent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Expected an event input object');
  }
  const { operation, outcome, status = null, durationMs } = input;
  if (!operations.has(operation)) throw new TypeError('Unknown operation label');
  if (!outcomes.has(outcome)) throw new TypeError('Unknown outcome label');
  if (outcome === 'response') {
    if (!Number.isInteger(status) || status < 100 || status > 599) {
      throw new TypeError('A response needs an integer HTTP status');
    }
  } else if (status !== null) {
    throw new TypeError('An event without a response must have a null status');
  }
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) ||
      durationMs < 0 || durationMs > Number.MAX_SAFE_INTEGER) {
    throw new TypeError('Expected a finite nonnegative duration');
  }
  return Object.freeze({
    provider: 'ip-api.io',
    operation,
    outcome,
    status,
    durationMs: Math.round(durationMs),
  });
}
