# Tasks

## 1. Isolate the heartbeat tick

- [x] 1.1 Modify `#startHeartbeat` in `src/eventsource.js` to wrap the `send()` call in a `try`/`catch` so listener exceptions cannot escape the interval callback, and verify the heartbeat keeps rescheduling on subsequent ticks
- [x] 1.2 Add a regression test with a throwing `data` listener that does not crash the process and does not stop the heartbeat for other listeners, and verify it passes
- [x] 1.3 Add a regression test for an intermittently throwing `data` listener where the heartbeat keeps rescheduling on non-throwing ticks, and verify it passes
- [x] 1.4 Run `npm run test` and `npm run coverage` and verify 100% line coverage is maintained for `src/eventsource.js`

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
