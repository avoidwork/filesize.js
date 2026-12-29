# Spec Delta

## MODIFIED Requirements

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
