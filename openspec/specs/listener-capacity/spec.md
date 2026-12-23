# listener-capacity Specification

## Purpose

Defines the finite cap on the number of listeners an `EventSource` instance accepts before Node emits a `MaxListenersExceededWarning`, restoring leak observability.

## Requirements

### Requirement: EventSource SHALL enforce a finite listener cap

The EventSource class MUST set a finite maximum number of listeners so that Node's `MaxListenersExceededWarning` is emitted when the cap is exceeded, rather than disabling leak detection entirely.

#### Scenario: exceeding the cap emits a warning

- **WHEN** more listeners are added to an EventSource instance than the configured finite cap
- **THEN** a `MaxListenersExceededWarning` is emitted

#### Scenario: normal usage does not emit a warning

- **WHEN** a small number of listeners are added to an EventSource instance (within the cap)
- **THEN** no `MaxListenersExceededWarning` is emitted
