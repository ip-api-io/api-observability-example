# Operational API logs should use an allowlist

A request URL is a poor default log record. A credential can live in the query string,
while the path can contain the IP address or email address being checked. Removing
`api_key` from a URL does not remove those path values. Serializing the complete
request, response or thrown error creates more places to inspect later.

This small Node.js example builds a new event from five approved fields. It never
copies a request URL, headers, response body, address or error message. Its purpose is
operational visibility: which operation ran, whether an HTTP response arrived, what
status it returned, and how long it took.

Disclosure: I represent [IP-API.io](https://ip-api.io/). This example was prepared with
AI assistance and tested on Node.js v26.14.0 with **36 offline assertions**. The tests
make no network requests and use only deliberately fake keys and reserved example
addresses. No customer data or working credential is included.

## Run the example

Save the two JavaScript files beside each other, then run:

```sh
node api-event.test.mjs
```

Expected output:

```text
36 offline assertions passed
```

There are no packages to install. The function is exported from `api-event.mjs`.
The tests use Node's built-in strict assertion module.

## What the event preserves

```js
apiEvent({
  operation: 'ip.lookup',
  outcome: 'response',
  status: 429,
  durationMs: 18.4,
});
// {
//   provider: 'ip-api.io',
//   operation: 'ip.lookup',
//   outcome: 'response',
//   status: 429,
//   durationMs: 18
// }
```

An HTTP 429 remains a response with status 429. It is not collapsed into a generic
network failure. If no HTTP response exists, use a controlled outcome such as
`network_error`, `cancelled` or `timeout`, with a null status. The helper does not
infer a timeout from a message or decide which requests should be retried.

Choose the operation label in application code. The accepted labels are `ip.lookup`,
`email.validate`, `domain.lookup` and `mcp.tool`. Never substitute a raw URL, address,
user-entered string or full MCP tool argument object as the label. Extend the finite
set deliberately when adding another operation.

Use a monotonic timer such as `performance.now()` at the call boundary and pass the
elapsed duration as a number. The helper rounds it to whole milliseconds. It rejects
negative, nonnumeric or nonfinite durations. It also checks the relationship between
outcome and status, rather than emitting a contradictory timeout with HTTP 200.

## Why construct a new object?

A denylist starts with a large object and tries to remove every sensitive field.
An allowlist starts with no fields and adds only the ones the event contract needs.
The tests pass extra fake URL, email, header, response and error properties into the
helper and verify that none appears in the serialized event. The original input is
left unchanged; the returned event is frozen.

Static validation errors avoid echoing rejected input. Even an unexpected operation
label containing a fake credential produces only `Unknown operation label`.
Do not replace those messages with a stringification of the rejected object.

## Integration boundaries

This function is an event builder, not a general log sanitizer. Your HTTP client,
reverse proxy, tracing library, exception handler and analytics SDK can each log
independently. Review those paths too. In particular, rethrowing an original HTTP
error can expose its URL if another layer serializes it. Do not treat this helper as
a claim that an application contains no sensitive logs.

Avoid high-cardinality labels such as the full requested address. Keeping only an
operation family also makes aggregated latency and status metrics easier to read.
Decide separately how access control and retention apply to the resulting events.
The example makes no legal-compliance claim.

For this provider, the [API reference](https://ip-api.io/api-docs.html) and
[OpenAPI contract](https://ip-api.io/openapi.json) describe authentication and response
shapes. REST authentication uses an `api_key` query parameter; the
[hosted MCP tools](https://ip-api.io/docs/mcp) take a per-tool `api_key` argument for
lookups. Neither form should be copied into an event. The public `api_status` MCP
tool does not require a key.

IP-API.io's Free plan is EUR 0/month with 1,000 IP requests and 100 email validations
per billing month. API lookups require an account and API key. Running these offline
assertions consumes no allowance. The hosted service is proprietary; this small
example is supplied under the MIT license included here.
