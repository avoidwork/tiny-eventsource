# Tasks

## 1. Implementation

- [ ] 1.1 Add private fields `#transmitFn` and `#closeHandlers` to `EventSource`; initialize in constructor. Verify: `npm test` still passes (no behavior change yet).
- [ ] 1.2 In `init()`, detach any previously stored transmit listener and close handlers before attaching new ones; store the new references. Verify: new test — double `init()` produces exactly one frame per `send()`.
- [ ] 1.3 Make `#startHeartbeat()` clear any existing `#heartbeatTimeout` before starting a new timer. Verify: new test — double `init()` with `ms > 0` yields one timer; `stop()` halts pings.
- [ ] 1.4 Add regression test — close on the old response after re-init does not detach the new listener. Verify: test passes.

## 2. Verification

- [ ] 2.1 Run `npm run lint` and `npm test`; confirm 100% coverage maintained. Verify: both commands exit 0.

## Workflow follow-up

- Archive the change after implementation and audit.