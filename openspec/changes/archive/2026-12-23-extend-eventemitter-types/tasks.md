# Tasks

## 1. Type declaration fix

- [x] 1.1 In `types/eventsource.d.ts`, import `EventEmitter` from `node:events` and declare `export declare class EventSource extends EventEmitter`
- [x] 1.2 Add `stop(): this;` to the declaration
- [x] 1.3 Remove the hand-typed `emit`, `listenerCount`, and `setMaxListeners` declarations now inherited from `EventEmitter`

## 2. Verification

- [x] 2.1 Run `npm run lint` and verify it passes
- [x] 2.2 Run the test suite and verify all tests pass
