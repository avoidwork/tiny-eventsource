# Tasks

## 1. Type declaration fix

- [ ] 1.1 In `types/eventsource.d.ts`, import `EventEmitter` from `node:events` and declare `export declare class EventSource extends EventEmitter`
- [ ] 1.2 Add `stop(): this;` to the declaration
- [ ] 1.3 Remove the hand-typed `emit`, `listenerCount`, and `setMaxListeners` declarations now inherited from `EventEmitter`

## 2. Verification

- [ ] 2.1 Run `npm run lint` and verify it passes
- [ ] 2.2 Run the test suite and verify all tests pass
