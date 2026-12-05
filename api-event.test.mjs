import assert from 'node:assert/strict';
import { apiEvent } from './api-event.mjs';

let assertions = 0;
function equal(actual, expected) { assert.deepEqual(actual, expected); assertions++; }
function rejects(value, pattern) { assert.throws(() => apiEvent(value), pattern); assertions++; }
const base = { operation: 'ip.lookup', outcome: 'response', status: 200, durationMs: 12.6 };
equal(apiEvent(base), {
  provider: 'ip-api.io', operation: 'ip.lookup', outcome: 'response', status: 200, durationMs: 13,
});
equal(Object.isFrozen(apiEvent(base)), true);
equal(Object.keys(apiEvent(base)), ['provider', 'operation', 'outcome', 'status', 'durationMs']);

// Deliberately fake fixtures. No network request or real key/address.
const extra = {
  ...base,
  url: 'https://ip-api.io/api/v1/ip/192.0.2.1?api_key=FAKE_FIXTURE_KEY',
  email: 'fixture@example.com',
  response: { ip: '192.0.2.1' },
  api_key: 'FAKE_FIXTURE_KEY',
  error: new Error('URL contains FAKE_FIXTURE_KEY'),
  headers: { authorization: 'FAKE_HEADER_VALUE' },
};
equal(apiEvent(extra), apiEvent(base));
equal(Object.keys(extra).length, 10); // The helper does not mutate the input.
const serialized = JSON.stringify(apiEvent(extra));
for (const value of ['FAKE_FIXTURE_KEY', 'FAKE_HEADER_VALUE', '192.0.2.1', 'fixture@example.com', 'https://']) {
  equal(serialized.includes(value), false);
}
for (const operation of ['email.validate', 'domain.lookup', 'mcp.tool']) {
  equal(apiEvent({ ...base, operation }).operation, operation);
}
for (const status of [100, 429, 599]) equal(apiEvent({ ...base, status }).status, status);
for (const outcome of ['network_error', 'cancelled', 'timeout']) {
  equal(apiEvent({ operation: 'ip.lookup', outcome, durationMs: 0 }).status, null);
}
for (const value of [null, [], 'invalid']) rejects(value, /Expected an event input object/);
rejects({ ...base, operation: extra.url }, /Unknown operation label/);
rejects({ ...base, outcome: 'FAKE_FIXTURE_KEY' }, /Unknown outcome label/);
for (const status of [99, 600, 200.5, '200', null]) {
  rejects({ ...base, status }, /A response needs an integer HTTP status/);
}
rejects({ ...base, outcome: 'timeout' }, /must have a null status/);
for (const durationMs of [-1, NaN, Infinity, '12', Number.MAX_SAFE_INTEGER + 1]) {
  rejects({ ...base, durationMs }, /Expected a finite nonnegative duration/);
}
equal(apiEvent({ ...base, durationMs: 0 }).durationMs, 0);
console.log(`${assertions} offline assertions passed`);
