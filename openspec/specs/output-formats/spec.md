# output-formats Specification

## Purpose

Defines the four output formats `filesize()` can return — `string` (default),
`array`, `object`, and `exponent` — including the shape of each, how the
`spacer` option affects string output, and how the `exponent` output mode
reports the final exponent after all adjustments.

## Requirements

### Requirement: String output is the default

The system SHALL return a string of the form `"<value><spacer><symbol>"` when
`output` is `"string"` (the default) or omitted. The default `spacer` is a
single space.

#### Scenario: Default output is a string

- **WHEN** `filesize(1024)` is called
- **THEN** the result is `"1.02 kB"`

#### Scenario: Custom spacer joins value and unit

- **WHEN** `filesize(1024, {spacer: ""})` is called
- **THEN** the result is `"1.02kB"`

### Requirement: Array output returns value and symbol

The system SHALL return a two-element array `[value, symbol]` when `output` is
`"array"`.

#### Scenario: Array output shape

- **WHEN** `filesize(1024, {output: "array"})` is called
- **THEN** the result is `[1.02, "kB"]`

### Requirement: Object output returns value, symbol, exponent, and unit

The system SHALL return an object `{value, symbol, exponent, unit}` when
`output` is `"object"`. `symbol` reflects custom symbol overrides; `unit` is
the resolved symbol before overrides.

#### Scenario: Object output shape

- **WHEN** `filesize(1024, {output: "object"})` is called
- **THEN** the result is `{value: 1.02, symbol: "kB", exponent: 1, unit: "kB"}`

#### Scenario: Object output with bits

- **WHEN** `filesize(1024, {bits: true, output: "object"})` is called
- **THEN** the result is `{value: 8.19, symbol: "kbit", exponent: 1, unit: "kbit"}`

### Requirement: Exponent output returns the final exponent

The system SHALL return the numeric exponent when `output` is `"exponent"`.
The exponent MUST be returned only after every adjustment that other output
modes apply (bits auto-increment, rounding overflow, precision), so it always
matches the exponent reported by object output.

#### Scenario: Exponent output shape

- **WHEN** `filesize(1024, {output: "exponent"})` is called
- **THEN** the result is `1`

#### Scenario: Exponent output reflects bits auto-increment

- **WHEN** `filesize(1024, {bits: true, output: "exponent"})` is called
- **THEN** the result is `1`

### Requirement: Zero input respects the output format

The system SHALL apply the requested output format to a zero input, returning
`0` for `exponent`, an array for `array`, an object with `exponent: 0` for
`object`, and a formatted string otherwise.

#### Scenario: Zero with exponent output

- **WHEN** `filesize(0, {output: "exponent"})` is called
- **THEN** the result is `0`

#### Scenario: Zero with object output

- **WHEN** `filesize(0, {output: "object"})` is called
- **THEN** the result is `{value: 0, symbol: "B", exponent: 0, unit: "B"}`