# Proposal

## Why

The "CLOSE event stops heartbeat" test contains a tautological assertion — `assert.equal(pingCount, pingCount)` is always true — so the test cannot fail on its central claim and cannot detect the heartbeat leak defect. Additionally, the shared `mockResponse.write` invokes `mockRequest.handlers.close()`, coupling the two mocks and masking the leak.

## What Changes

- Correct the tautological assertion to compare against the pre-disconnect count.
- Decouple the mocks so `mockResponse.write` does not implicitly fire the request close handler.
- No change to library behavior — this is a test-correctness fix only.

## Capabilities

This change is test-only with no library behavior change, so `skip_specs: true` is set and no spec delta is created.

## Impact

- `test/eventsource.js` — corrected assertion and decoupled mocks.
- No source, dependency, or public API changes.
