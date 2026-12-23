# Tasks

## 1. Implementation

- [x] 1.1 Rework `#transmit()` in `src/eventsource.js`: split data on `/\r\n|\r|\n/` and emit one `data: <line>\n` field per line with a terminating blank line
- [x] 1.2 Strip CR/LF from `arg.event` before interpolation
- [x] 1.3 Coerce `id` to an integer before interpolation (fall back to the internal counter for non-integer values)
- [x] 1.4 Switch all token substitutions in `#transmit()` to replacer functions (`.replace(TOKEN, () => value)`)
- [x] 1.5 Add or update constants in `src/constants.js` as needed for the new frame construction (no hardcoded literals in `eventsource.js`)

## 2. Tests

- [x] 2.1 Add regression test: payload with `\n\n` and injected SSE fields produces only well-formed `data:` fields
- [x] 2.2 Add regression test: multi-line data produces one `data:` field per line
- [x] 2.3 Add regression test: event name containing CR/LF cannot inject fields
- [x] 2.4 Add regression test: `$&`/`$$` payloads pass through verbatim
- [x] 2.5 Update any existing tests whose frame assertions change due to spec-compliant multi-line encoding
- [x] 2.6 Verify 100% line coverage is maintained (`npm test`)

## 3. Verification

- [x] 3.1 `npm run lint` passes
- [x] 3.2 `npm run build` succeeds
- [x] 3.3 No breaking changes to the public API (factory function, EventSource methods, options)