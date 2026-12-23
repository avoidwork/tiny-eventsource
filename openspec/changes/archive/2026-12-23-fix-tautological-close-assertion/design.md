# Design

## Context

The "CLOSE event stops heartbeat" test in `test/eventsource.js` has a tautological assertion that compares `pingCount` to itself, so it always passes and cannot detect the heartbeat leak. The shared `mockResponse.write` also invokes `mockRequest.handlers.close()`, coupling the mocks.

## Goals / Non-Goals

**Goals:**
- Correct the assertion so it compares against the pre-disconnect count.
- Decouple the mocks so `mockResponse.write` does not implicitly fire the request close handler.

**Non-Goals:**
- No change to library behavior.
- No change to the public API.

## Decisions

- **Compare `pingCount` against a captured pre-disconnect count.** The test should record the ping count before the disconnect and assert no additional pings arrive afterward.
- **Decouple the mocks.** The `mockResponse.write` should not call `mockRequest.handlers.close()`. The test should explicitly trigger the close handler to simulate a disconnect, so the assertion genuinely exercises the leak-detection path.

## Risks / Trade-offs

- [Decoupling the mocks may require updating other tests that rely on the coupled behavior] → Verify the full suite still passes after the change.
