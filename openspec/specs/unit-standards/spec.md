# unit-standards Specification

## Purpose

Defines how `filesize()` resolves the unit standard and number base, selects
the unit exponent, and applies the `exponent` option. Covers the SI/IEC/JEDEC
standard selection, the `base` override, precedence between `standard` and
`base`, exponent clamping, and the forced-exponent behavior that disables
auto-increment.

## Requirements

### Requirement: Standard selection determines base and symbols

The system SHALL resolve the unit standard from the `standard` option
(case-insensitive) or, when absent, from the `base` option:

- `standard: "si"` — base 10, JEDEC-style symbols (`kB`, `MB`, `GB`)
- `standard: "iec"` — base 1024, binary prefixes (`KiB`, `MiB`, `GiB`)
- `standard: "jedec"` — base 1024, traditional symbols (`KB`, `MB`, `GB`)
- `base: 2` (no standard) — base 1024 with IEC symbols
- default — base 10 with JEDEC symbols

The `standard` option MUST win over `base` when both are set.

#### Scenario: SI standard uses base 10

- **WHEN** `filesize(1024, {standard: "si"})` is called
- **THEN** the result is `"1.02 kB"`

#### Scenario: IEC standard uses base 1024

- **WHEN** `filesize(1024, {standard: "iec"})` is called
- **THEN** the result is `"1 KiB"`

#### Scenario: JEDEC standard uses base 1024 with KB symbols

- **WHEN** `filesize(1024, {standard: "jedec"})` is called
- **THEN** the result is `"1 KB"`

#### Scenario: base 2 selects binary without a standard

- **WHEN** `filesize(1024, {base: 2})` is called
- **THEN** the result is `"1 KiB"`

#### Scenario: standard wins over base

- **WHEN** `filesize(1024, {standard: "si", base: 2})` is called
- **THEN** the result is `"1.02 kB"` (SI base 10, not binary)

#### Scenario: Standard is case-insensitive

- **WHEN** `filesize(1024, {standard: "IEC"})` is called
- **THEN** the result is `"1 KiB"`

#### Scenario: Unknown standard falls back to default

- **WHEN** `filesize(1024, {standard: "bogus"})` is called
- **THEN** the result is `"1.02 kB"` (default SI behavior)

### Requirement: Auto exponent is calculated from the value

When `exponent` is `-1` (the default) or `NaN`, the system SHALL calculate the
unit exponent from the input value using the resolved base, clamped to the
range 0–8. A value just below a unit boundary MUST NOT be rounded up across
it.

#### Scenario: Value just below a unit boundary stays in the lower unit

- **WHEN** `filesize(999999999999999)` is called
- **THEN** the result is `"1 PB"` (exponent 5, not 6)

### Requirement: Forced exponent disables auto-increment

When `exponent` is explicitly set (not `-1` or `NaN`), the system MUST NOT
auto-increment the exponent for bits, rounding overflow, or scientific
notation normalization. The value is divided by the forced unit's power as-is.

#### Scenario: Forced exponent with bits does not auto-increment

- **WHEN** `filesize(1024, {exponent: 0, bits: true})` is called
- **THEN** the result is `"8192 bit"` (not auto-incremented to kbit)

#### Scenario: Forced exponent with rounding overflow does not auto-increment

- **WHEN** `filesize(1024, {exponent: 0})` is called
- **THEN** the result is `"1024 B"` (not auto-incremented to kB)

### Requirement: Forced exponent is clamped and normalized

The system SHALL clamp a forced exponent below 0 (other than the `-1` auto
sentinel) to 0, floor a non-integer positive exponent, and clamp an exponent
above 8 to 8. A string exponent MUST be coerced to a number first.

#### Scenario: Negative forced exponent clamps to 0

- **WHEN** `filesize(1024, {exponent: -2})` is called
- **THEN** the result is `"1024 B"` (clamped to exponent 0)

#### Scenario: Non-integer forced exponent is floored

- **WHEN** `filesize(1024, {exponent: 1.9})` is called
- **THEN** the result is `"1.02 kB"` (floored to exponent 1)

#### Scenario: String forced exponent is coerced

- **WHEN** `filesize(1024, {exponent: "1"})` is called
- **THEN** the result is `"1.02 kB"`

#### Scenario: String "-1" exponent is treated as automatic

- **WHEN** `filesize(999999, {exponent: "-1"})` is called
- **THEN** the result is `"1 MB"` (the string "-1" is treated as the automatic
  sentinel, matching the numeric `-1`)

#### Scenario: String "-1" exponent auto-increments bits

- **WHEN** `filesize(128, {exponent: "-1", bits: true})` is called
- **THEN** the result is `"1.02 kbit"` (the string "-1" still auto-increments
  the unit for bits, matching the numeric `-1`)

#### Scenario: Exponent above 8 clamps to 8

- **WHEN** `filesize(1024, {exponent: 99})` is called
- **THEN** the result is `"0 YB"` (clamped to exponent 8)
