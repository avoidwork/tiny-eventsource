# config-parsing Specification

## Purpose

Owns how the `EventSource` constructor interprets its configuration argument, so heartbeat settings are applied consistently regardless of the object's realm or prototype.

## Requirements

### Requirement: EventSource SHALL accept cross-realm and null-prototype config objects

The `EventSource` constructor SHALL detect a config object by its type (`typeof config === "object" && config !== null`) rather than by `instanceof Object`, so config objects created in another realm (worker threads, the `vm` module) or with a null prototype are accepted and their heartbeat settings applied.

#### Scenario: cross-realm config object is accepted

- **WHEN** an `EventSource` is constructed with a config object created in a different realm (e.g., via the `vm` module)
- **THEN** the config is treated as an object and its `event`, `ms`, and `msg` settings are applied

#### Scenario: null-prototype config object is accepted

- **WHEN** an `EventSource` is constructed with a config object that has a null prototype
- **THEN** the config is treated as an object and its `event`, `ms`, and `msg` settings are applied

### Requirement: EventSource SHALL reject non-object config values

The `EventSource` constructor SHALL treat a config argument that is not an object (e.g., `null`, an array, or a primitive) as "no config", applying defaults rather than throwing.

#### Scenario: null config uses defaults

- **WHEN** an `EventSource` is constructed with a `null` config
- **THEN** the default heartbeat settings are applied and no error is thrown

#### Scenario: array config uses defaults

- **WHEN** an `EventSource` is constructed with an array as the config argument
- **THEN** the default heartbeat settings are applied and no error is thrown
